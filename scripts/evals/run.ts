// Evals de IA (#23): corre tests/evals/cases.json contra el extractLines real vía OpenRouter.
// Uso: bun run scripts/evals/run.ts [--model a,b] [--runs 2] [--only C01,C02] [--out reporte.md]
// Sin --model usa OPENROUTER_MODEL. Nunca imprime la key ni el texto de las peticiones.
// No corre en `bun test` ni en el CI normal: solo a mano o con .github/workflows/ai-evals.yml.
import { parseArgs } from "node:util";
import { extractLines } from "../../src/ai/extract";
import { openRouterClient } from "../../src/ai/llm";
import type { ExtractedLine } from "../../src/ai/schema";
import cases from "../../tests/evals/cases.json";
import { type CaseScore, evalCasesSchema, percentile, scoreCase, summarize } from "./score";

const { values: args } = parseArgs({
  options: {
    model: { type: "string" },
    runs: { type: "string", default: "1" },
    only: { type: "string" },
    out: { type: "string" },
  },
});

const models = (args.model ?? process.env.OPENROUTER_MODEL ?? "").split(",").filter(Boolean);
const runs = Number(args.runs);
if (!process.env.OPENROUTER_API_KEY || models.length === 0 || !(runs >= 1)) {
  console.error("Falta OPENROUTER_API_KEY, OPENROUTER_MODEL (o --model) o --runs >= 1.");
  process.exit(1);
}
// openRouterClient exige OPENROUTER_MODEL aunque meteredFetch lo reemplace en cada petición.
process.env.OPENROUTER_MODEL ??= models[0];
const only = args.only?.split(",");
const evalCases = evalCasesSchema.parse(cases).filter((c) => !only || only.includes(c.id));

type Usage = { prompt_tokens?: number; completion_tokens?: number; cost?: number };
type Meter = { tokens: number; cost: number; http?: string };
type Result = {
  id: string;
  run: number;
  ms: number;
  meter: Meter;
  score: CaseScore;
  error?: string;
};

// Precio por token de /models, por si OpenRouter no devuelve `usage.cost`.
const pricing = new Map<string, { prompt: number; completion: number }>();
try {
  const res = await fetch("https://openrouter.ai/api/v1/models");
  const { data } = (await res.json()) as {
    data: { id: string; pricing: { prompt: string; completion: string } }[];
  };
  for (const m of data)
    pricing.set(m.id, {
      prompt: Number(m.pricing.prompt),
      completion: Number(m.pricing.completion),
    });
} catch {
  console.error("Aviso: no se pudo leer /models; el costo sale solo de usage.cost.");
}
for (const m of models)
  if (pricing.size && !pricing.has(m)) console.error(`Aviso: ${m} no está en /models.`);

/**
 * fetch medido: igual al de producción salvo el modelo (un cliente para varios modelos) y
 * `usage.include` para conocer tokens y costo. No toca nada más del cuerpo.
 */
function meteredFetch(model: string, meter: Meter) {
  return (async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
    const body = JSON.parse(String(init?.body));
    const res = await fetch(input, {
      ...init,
      body: JSON.stringify({ ...body, model, usage: { include: true } }),
    });
    if (res.ok) {
      const usage = ((await res.clone().json()) as { usage?: Usage }).usage ?? {};
      const p = usage.prompt_tokens ?? 0;
      const c = usage.completion_tokens ?? 0;
      const price = pricing.get(model);
      meter.tokens += p + c;
      meter.cost += usage.cost ?? (price ? p * price.prompt + c * price.completion : 0);
    } else {
      // extractLines oculta el motivo; el mensaje de error de OpenRouter no trae la key ni el pedido.
      const err = (
        (await res
          .clone()
          .json()
          .catch(() => ({}))) as { error?: { message?: string; metadata?: { raw?: string } } }
      ).error;
      // "Provider returned error" no dice nada: el motivo real viene en metadata.raw.
      const raw = err?.metadata?.raw?.match(/"message":\s*"([^"]*)"/)?.[1];
      const msg = [err?.message, raw].filter(Boolean).join(" — ");
      meter.http = `HTTP ${res.status}${msg ? `: ${msg.slice(0, 200)}` : ""}`;
    }
    return res;
  }) as typeof fetch;
}

const noCatalog = async () => []; // la resolución contra el catálogo no se evalúa aquí

async function evalModel(model: string): Promise<Result[]> {
  const results: Result[] = [];
  let spent = 0;
  for (let run = 1; run <= runs; run++)
    for (const c of evalCases) {
      const meter: Meter = { tokens: 0, cost: 0 };
      const llm = openRouterClient(meteredFetch(model, meter));
      const start = performance.now();
      let lines: ExtractedLine[] | null = null;
      let error: string | undefined;
      try {
        lines = await extractLines(c.text, { llm, resolve: noCatalog });
      } catch (e) {
        error = `${e instanceof Error ? e.message : String(e)}${meter.http ? ` (${meter.http})` : ""}`;
      }
      const ms = performance.now() - start;
      spent += meter.cost;
      results.push({ id: c.id, run, ms, meter, score: scoreCase(c, lines), error });
      console.error(
        `${model} r${run} ${c.id} ${error ? `ERROR ${error}` : "ok"} ${Math.round(ms)} ms · acumulado US$${spent.toFixed(4)}`,
      );
    }
  return results;
}

const pct = (x: number) => (Number.isNaN(x) ? "—" : `${(x * 100).toFixed(1)} %`);
const KEYS = [
  "categoría",
  "cantidad",
  "medidas",
  "tela",
  "ambiente",
  "opciones",
  "flags missing",
  "flags uncertain",
  "precios descartados",
  "líneas",
];

// En serie: en paralelo OpenRouter rechaza con 402 si el saldo no cubre las reservas en vuelo.
const all: (readonly [string, Result[]])[] = [];
for (const m of models) all.push([m, await evalModel(m)]);

const out: string[] = [
  `# Evals de IA — ${new Date().toISOString().slice(0, 10)}`,
  "",
  `${evalCases.length} casos × ${runs} pasada(s) por modelo. Puntaje = verificaciones aprobadas / verificaciones; medidas con tolerancia de ±2 cm; una cantidad faltante o de más cuenta dos veces: en «cantidad» y en «flags missing».`,
  "",
  `| Modelo | Total | ${KEYS.join(" | ")} | Errores | p50 | p95 | Costo/pedido | Tokens/pedido |`,
  `|---|${"---|".repeat(KEYS.length + 6)}`,
];
for (const [model, rs] of all) {
  const { checks, total } = summarize(rs.map((r) => r.score));
  const ms = rs.map((r) => r.ms);
  const avg = (f: (r: Result) => number) => rs.reduce((a, r) => a + f(r), 0) / rs.length;
  const cells = KEYS.map((k) => {
    const t = checks[k];
    return t ? pct(t.ok / t.total) : "—";
  });
  out.push(
    `| \`${model}\` | **${pct(total)}** | ${cells.join(" | ")} | ${rs.filter((r) => r.error).length} | ${(percentile(ms, 50) / 1000).toFixed(1)} s | ${(percentile(ms, 95) / 1000).toFixed(1)} s | US$${avg((r) => r.meter.cost).toFixed(5)} | ${Math.round(avg((r) => r.meter.tokens))} |`,
  );
}
out.push("", "## Estabilidad (total por pasada)", "");
for (const [model, rs] of all) {
  const perRun = Array.from({ length: runs }, (_, i) =>
    pct(summarize(rs.filter((r) => r.run === i + 1).map((r) => r.score)).total),
  );
  const cost = rs.reduce((a, r) => a + r.meter.cost, 0);
  out.push(`- \`${model}\`: ${perRun.join(" · ")} (gasto total US$${cost.toFixed(4)})`);
}
out.push("", "## Fallos por caso", "");
for (const [model, rs] of all) {
  out.push(`### \`${model}\``, "");
  const failed = rs.filter((r) => r.score.failures.length || r.error);
  if (!failed.length) out.push("Sin fallos.");
  for (const r of failed)
    out.push(`- ${r.id} (pasada ${r.run}): ${r.error ?? r.score.failures.join("; ")}`);
  out.push("");
}

const report = out.join("\n");
if (args.out) await Bun.write(args.out, report);
console.log(report);
