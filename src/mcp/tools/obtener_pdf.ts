import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { quotePdf } from "../../pdf/route";
import type { McpDeps } from "../server";
import { toolResult } from "./shared";

export function registerObtenerPdf(server: McpServer, { db, today }: McpDeps) {
  server.registerTool(
    "obtener_pdf",
    {
      description:
        "Devuelve el PDF de una cotización (montos congelados) como recurso en base64; `uri` es la ruta de descarga en la app (requiere sesión).",
      inputSchema: z.strictObject({ quoteId: z.uuid() }),
    },
    ({ quoteId }) =>
      toolResult(
        () => quotePdf(db, quoteId, today()),
        ({ number, pdf }) => [
          {
            type: "text",
            text: JSON.stringify({ quoteId, code: number, url: `/quotes/${quoteId}/pdf` }),
          },
          {
            type: "resource",
            resource: {
              uri: `/quotes/${quoteId}/pdf`,
              mimeType: "application/pdf",
              blob: Buffer.from(pdf).toString("base64"),
            },
          },
        ],
      ),
  );
}
