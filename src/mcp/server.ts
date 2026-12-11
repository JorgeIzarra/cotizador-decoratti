// Servidor MCP del cotizador (specs/api.md § Servidor MCP). Las herramientas llaman al dominio
// (src/db/quotes, src/domain/pricing): ningún monto sale de la entrada ni del LLM (AC-30).
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { Hono } from "hono";
import { dbResolver, type ProductResolver } from "../ai/catalog";
import type { AuthEnv } from "../api/auth";
import type { db as defaultDb } from "../db/client";
import { todayInPanama } from "../domain/quotes";
import { registerBuscarProducto } from "./tools/buscar_producto";
import { registerCalcularCotizacion } from "./tools/calcular_cotizacion";
import { registerCrearBorrador } from "./tools/crear_borrador";
import { registerListarCotizaciones } from "./tools/listar_cotizaciones";
import { registerObtenerPdf } from "./tools/obtener_pdf";

export type McpDeps = {
  db: typeof defaultDb;
  resolve: ProductResolver;
  /** Usuario de la sesión: el borrador se crea a su nombre, nunca a nombre de la entrada. */
  userId: string;
  today: () => string;
};

export function createMcpServer(deps: McpDeps): McpServer {
  const server = new McpServer({ name: "cotizador-decoratti", version: "0.1.0" });
  registerBuscarProducto(server, deps);
  registerCalcularCotizacion(server, deps);
  registerCrearBorrador(server, deps);
  registerListarCotizaciones(server, deps);
  registerObtenerPdf(server, deps);
  return server;
}

/**
 * `/mcp` con HTTP streamable sin estado: un servidor por petición, con el usuario de la sesión.
 * Exige sesión: `createApp` lo monta detrás de `requireSession`.
 */
export function createMcp(db: typeof defaultDb, today: () => string = () => todayInPanama()) {
  const route = new Hono<AuthEnv>();
  const resolve = dbResolver(db);
  // Sin estado: no hay stream SSE (GET) ni sesión que cerrar (DELETE).
  route.on(["GET", "DELETE"], "/mcp", (c) => c.body(null, 405, { Allow: "POST" }));
  route.post("/mcp", async (c) => {
    const server = createMcpServer({ db, resolve, userId: c.get("user").id, today });
    const transport = new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });
    await server.connect(transport);
    return transport.handleRequest(c.req.raw);
  });
  return route;
}
