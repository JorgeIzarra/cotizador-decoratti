import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { createQuote, customerSchema } from "../../db/quotes";
import type { McpDeps } from "../server";
import { mcpLines, toolResult, zoneId } from "./shared";

export function registerCrearBorrador(server: McpServer, { db, userId, today }: McpDeps) {
  server.registerTool(
    "crear_borrador",
    {
      description:
        "Crea una cotización en borrador para que la dueña la revise. Medidas en cm. No acepta precios ni descuentos. Devuelve { quoteId, code (número), totals } en centavos.",
      inputSchema: z.strictObject({ customer: customerSchema, lines: mcpLines, zoneId }),
    },
    (args) =>
      toolResult(async () => {
        const q = await createQuote(db, userId, args, today());
        const { linesTotalCents, zoneSurchargeCents, visitsCents, subtotalCents, itbmsCents } = q;
        return {
          quoteId: q.id,
          code: q.number,
          totals: {
            linesTotalCents,
            zoneSurchargeCents,
            visitsCents,
            subtotalCents,
            itbmsCents,
            totalCents: q.totalCents,
          },
        };
      }),
  );
}
