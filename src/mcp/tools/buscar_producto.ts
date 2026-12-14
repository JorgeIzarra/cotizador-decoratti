import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { McpDeps } from "../server";
import { toolResult } from "./shared";

export function registerBuscarProducto(server: McpServer, { resolve }: McpDeps) {
  server.registerTool(
    "buscar_producto",
    {
      description:
        "Busca productos activos del catálogo cuyo nombre aparece completo en el texto (p. ej. «roller línea demo»). Devuelve { products: { id, name, category, partial? }[] }; usa el id en las líneas. Si no hay coincidencia exacta devuelve sugerencias con partial: true: no uses su id sin que la dueña confirme el modelo.",
      inputSchema: z.strictObject({ query: z.string().trim().min(1).max(200) }),
    },
    ({ query }) => toolResult(async () => ({ products: await resolve(query, null) })),
  );
}
