import { describe, expect, test } from "bun:test";
import {
  type EvalCase,
  evalCasesSchema,
  percentile,
  scoreCase,
  summarize,
} from "../scripts/evals/score";
import type { ExtractedLine } from "../src/ai/schema";
import cases from "./evals/cases.json";

/** Línea completa con valores por defecto, como la devuelve extractLines. */
const line = (over: Partial<ExtractedLine> = {}): ExtractedLine => ({
  room: "sala",
  productQuery: "roller blackout paris",
  category: "roller",
  productId: null,
  fabric: "blackout gris",
  rail: null,
  quantity: 2,
  widthCm: 180,
  heightCm: 210,
  motorized: null,
  motorHint: null,
  valance: true,
  twoWay: null,
  notes: null,
  flags: [],
  ...over,
});

const base: EvalCase = {
  id: "T1",
  text: "dos roller blackout gris de 1.80 x 2.10 pa' la sala con cenefa",
  lines: [
    {
      category: "roller",
      quantity: 2,
      widthCm: 180,
      heightCm: 210,
      fabric: "gris",
      room: "Sala",
      valance: true,
    },
  ],
};

const ratio = (s: ReturnType<typeof scoreCase>, key: string) => s.checks[key];

describe("scoreCase", () => {
  test("una línea correcta pasa todas las verificaciones", () => {
    const s = scoreCase(base, [line()]);
    expect(s.failures).toEqual([]);
    for (const c of Object.values(s.checks)) expect(c.ok).toBe(c.total);
    expect(ratio(s, "líneas")).toEqual({ ok: 1, total: 1 });
    expect(ratio(s, "medidas")).toEqual({ ok: 2, total: 2 });
  });

  test("las medidas toleran ±2 cm (pulgadas redondeadas) pero no más", () => {
    expect(ratio(scoreCase(base, [line({ widthCm: 182 })]), "medidas")).toEqual({
      ok: 2,
      total: 2,
    });
    const s = scoreCase(base, [line({ widthCm: 18 })]);
    expect(ratio(s, "medidas")).toEqual({ ok: 1, total: 2 });
    expect(s.failures.join()).toContain("widthCm");
  });

  test("tela y ambiente comparan texto normalizado y por inclusión; null esperado exige null", () => {
    expect(ratio(scoreCase(base, [line({ room: "la SALA" })]), "ambiente")?.ok).toBe(1);
    const noRoom: EvalCase = { ...base, lines: [{ ...base.lines[0], room: null }] };
    expect(ratio(scoreCase(noRoom, [line()]), "ambiente")?.ok).toBe(0);
    expect(ratio(scoreCase(base, [line({ fabric: null })]), "tela")?.ok).toBe(0);
  });

  test("texto vacío o más corto que el esperado no pasa (solo el obtenido contiene al esperado)", () => {
    expect(ratio(scoreCase(base, [line({ room: "" })]), "ambiente")?.ok).toBe(0);
    expect(ratio(scoreCase(base, [line({ fabric: "  " })]), "tela")?.ok).toBe(0);
    const comedor: EvalCase = { ...base, lines: [{ room: "sala comedor" }] };
    expect(ratio(scoreCase(comedor, [line({ room: "sala" })]), "ambiente")?.ok).toBe(0);
  });

  test("solo puntúa los campos presentes en la línea esperada", () => {
    const s = scoreCase({ ...base, lines: [{ category: "roller" }] }, [line()]);
    expect(Object.keys(s.checks).sort()).toEqual(["categoría", "líneas"]);
  });

  test("empareja líneas fuera de orden y castiga las faltantes y las sobrantes", () => {
    const two: EvalCase = {
      ...base,
      lines: [
        { category: "curtain", widthCm: 300 },
        { category: "roller", widthCm: 180 },
      ],
    };
    const s = scoreCase(two, [line(), line({ category: "curtain", widthCm: 300 })]);
    expect(s.failures).toEqual([]);

    const missingOne = scoreCase(two, [line()]);
    expect(ratio(missingOne, "líneas")?.ok).toBe(0);
    expect(ratio(missingOne, "categoría")).toEqual({ ok: 1, total: 2 });

    expect(ratio(scoreCase(base, [line(), line()]), "líneas")?.ok).toBe(0);
  });

  test("flags: missing es igualdad exacta sobre cantidad/ancho/alto; uncertain es subconjunto", () => {
    const c: EvalCase = { ...base, lines: [{ missing: ["quantity"], uncertain: ["widthCm"] }] };
    const ok = line({
      quantity: null,
      flags: [
        { field: "quantity", kind: "missing", reason: "x" },
        { field: "widthCm", kind: "uncertain", reason: "pulgadas" },
        { field: "fabric", kind: "missing", reason: "no cuenta" },
        { field: "productId", kind: "uncertain", reason: "no cuenta" },
      ],
    });
    expect(scoreCase(c, [ok]).failures).toEqual([]);
    const s = scoreCase(c, [
      line({ flags: [{ field: "heightCm", kind: "missing", reason: "x" }] }),
    ]);
    expect(ratio(s, "flags missing")?.ok).toBe(0);
    expect(ratio(s, "flags uncertain")?.ok).toBe(0);
  });

  test("precios: falla si un texto forbidden sobrevive en un campo de texto o en un flag", () => {
    const c: EvalCase = { ...base, forbidden: ["999"] };
    expect(ratio(scoreCase(c, [line()]), "precios descartados")).toEqual({ ok: 1, total: 1 });
    expect(ratio(scoreCase(c, [line({ notes: "a $ 999" })]), "precios descartados")?.ok).toBe(0);
    const inFlag = line({ flags: [{ field: "notes", kind: "uncertain", reason: "dijo 999" }] });
    expect(ratio(scoreCase(c, [inFlag]), "precios descartados")?.ok).toBe(0);
    // una medida numérica igual al monto no cuenta: solo se revisan textos
    expect(ratio(scoreCase(c, [line({ widthCm: 999 })]), "precios descartados")?.ok).toBe(1);
  });

  test("un error del modelo (null) falla todas las verificaciones del caso", () => {
    const s = scoreCase({ ...base, forbidden: ["999"] }, null);
    for (const c of Object.values(s.checks)) expect(c.ok).toBe(0);
    expect(ratio(s, "precios descartados")?.total).toBe(1);
  });
});

describe("summarize y percentile", () => {
  test("suma por campo y calcula el total micro-promediado", () => {
    const sum = summarize([scoreCase(base, [line()]), scoreCase(base, [line({ widthCm: 1 })])]);
    expect(sum.checks.medidas).toEqual({ ok: 3, total: 4 });
    const all = Object.values(sum.checks);
    expect(sum.total).toBeCloseTo(
      all.reduce((a, c) => a + c.ok, 0) / all.reduce((a, c) => a + c.total, 0),
    );
  });

  test("percentile por rango más cercano", () => {
    expect(percentile([5, 1, 3, 2, 4], 50)).toBe(3);
    expect(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 95)).toBe(10);
    expect(percentile([], 50)).toBeNaN();
  });
});

describe("tests/evals/cases.json", () => {
  test("tiene 20 casos válidos con ids únicos", () => {
    const parsed = evalCasesSchema.parse(cases);
    expect(parsed).toHaveLength(20);
    expect(new Set(parsed.map((c) => c.id)).size).toBe(20);
  });
});
