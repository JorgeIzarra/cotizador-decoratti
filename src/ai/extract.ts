import { z } from "zod";
import type { ProductResolver } from "./catalog";
import { AiUnavailableError, type ChatMessage, type LlmClient } from "./llm";
import { type ExtractedLine, extractionSchema } from "./schema";

const SYSTEM_PROMPT = await Bun.file(new URL("./prompts/extract.md", import.meta.url)).text();
const REQUIRED = ["quantity", "widthCm", "heightCm"] as const;
const PRODUCT_FIELDS = new Set(["productQuery", "productId"]);
// Montos o palabras de precio/descuento (sin tildes). Un "5 %" suelto se permite: es apertura de tela.
const MONEY =
  /[$€]|b\/\.|\b(usd|dolar(es)?|balboas?|precios?|costos?|cuesta|descuentos?|rebajas?|ofertas?|total|off)\b/;
const mentionsMoney = (text: string) =>
  MONEY.test(
    text
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase(),
  );

export type ExtractDeps = { llm: LlmClient; resolve: ProductResolver };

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
export async function extractLines(text: string, deps: ExtractDeps): Promise<ExtractedLine[]> {
  const lines = await askLlm(text, deps.llm);
  return Promise.all(
    lines.map(async (line) => {
      // El flag del producto lo decide el catálogo, nunca el LLM: siempre en `productId`.
      const flags = line.flags.filter((f) => !PRODUCT_FIELDS.has(f.field));
      for (const field of REQUIRED) {
        if (line[field] === null && !hasFlag(line, field, "missing"))
          flags.push({ field, kind: "missing", reason: "No se indicó en el texto." });
      }
      const matches = await deps.resolve(line.productQuery, line.category);
      const productId = matches.length === 1 ? (matches[0]?.id ?? null) : null;
      if (productId === null)
        flags.push({
          field: "productId",
          kind: "uncertain",
          reason: matches.length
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
      return { ...line, productId, notes, flags };
    }),
  );
}
