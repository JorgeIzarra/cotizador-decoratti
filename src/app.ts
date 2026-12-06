import { Hono } from "hono";
import { csrf } from "hono/csrf";
import {
  type AuthDeps,
  type AuthEnv,
  createAuthRoutes,
  requireRole,
  requireSession,
} from "./api/auth";
import { health } from "./api/health";
import { db } from "./db/client";

export const isProduction = () => process.env.NODE_ENV === "production" || !!process.env.RENDER;

export function createApp(
  deps: AuthDeps = { db, secret: process.env.SESSION_SECRET, secure: isProduction() },
) {
  const app = new Hono<AuthEnv>();
  // Los middlewares van antes que las rutas: todo lo que se monte después queda cubierto.
  app.use(csrf());
  app.use(requireSession(deps));
  app.use("/catalog/*", requireRole("admin")); // incluye /catalog (AC-17)
  app.route("/", health);
  app.route("/", createAuthRoutes(deps));
  return app;
}

export const app = createApp();
