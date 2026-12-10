// Puntuador de las evals de IA (#23). Puro: sin red ni efectos, lo prueba tests/evals.score.test.ts.
import { z } from "zod";
import { categories, type ExtractedLine } from "../../src/ai/schema";

const REQUIRED = ["quantity", "widthCm", "heightCm"] as const;
const TOLERANCE_CM = 2; // pulgadas → cm redondeadas de distinta forma
const TEXT_FIELDS = ["room", "productQuery", "fabric", "motorHint", "notes"] as const;
const OPTIONS = ["rail", "motorized", "valance", "twoWay"] as const;

const expectedLineSchema = z
  .object({
    category: z.enum(categories).nullable(),
    quantity: z.number().int().positive().nullable(),
    widthCm: z.number().int().positive().nullable(),
    heightCm: z.number().int().positive().nullable(),
    fabric: z.string().nullable(),
    room: z.string().nullable(),
    rail: z.enum(["grabber", "hotelero", "ripple_fold"]).nullable(),
    motorized: z.boolean().nullable(),
    valance: z.boolean().nullable(),
    twoWay: z.boolean().nullable(),
    missing: z.array(z.enum(REQUIRED)),
    uncertain: z.array(z.string()),
  })
  .partial()
  .strict();

export const evalCasesSchema = z.array(
  z
    .object({
      id: z.string(),
      note: z.string().optional(),
      text: z.string().min(1),
      forbidden: z.array(z.string()).optional(),
      lines: z.array(expectedLineSchema).min(1),
    })
    .strict(),
);

export type ExpectedLine = z.infer<typeof expectedLineSchema>;
export type EvalCase = z.infer<typeof evalCasesSchema>[number];
type Tally = { ok: number; total: number };
export type CaseScore = { checks: Record<string, Tally>; failures: string[] };

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** Texto esperado null → exige null; si no, basta con que uno contenga al otro. */
const textMatches = (expected: string | null, actual: string | null) =>
  expected === null
    ? actual === null
    : actual !== null &&
      (norm(actual).includes(norm(expected)) || norm(expected).includes(norm(actual)));

const cmMatches = (expected: number | null, actual: number | null) =>
  expected === null
    ? actual === null
    : actual !== null && Math.abs(expected - actual) <= TOLERANCE_CM;

const flagFields = (line: ExtractedLine, kind: "missing" | "uncertain") =>
  new Set(line.flags.filter((f) => f.kind === kind && f.field !== "productId").map((f) => f.field));

/** Cada verificación de una línea esperada: [campo del reporte, detalle, ¿pasa?]. */
function lineChecks(
  exp: ExpectedLine,
  act: ExtractedLine | undefined,
): [string, string, boolean][] {
  const out: [string, string, boolean][] = [];
  const add = (key: string, field: string, pass: (a: ExtractedLine) => boolean) =>
    out.push([key, field, act !== undefined && pass(act)]);
  if (exp.category !== undefined) add("categoría", "category", (a) => a.category === exp.category);
  if (exp.quantity !== undefined) add("cantidad", "quantity", (a) => a.quantity === exp.quantity);
  for (const f of ["widthCm", "heightCm"] as const) {
    const e = exp[f];
    if (e !== undefined) add("medidas", f, (a) => cmMatches(e, a[f]));
  }
  if (exp.fabric !== undefined)
    add("tela", "fabric", (a) => textMatches(exp.fabric ?? null, a.fabric));
  if (exp.room !== undefined) add("ambiente", "room", (a) => textMatches(exp.room ?? null, a.room));
  for (const f of OPTIONS) if (exp[f] !== undefined) add("opciones", f, (a) => a[f] === exp[f]);
  if (exp.missing !== undefined) {
    const want = [...exp.missing].sort().join();
    add("flags missing", "missing", (a) => {
      const got = flagFields(a, "missing");
      return (
        REQUIRED.filter((f) => got.has(f))
          .sort()
          .join() === want
      );
    });
  }
  if (exp.uncertain !== undefined) {
    const want = exp.uncertain;
    add("flags uncertain", "uncertain", (a) =>
      want.every((f) => flagFields(a, "uncertain").has(f)),
    );
  }
  return out;
}

const passCount = (exp: ExpectedLine, act: ExtractedLine) =>
  lineChecks(exp, act).filter(([, , ok]) => ok).length;

/** Textos libres y motivos de flags: donde un precio podría sobrevivir (AC-25). */
const leaks = (lines: ExtractedLine[], forbidden: string[]) => {
  const squash = (s: string) => norm(s).replace(/\s/g, "");
  const texts = lines
    .flatMap((l) => [...TEXT_FIELDS.map((f) => l[f]), ...l.flags.map((f) => f.reason)])
    .filter((t): t is string => t !== null)
    .map(squash);
  return forbidden.filter((w) => texts.some((t) => t.includes(squash(w))));
};

/** Puntúa un caso. `actual` null = el modelo falló (AI_UNAVAILABLE): todo cuenta como error. */
export function scoreCase(c: EvalCase, actual: ExtractedLine[] | null): CaseScore {
  const checks: Record<string, Tally> = {};
  const failures: string[] = [];
  const record = (key: string, pass: boolean, detail: string) => {
    checks[key] ??= { ok: 0, total: 0 };
    checks[key].total++;
    if (pass) checks[key].ok++;
    else failures.push(detail);
  };
  const lines = actual ?? [];
  record(
    "líneas",
    actual !== null && lines.length === c.lines.length,
    actual === null ? "error del modelo" : `líneas: ${lines.length} de ${c.lines.length}`,
  );
  // Emparejamiento greedy: primero los pares (esperada, obtenida) que más verificaciones pasan.
  const pairs = c.lines
    .flatMap((exp, i) => lines.map((a, j) => ({ i, j, n: passCount(exp, a) })))
    .sort((x, y) => y.n - x.n);
  const match = new Map<number, ExtractedLine>();
  const used = new Set<number>();
  for (const { i, j } of pairs)
    if (!match.has(i) && !used.has(j)) {
      match.set(i, lines[j] as ExtractedLine);
      used.add(j);
    }
  c.lines.forEach((exp, i) => {
    const best = match.get(i);
    for (const [key, field, ok] of lineChecks(exp, best)) {
      const got =
        best === undefined
          ? "sin línea"
          : JSON.stringify(field in best ? best[field as keyof ExtractedLine] : best.flags);
      record(
        key,
        ok,
        `línea ${i + 1} ${field}: esperado ${JSON.stringify(exp[field as keyof ExpectedLine])}, obtenido ${got}`,
      );
    }
  });
  if (c.forbidden?.length) {
    const found = actual === null ? [] : leaks(lines, c.forbidden);
    record(
      "precios descartados",
      actual !== null && found.length === 0,
      `precio sin descartar: ${found.join(", ")}`,
    );
  }
  return { checks, failures };
}

/** Suma por campo; `total` = verificaciones aprobadas / verificaciones (micro-promedio). */
export function summarize(scores: CaseScore[]) {
  const checks: Record<string, Tally> = {};
  for (const s of scores)
    for (const [k, t] of Object.entries(s.checks)) {
      checks[k] ??= { ok: 0, total: 0 };
      checks[k].ok += t.ok;
      checks[k].total += t.total;
    }
  const all = Object.values(checks);
  const total = all.reduce((a, t) => a + t.ok, 0) / all.reduce((a, t) => a + t.total, 0);
  return { checks, total };
}

/** Percentil por rango más cercano. */
export function percentile(values: number[], p: number) {
  if (values.length === 0) return Number.NaN;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)] as number;
}
