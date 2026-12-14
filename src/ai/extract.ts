import { z } from "zod";
import type { ProductResolver } from "./catalog";
import { AiUnavailableError, type ChatMessage, type LlmClient } from "./llm";
import { type ExtractedLine, extractionSchema } from "./schema";

const SYSTEM_PROMPT = await Bun.file(new URL("./prompts/extract.md", import.meta.url)).text();
const REQUIRED = ["quantity", "widthCm", "heightCm"] as const;
const PRODUCT_FIELDS = new Set(["productQuery", "productId"]);
const FREE_TEXT = ["productQuery", "room", "fabric", "motorHint"] as const;
const MONEY_REASON = "Motivo descartado: mencionaba precios o descuentos.";
// Montos o palabras de precio/descuento (texto sin tildes). Un "%" solo se permite (apertura de
// tela, "screen 5 %"); cuenta como descuento con "off"/"menos". "total" y "off" exigen un número
// cerca para no marcar "blackout total" ni "off white".
// shortcut: lista negra, siempre tendrá huecos; la defensa real es que estos campos de texto nunca
// llegan al motor de precios. Ampliar con los casos que muestren las evals (#23).
const MONEY =
  /[$€]|usd|b\/\.?\s*\d|c\/u|\d\s*%\s*(off|menos)\b|\btotal\s*:?\s*\d|\b(dolar(es)?|balboas?|precios?|costos?|cuestan?|descuentos?|dcto|desc|rebajas?|rebajad\w*|ofertas?|gratis|cobr(a|an|ar|arle|arles|o|amos))\b/;
const mentionsMoney = (text: string) =>
  MONEY.test(
    text
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase(),
  );

export type ExtractDeps = { llm: LlmClient; resolve: ProductResolver };
/** Productos del catálogo entre los que la dueña elige cuando hay varias coincidencias (#53). */
export type Candidate = { id: string; name: string };
/** Fuera del esquema del LLM: los candidatos los pone el catálogo, nunca el modelo. */
export type ResolvedLine = ExtractedLine & { candidates: Candidate[] };

/** Valida la respuesta del modelo; devuelve las líneas o el error legible para el reintento. */
function parse(raw: string): { lines: ExtractedLine[] } | { error: string } {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { error: "La respuesta no es JSON válido." };
  }
  const result = extractionSchema.safeParse(json);
  return result.success ? result.data : { error: z.prettifyError(result.error) };
}

async function askLlm(text: string, llm: LlmClient): Promise<ExtractedLine[]> {
  const messages: ChatMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: text },
  ];
  for (let attempt = 0; attempt < 2; attempt++) {
    let raw: string;
    try {
      raw = await llm(messages);
    } catch {
      throw new AiUnavailableError("El modelo no respondió.");
    }
    const parsed = parse(raw);
    if ("lines" in parsed) return parsed.lines;
    messages.push(
      { role: "assistant", content: raw },
      {
        role: "user",
        content: `Tu respuesta no pasó la validación:\n${parsed.error}\nDevuelve solo el JSON corregido.`,
      },
    );
  }
  throw new AiUnavailableError("El modelo devolvió dos respuestas inválidas.");
}

const hasFlag = (line: ExtractedLine, field: string, kind: "missing" | "uncertain") =>
  line.flags.some((f) => f.field === field && f.kind === kind);

/**
 * Texto libre → líneas validadas (BR-15). La IA solo interpreta: el productId sale del
 * catálogo, nunca del modelo, y los campos obligatorios ausentes se marcan aquí (AC-24).
 */
export async function extractLines(text: string, deps: ExtractDeps): Promise<ResolvedLine[]> {
  const lines = await askLlm(text, deps.llm);
  return Promise.all(
    lines.map(async (line) => {
      // El flag del producto lo decide el catálogo, nunca el LLM: siempre en `productId`.
      // AC-25: el motivo de un flag del LLM tampoco puede traer montos.
      const flags = line.flags
        .filter((f) => !PRODUCT_FIELDS.has(f.field))
        .map((f) => (mentionsMoney(f.reason) ? { ...f, reason: MONEY_REASON } : f));
      // Los demás textos libres se conservan (los necesita la dueña) pero se marcan.
      for (const field of FREE_TEXT) {
        const value = line[field];
        if (value !== null && mentionsMoney(value))
          flags.push({ field, kind: "uncertain", reason: "Menciona precios o descuentos." });
      }
      for (const field of REQUIRED) {
        if (line[field] === null && !hasFlag(line, field, "missing"))
          flags.push({ field, kind: "missing", reason: "No se indicó en el texto." });
      }
      const matches = await deps.resolve(line.productQuery, line.category);
      const partial = matches[0]?.partial === true;
      const productId = matches.length === 1 && !partial ? (matches[0]?.id ?? null) : null;
      if (productId === null)
        flags.push({
          field: "productId",
          kind: "uncertain",
          reason: partial
            ? "Sin coincidencia exacta: elige el modelo."
            : matches.length
              ? "Varios productos coinciden."
              : "Sin coincidencia en el catálogo.",
        });
      // BR-15/AC-25: una nota con montos o descuentos se descarta entera.
      let notes = line.notes;
      if (notes !== null && mentionsMoney(notes)) {
        notes = null;
        flags.push({
          field: "notes",
          kind: "uncertain",
          reason: "Se descartó una nota con precios o descuentos.",
        });
      }
      const candidates =
        matches.length > 1 || partial ? matches.map(({ id, name }) => ({ id, name })) : [];
      return { ...line, productId, candidates, notes, flags };
    }),
  );
}
