import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { listQuotes, statusSchema } from "../../db/quotes";
import type { McpDeps } from "../server";
import { toolResult } from "./shared";

export function registerListarCotizaciones(server: McpServer, { db, today }: McpDeps) {
  server.registerTool(
    "listar_cotizaciones",
    {
      description:
        "Lista las cotizaciones más recientes primero (hasta 50), con estado, cliente y total en centavos. Filtro opcional por estado.",
      inputSchema: z.strictObject({ status: statusSchema.optional() }),
    },
    ({ status }) => toolResult(async () => ({ quotes: await listQuotes(db, status, today()) })),
  );
}
