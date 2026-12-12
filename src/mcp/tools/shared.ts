import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { editable, lineSchema, QuoteError } from "../../db/quotes";

// Como QuoteLineInput pero sin `extraDiscountBp`: el descuento adicional solo lo pone la dueña
// en la interfaz. Objetos estrictos: un precio o descuento en la entrada se rechaza (AC-30).
export const mcpLines = z
  .array(lineSchema.omit({ extraDiscountBp: true }))
  .min(1)
  .max(50);
export const { zoneId } = editable;

const asJson = (value: unknown): CallToolResult["content"] => [
  { type: "text", text: JSON.stringify(value) },
];

/**
 * Respuesta en JSON (o el contenido que arme `toContent`); un QuoteError conserva su código y
 * detalles (specs/api.md § Errores). Otro error → `INTERNAL` genérico: no filtra mensajes de la BD.
 */
export async function toolResult<T>(
  run: () => Promise<T>,
  toContent: (value: T) => CallToolResult["content"] = asJson,
): Promise<CallToolResult> {
  try {
    return { content: toContent(await run()) };
  } catch (e) {
    let error: Record<string, unknown> = { code: "INTERNAL", message: "Error interno" };
    if (e instanceof QuoteError) {
      const { code, message, details } = e;
      error = { code, message, ...(details ? { details } : {}) };
    } else console.error(e);
    return { isError: true, content: asJson({ error }) };
  }
}
