import { describe, expect, test } from "bun:test";
import { inMemoryResolver } from "../src/ai/catalog";
import { extractLines } from "../src/ai/extract";
import { AiUnavailableError, type ChatMessage } from "../src/ai/llm";
import ac23 from "./fixtures/llm/ac23-cuartos.json";
import ac24 from "./fixtures/llm/ac24-sin-medidas.json";
import ac25 from "./fixtures/llm/ac25-con-precios.json";
import notesWithPrice from "./fixtures/llm/ac25-precio-en-notes.json";
import metros from "./fixtures/llm/invalido-metros.json";

/** Cliente LLM falso: devuelve las respuestas en orden y guarda cada llamada. Nunca hay red. */
function fakeLlm(...replies: (object | string | Error)[]) {
  const calls: ChatMessage[][] = [];
  const llm = async (messages: ChatMessage[]) => {
    calls.push(structuredClone(messages));
    const reply = replies.shift();
    if (reply === undefined) throw new Error("fakeLlm: sin respuestas");
    if (reply instanceof Error) throw reply;
    return typeof reply === "string" ? reply : JSON.stringify(reply);
  };
  return { llm, calls };
}

// Catálogo [DEMO] en memoria: solo nombres, sin precios.
const resolve = inMemoryResolver([
  { id: "p-paris", name: "Línea Paris", category: "roller" },
  { id: "p-ny", name: "Línea New York", category: "roller" },
  { id: "p-sheer-bo", name: "Sheer Elegance Blackout", category: "roller" },
  { id: "p-velo-grabber", name: "Velo Liso – Riel Grabber", category: "curtain" },
  { id: "p-velo-hotelero", name: "Velo Liso – Riel Hotelero", category: "curtain" },
]);

const PHRASE = "3 roller blackout de 1.80 x 2.10 para los cuartos";

describe("extractLines", () => {
  test("AC-23: '3 roller blackout de 1.80 x 2.10 para los cuartos' → 3 × 180 × 210, cuartos, roller", async () => {
    const { llm, calls } = fakeLlm(ac23);

    const lines = await extractLines(PHRASE, { llm, resolve });

    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      quantity: 3,
      widthCm: 180,
      heightCm: 210,
      room: "cuartos",
      category: "roller",
    });
    expect(calls).toHaveLength(1);
    expect(calls[0]?.at(-1)).toEqual({ role: "user", content: PHRASE });
  });

  test("AC-23: el prompt de sistema lleva el catálogo resumido y ningún monto", async () => {
    const { llm, calls } = fakeLlm(ac23);

    await extractLines(PHRASE, { llm, resolve });

    const system = calls[0]?.[0];
    expect(system?.role).toBe("system");
    expect(system?.content).toContain("Paris");
    expect(system?.content).toContain("hotelero");
    expect(system?.content).not.toMatch(/\$\s*\d|B\/\.\s*\d|\d+\s*%\s*de descuento/);
  });

  test("AC-24: sin medidas → flags missing de ancho y alto, sin duplicar los del LLM", async () => {
    const { llm } = fakeLlm(ac24);

    const [line] = await extractLines("una cortina bonita para la sala", { llm, resolve });

    const missing = line?.flags.filter((f) => f.kind === "missing").map((f) => f.field);
    expect(missing?.sort()).toEqual(["heightCm", "widthCm"]);
  });

  test("AC-24: sin cantidad → flag missing de quantity", async () => {
    const reply = { lines: [{ ...ac23.lines[0], quantity: null }] };
    const { llm } = fakeLlm(reply);

    const [line] = await extractLines("roller blackout de 1.80 x 2.10", { llm, resolve });

    expect(line?.flags).toContainEqual(
      expect.objectContaining({ field: "quantity", kind: "missing" }),
    );
  });

  test("AC-24: producto ambiguo → productId null y flag uncertain (no se confía en el id del LLM)", async () => {
    const { llm } = fakeLlm(ac24);

    const [line] = await extractLines("una cortina bonita para la sala", { llm, resolve });

    expect(line?.productId).toBeNull();
    expect(line?.flags).toContainEqual(
      expect.objectContaining({ field: "productId", kind: "uncertain" }),
    );
  });

  test("AC-24: producto con una sola coincidencia en el catálogo → productId resuelto, sin uncertain", async () => {
    const { llm } = fakeLlm(ac25);

    const [line] = await extractLines("dos roller paris", { llm, resolve });

    expect(line?.productId).toBe("p-paris");
    expect(line?.flags.some((f) => f.field === "productId")).toBe(false);
  });

  test("AC-34: producto ambiguo → candidatos del catálogo (id + nombre), nunca los del LLM", async () => {
    const velo = {
      ...ac24.lines[0],
      productQuery: "velo liso riel grabber o hotelero",
      candidates: [{ id: "inventado", name: "Del LLM" }],
    };
    const { llm } = fakeLlm({
      lines: [velo, { ...velo, productQuery: "roller paris", category: "roller" }],
    });

    const [ambiguous, unique] = await extractLines("velos", { llm, resolve });

    expect(ambiguous?.productId).toBeNull();
    expect(ambiguous?.candidates).toEqual([
      { id: "p-velo-grabber", name: "Velo Liso – Riel Grabber" },
      { id: "p-velo-hotelero", name: "Velo Liso – Riel Hotelero" },
    ]);
    expect(unique?.candidates).toEqual([]);
  });

  test("AC-25: los campos de precio o descuento que devuelva el LLM se descartan", async () => {
    const { llm } = fakeLlm(ac25);

    const lines = await extractLines("dos roller paris con cenefa", { llm, resolve });

    const json = JSON.stringify(lines);
    expect(json).not.toMatch(/price|discount|total|cents|bp"/i);
    expect(lines[0]).toMatchObject({ quantity: 2, widthCm: 180, heightCm: 210, valance: true });
  });

  test("AC-26: JSON inválido → 1 reintento con el error; si el segundo es válido, se usa", async () => {
    const { llm, calls } = fakeLlm("esto no es JSON", ac23);

    const lines = await extractLines(PHRASE, { llm, resolve });

    expect(lines[0]?.widthCm).toBe(180);
    expect(calls).toHaveLength(2);
    expect(calls[1]?.at(-1)?.content).toContain("JSON");
  });

  test("AC-26: el reintento lleva el error de Zod (ej. medidas en metros)", async () => {
    const { llm, calls } = fakeLlm(metros, ac23);

    await extractLines(PHRASE, { llm, resolve });

    expect(calls).toHaveLength(2);
    const retry = calls[1]?.at(-1)?.content ?? "";
    expect(retry).toContain("widthCm");
    expect(calls[1]?.at(-2)?.role).toBe("assistant");
  });

  test("AC-26: dos respuestas inválidas → AiUnavailableError, sin tercer intento", async () => {
    const { llm, calls } = fakeLlm("no", metros, ac23);

    await expect(extractLines(PHRASE, { llm, resolve })).rejects.toBeInstanceOf(AiUnavailableError);
    expect(calls).toHaveLength(2);
  });

  test("AC-26: el LLM falla (red, timeout, HTTP) → AiUnavailableError", async () => {
    const { llm } = fakeLlm(new Error("timeout"));

    await expect(extractLines(PHRASE, { llm, resolve })).rejects.toBeInstanceOf(AiUnavailableError);
  });
});

describe("inMemoryResolver", () => {
  test("coincide si todas las palabras del nombre del producto están en la consulta", async () => {
    expect((await resolve("roller blackout paris", "roller")).map((p) => p.id)).toEqual([
      "p-paris",
    ]);
    expect((await resolve("velo liso riel hotelero", null)).map((p) => p.id)).toEqual([
      "p-velo-hotelero",
    ]);
  });

  test("filtra por categoría y no inventa coincidencias", async () => {
    expect(await resolve("paris", "curtain")).toEqual([]);
    expect(await resolve("cortina", null)).toEqual([]);
  });

  test("sin coincidencia exacta sugiere los de la categoría con palabras en común, sin fijar ninguno", async () => {
    const suggested = await resolve("roller blackout", "roller");
    expect(suggested.map((p) => p.id)).toEqual(["p-sheer-bo"]);
    expect(suggested.every((p) => p.partial)).toBe(true);
    expect((await resolve("roller blackout paris", "roller"))[0]?.partial).toBeUndefined();
  });

  test("una sola sugerencia no se elige sola: queda como candidata y marcada", async () => {
    const { llm } = fakeLlm({ lines: [{ ...ac23.lines[0], productQuery: "roller blackout" }] });
    const [line] = await extractLines("roller blackout 180 x 220", { llm, resolve });
    expect(line?.productId).toBeNull();
    expect(line?.candidates.map((c) => c.id)).toEqual(["p-sheer-bo"]);
    expect(line?.flags.some((f) => f.field === "productId")).toBe(true);
  });
});

describe("extractLines — revisión del PR #42 (#43)", () => {
  const withNotes = (notes: string | null) => ({ lines: [{ ...ac23.lines[0], notes }] });

  test("AC-25: un precio o descuento dentro de notes se descarta y se marca", async () => {
    const { llm } = fakeLlm(notesWithPrice);

    const [line] = await extractLines("dos roller paris", { llm, resolve });

    expect(line?.notes).toBeNull();
    expect(JSON.stringify(line)).not.toMatch(/\$|45|10%|cierra hoy/);
    expect(line?.flags).toContainEqual(
      expect.objectContaining({ field: "notes", kind: "uncertain" }),
    );
  });

  test.each([
    ["sale en B/. 30"],
    ["cuesta 120 dólares"],
    ["precio especial"],
    ["hacerle una rebaja"],
    ["total 250 balboas"],
    ["20% off"],
    ["a 45 c/u"],
    ["dcto 10"],
    ["desc. 10"],
    ["con 10% menos"],
    ["USD45"],
    ["B/45"],
    ["gratis la instalación"],
    ["cobrarle 45"],
  ])("AC-25: notes con monto %p → null", async (notes) => {
    const { llm } = fakeLlm(withNotes(notes));

    const [line] = await extractLines(PHRASE, { llm, resolve });

    expect(line?.notes).toBeNull();
  });

  test.each([
    ["instalar el lunes en la mañana"],
    ["tela screen al 5 % de apertura"],
    ["off white"],
    ["color off-white"],
    ["blackout total"],
    ["oscurecimiento total"],
    ["cubrir el total de la ventana"],
    ["tela color cobre"],
    ["descripción: ventana alta"],
  ])("AC-25: notes sin montos %p se conservan", async (notes) => {
    const { llm } = fakeLlm(withNotes(notes));

    const [line] = await extractLines(PHRASE, { llm, resolve });

    expect(line?.notes).toBe(notes);
    expect(line?.flags.some((f) => f.field === "notes")).toBe(false);
  });

  test("AC-24: el prompt no permite suponer cantidad 1: lo no dicho va en null + missing", async () => {
    const { llm, calls } = fakeLlm(ac23);

    await extractLines(PHRASE, { llm, resolve });

    const system = calls[0]?.[0]?.content ?? "";
    expect(system).not.toMatch(/usa 1/);
    expect(system).not.toMatch(/"quantity":1[,}]/);
    expect(system).toMatch(/`quantity`[^\n]*`null`[^\n]*`missing`/);
  });

  test("#43: el flag de producto siempre va en productId (el prompt no pide productQuery)", async () => {
    const { llm, calls } = fakeLlm(notesWithPrice);

    const [line] = await extractLines("dos roller paris", { llm, resolve });

    // El LLM marcó productQuery, pero el producto se resolvió: no queda flag de producto.
    expect(line?.productId).toBe("p-paris");
    expect(line?.flags.some((f) => f.field === "productQuery" || f.field === "productId")).toBe(
      false,
    );
    expect(calls[0]?.[0]?.content).not.toMatch(/`uncertain` en `productQuery`/);
  });

  test("#43: producto sin resolver → un solo flag uncertain en productId aunque el LLM ya marcara", async () => {
    const reply = {
      lines: [
        {
          ...ac24.lines[0],
          flags: [
            { field: "productQuery", kind: "uncertain", reason: "ambiguo" },
            { field: "productId", kind: "uncertain", reason: "ambiguo" },
          ],
        },
      ],
    };
    const { llm } = fakeLlm(reply);

    const [line] = await extractLines("una cortina bonita", { llm, resolve });

    const product = line?.flags.filter(
      (f) => f.field === "productQuery" || f.field === "productId",
    );
    expect(product).toEqual([expect.objectContaining({ field: "productId", kind: "uncertain" })]);
  });
});

describe("extractLines — segunda revisión del PR #44", () => {
  const withLine = (patch: object) => ({ lines: [{ ...ac23.lines[0], ...patch }] });

  test("AC-25: el reason de un flag del LLM con montos se reemplaza por un motivo genérico", async () => {
    const reason = "cliente pidió a $45 con 10% desc.";
    const { llm } = fakeLlm(withLine({ flags: [{ field: "widthCm", kind: "uncertain", reason }] }));

    const [line] = await extractLines(PHRASE, { llm, resolve });

    const flag = line?.flags.find((f) => f.field === "widthCm");
    expect(flag?.kind).toBe("uncertain");
    expect(flag?.reason).not.toMatch(/\$|45|desc\./);
  });

  test("AC-25: el reason de un flag sin montos se conserva", async () => {
    const reason = "no está claro si son metros o pulgadas";
    const { llm } = fakeLlm(withLine({ flags: [{ field: "widthCm", kind: "uncertain", reason }] }));

    const [line] = await extractLines(PHRASE, { llm, resolve });

    expect(line?.flags.find((f) => f.field === "widthCm")?.reason).toBe(reason);
  });

  test.each([["room"], ["fabric"], ["motorHint"]])(
    "AC-25: %s con un monto se conserva, pero se marca uncertain",
    async (field) => {
      const { llm } = fakeLlm(withLine({ [field]: "algo de $45" }));

      const [line] = await extractLines(PHRASE, { llm, resolve });

      expect((line as Record<string, unknown>)[field]).toBe("algo de $45");
      expect(line?.flags).toContainEqual(expect.objectContaining({ field, kind: "uncertain" }));
    },
  );

  test("AC-25: productQuery con un monto se conserva, pero se marca uncertain", async () => {
    const { llm } = fakeLlm(withLine({ productQuery: "roller blackout de $45" }));

    const [line] = await extractLines(PHRASE, { llm, resolve });

    expect(line?.productQuery).toBe("roller blackout de $45");
    expect(line?.flags).toContainEqual(
      expect.objectContaining({ field: "productQuery", kind: "uncertain" }),
    );
  });
});
