import { Hono } from "hono";
import { z } from "zod";
import { inMemoryResolver } from "../ai/catalog";
import { type ExtractDeps, extractLines } from "../ai/extract";
import { AiUnavailableError, openRouterClient } from "../ai/llm";

const bodySchema = z.object({ text: z.string().trim().min(1).max(2000) });

/**
 * POST /api/extract: { text } → { lines: ExtractedLine[] } (specs/api.md).
 * Exige sesión: `createApp` la monta detrás de `requireSession`.
 */
export function createExtract(deps: ExtractDeps) {
  const route = new Hono();
  route.post("/api/extract", async (c) => {
    const body = bodySchema.safeParse(await c.req.json().catch(() => null));
    if (!body.success)
      return c.json(
        {
          error: { code: "VALIDATION_ERROR", message: "Se requiere `text` (1 a 2000 caracteres)." },
        },
        400,
      );
    try {
      return c.json({ lines: await extractLines(body.data.text, deps) });
    } catch (err) {
      if (!(err instanceof AiUnavailableError)) throw err;
      return c.json(
        {
          error: {
            code: "AI_UNAVAILABLE",
            message:
              "La IA no está disponible en este momento. Puedes cargar las líneas en forma manual.",
          },
        },
        503,
      );
    }
  });
  return route;
}

// [[PENDIENTE: resolver con la herramienta MCP buscar_producto (#28)]]; mientras, catálogo vacío → todo `uncertain`.
export const extractDeps: ExtractDeps = { llm: openRouterClient(), resolve: inMemoryResolver([]) };
export const extract = createExtract(extractDeps);
