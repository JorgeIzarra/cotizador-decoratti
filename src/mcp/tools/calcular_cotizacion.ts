import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { editable, previewQuote } from "../../db/quotes";
import type { McpDeps } from "../server";
import { mcpLines, toolResult, zoneId } from "./shared";

export function registerCalcularCotizacion(server: McpServer, { db }: McpDeps) {
  server.registerTool(
    "calcular_cotizacion",
    {
      description:
        "Calcula los totales de una cotización con el catálogo vigente, sin guardarla. Medidas en cm. No acepta precios ni descuentos. Devuelve QuoteTotals (montos en centavos).",
      inputSchema: z.strictObject({
        lines: mcpLines,
        zoneId,
        extraVisits: editable.extraVisits,
      }),
    },
    (args) => toolResult(() => previewQuote(db, args)),
  );
}
