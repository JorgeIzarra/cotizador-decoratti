import { Hono } from "hono";
import { csrf } from "hono/csrf";
import {
  type AuthDeps,
  type AuthEnv,
  createAuthRoutes,
  isApiPath,
  requireRole,
  requireSession,
} from "./api/auth";
import { extract, extractDeps } from "./api/extract";
import { health } from "./api/health";
import { createQuotes } from "./api/quotes";
import { accessoryOptions } from "./db/catalog";
import { db } from "./db/client";
import { lineProblems } from "./db/quotes";
import { createMcp } from "./mcp/server";
import { createQuotePdf } from "./pdf/route";
import { createCatalogAdmin } from "./web/catalog-admin";
import { createExtractView } from "./web/extract-view";
import { notFoundPage } from "./web/pages/not-found";
import { createQuoteViews } from "./web/quote-views";
import { web } from "./web/routes";
import { createUsersAdmin } from "./web/users-admin";

export const isProduction = (env: NodeJS.ProcessEnv = process.env) =>
  env.NODE_ENV === "production" || !!env.RENDER;

/**
 * `LLM_MODE=fake` es solo para las E2E. En producción el servidor no arranca:
 * devolvería siempre la misma línea [DEMO] y la cotización no correspondería al pedido.
 */
export function assertLlmMode(env: NodeJS.ProcessEnv = process.env): void {
  if (env.LLM_MODE === "fake" && isProduction(env))
    throw new Error(
      "LLM_MODE=fake no está permitido en producción: /api/extract devolvería líneas [DEMO] fijas. Quita LLM_MODE o configura OPENROUTER_*.",
    );
}

export function createApp(
  deps: AuthDeps = {
    db,
    secret: process.env.SESSION_SECRET,
    secure: isProduction(),
    origin: process.env.APP_ORIGIN || process.env.RENDER_EXTERNAL_URL,
  },
) {
  const app = new Hono<AuthEnv>();
  // Los middlewares van antes que las rutas: todo lo que se monte después queda cubierto.
  // Sin origen configurado (local) compara contra la URL de la petición.
  app.use(csrf(deps.origin ? { origin: new URL(deps.origin).origin } : undefined));
  app.use(requireSession(deps));
  app.use("/catalog/*", requireRole("admin")); // incluye /catalog (AC-17)
  app.use("/users/*", requireRole("admin")); // incluye /users
  app.route("/", health);
  app.route("/", createAuthRoutes(deps));
  app.route("/", extract);
  app.route("/", createQuotes(deps.db));
  app.route("/", createMcp(deps.db));
  app.route("/", createQuotePdf(deps.db));
  app.route("/", createQuoteViews(deps.db));
  app.route(
    "/",
    createExtractView({
      ...extractDeps,
      accessories: accessoryOptions(deps.db),
      checkLines: (lines) => lineProblems(deps.db, lines),
    }),
  );
  app.route("/", createCatalogAdmin(deps.db));
  app.route("/", createUsersAdmin(deps.db));
  app.route("/", web);
  app.notFound((c) =>
    isApiPath(c)
      ? c.json({ error: { code: "NOT_FOUND", message: "No encontrado" } }, 404)
      : c.html(notFoundPage(!!c.get("user")), 404),
  );
  return app;
}

export const app = createApp();
