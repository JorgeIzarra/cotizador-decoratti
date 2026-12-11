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

/** Respuesta en JSON; un QuoteError conserva su código y detalles (specs/api.md § Errores). */
export async function toolResult(run: () => Promise<unknown>): Promise<CallToolResult> {
  try {
    return { content: [{ type: "text", text: JSON.stringify(await run()) }] };
  } catch (e) {
    if (!(e instanceof QuoteError)) throw e;
    const { code, message, details } = e;
    const error = { code, message, ...(details ? { details } : {}) };
    return { isError: true, content: [{ type: "text", text: JSON.stringify({ error }) }] };
  }
}
