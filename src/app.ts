import { type Context, Hono, type Next } from "hono";
import { bodyLimit } from "hono/body-limit";
import { csrf } from "hono/csrf";
import { secureHeaders } from "hono/secure-headers";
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
import { createLimiter } from "./api/limiter";
import { createQuotes } from "./api/quotes";
import { accessoryOptions } from "./db/catalog";
import { db } from "./db/client";
import { lineProblems } from "./db/quotes";
import { createMcp } from "./mcp/server";
import { createQuotePdf } from "./pdf/route";
import { createCatalogAdmin } from "./web/catalog-admin";
import { createExtractView, manualReview } from "./web/extract-view";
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

/** Solo scripts y estilos propios: htmx corre sin eval (allowEval: false en el layout). */
export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");
const MAX_BODY_BYTES = 1024 * 1024;
/** Interpretaciones con IA por usuario y hora: cada una cuesta en OpenRouter. */
export const AI_PER_HOUR = 30;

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
  app.use(
    secureHeaders({
      // no-referrer (el valor por defecto) haría que el navegador mande `Origin: null` en los
      // formularios y el CSRF los rechazaría.
      referrerPolicy: "same-origin",
      strictTransportSecurity: deps.secure ? "max-age=31536000; includeSubDomains" : false,
    }),
  );
  // CSP solo en HTML: en el PDF podría bloquear el visor del navegador.
  app.use(async (c, next) => {
    await next();
    if (c.res.headers.get("Content-Type")?.startsWith("text/html"))
      c.res.headers.set("Content-Security-Policy", CSP);
  });
  app.use(
    bodyLimit({
      maxSize: MAX_BODY_BYTES,
      onError: (c) =>
        isApiPath(c)
          ? c.json(
              { error: { code: "PAYLOAD_TOO_LARGE", message: "Petición demasiado grande" } },
              413,
            )
          : c.text("Petición demasiado grande", 413),
    }),
  );
  // Sin origen configurado (local) compara contra la URL de la petición.
  app.use(csrf(deps.origin ? { origin: new URL(deps.origin).origin } : undefined));
  app.use(requireSession(deps));
  app.use("/catalog/*", requireRole("admin")); // incluye /catalog (AC-17)
  app.use("/users/*", requireRole("admin")); // incluye /users
  // Cuota de IA por usuario, compartida por la API y la vista (cuenta antes de validar el cuerpo).
  const aiUses = createLimiter(AI_PER_HOUR, 60 * 60 * 1000);
  const aiQuota = async (c: Context<AuthEnv>, next: Next) => {
    if (!aiUses.take(c.get("user").id)) return next();
    const message = `Llegaste al límite de ${AI_PER_HOUR} interpretaciones por hora. Carga las líneas a mano o espera un rato.`;
    // Vista htmx: 200 con la carga manual (htmx no muestra 4xx).
    return isApiPath(c)
      ? c.json({ error: { code: "RATE_LIMITED", message } }, 429)
      : c.html(manualReview(message));
  };
  app.post("/api/extract", aiQuota);
  app.post("/quotes/new/extract", aiQuota);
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
