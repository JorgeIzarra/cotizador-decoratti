// Sesión y roles (specs/api.md, "Sesión y roles").
import { eq } from "drizzle-orm";
import { type Context, Hono } from "hono";
import { deleteCookie, getSignedCookie, setSignedCookie } from "hono/cookie";
import { createMiddleware } from "hono/factory";
import { z } from "zod";
import type { createClient } from "../db/client";
import { users } from "../db/schema";
import { forbiddenPage, loginPage } from "../web/auth/login";

const COOKIE = "session";
// shortcut: cookie firmada sin revocación en el servidor; pasar a tabla de sesiones si hay que
// cerrar sesiones una por una (varios usuarios o un teléfono perdido).
const TTL_SECONDS = 7 * 24 * 60 * 60;
const MAX_ATTEMPTS = 5;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;

export type AuthDeps = {
  db: ReturnType<typeof createClient>["db"];
  secret: string | undefined;
  secure: boolean;
  /** URL pública; necesaria tras un proxy TLS para que CSRF reconozca el `Origin`. */
  origin?: string;
};
export type AuthUser = { id: string; name: string; role: "admin" | "staff" };
export type AuthEnv = { Variables: { user: AuthUser } };

export const normalizeEmail = z.string().trim().toLowerCase().pipe(z.email().max(254));
const credentials = z.object({ email: normalizeEmail, password: z.string().min(1).max(200) });

export function requireSecret(secret: string | undefined): string {
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET falta o tiene menos de 32 caracteres");
  }
  return secret;
}

export const isApiPath = (c: Context) => /^\/(api|mcp)(\/|$)/.test(c.req.path);

function unauthorized(c: Context) {
  if (c.req.header("HX-Request")) {
    c.header("HX-Redirect", "/login");
    return c.body(null, 401);
  }
  if (isApiPath(c)) {
    return c.json({ error: { code: "UNAUTHORIZED", message: "Inicia sesión" } }, 401);
  }
  return c.redirect("/login");
}

/** Exige sesión en todo salvo las rutas públicas: una ruta nueva queda protegida por defecto. */
export const requireSession = ({ db, secret }: AuthDeps) =>
  createMiddleware<AuthEnv>(async (c, next) => {
    const { path } = c.req;
    // /assets/* son estáticos sin datos: la página de login y el layout los necesitan sin sesión.
    if (path === "/login" || path === "/health" || path.startsWith("/assets/")) return next();
    if (!c.req.header("Cookie")) return unauthorized(c);
    const value = await getSignedCookie(c, requireSecret(secret), COOKIE);
    const [id, expires] = value ? value.split(".") : [];
    if (!z.uuid().safeParse(id).success || !(Number(expires) > Date.now())) return unauthorized(c);
    const [user] = await db
      .select({ id: users.id, name: users.name, role: users.role })
      .from(users)
      .where(eq(users.id, id as string));
    if (!user) return unauthorized(c);
    c.set("user", user);
    return next();
  });

export const requireRole = (role: AuthUser["role"]) =>
  createMiddleware<AuthEnv>(async (c, next) => {
    if (c.get("user")?.role === role) return next();
    if (!isApiPath(c)) return c.html(forbiddenPage(), 403);
    return c.json({ error: { code: "FORBIDDEN", message: "No tienes permiso" } }, 403);
  });

export function createAuthRoutes({ db, secret, secure }: AuthDeps) {
  const routes = new Hono();
  const cookieOptions = { path: "/", httpOnly: true, sameSite: "Lax", secure } as const;
  // Se verifica contra este hash cuando el correo no existe, para no delatarlo por el tiempo.
  let dummyHash: Promise<string> | undefined;

  // shortcut: memoria, una sola instancia; pasar a BD o Redis si hay más instancias.
  const attempts = new Map<string, { count: number; resetAt: number }>();
  /** Cuenta el intento antes de verificar, para que las peticiones simultáneas no se cuelen. */
  function tooManyAttempts(email: string): boolean {
    const now = Date.now();
    for (const [key, entry] of attempts) if (entry.resetAt <= now) attempts.delete(key);
    const entry = attempts.get(email) ?? { count: 0, resetAt: now + ATTEMPT_WINDOW_MS };
    if (entry.count >= MAX_ATTEMPTS) return true;
    attempts.set(email, { ...entry, count: entry.count + 1 });
    return false;
  }

  routes.get("/login", (c) => c.html(loginPage()));

  routes.post("/login", async (c) => {
    const parsed = credentials.safeParse(await c.req.parseBody().catch(() => ({})));
    if (parsed.success && tooManyAttempts(parsed.data.email)) {
      return c.html(loginPage("Demasiados intentos. Espera 15 minutos."), 429);
    }
    const [user] = parsed.success
      ? await db.select().from(users).where(eq(users.email, parsed.data.email))
      : [];
    dummyHash ??= Bun.password.hash(crypto.randomUUID());
    const valid = await Bun.password.verify(
      parsed.success ? parsed.data.password : "-",
      user?.passwordHash ?? (await dummyHash),
    );
    if (!user || !valid) return c.html(loginPage("Correo o contraseña incorrectos"), 401);
    attempts.delete(user.email);

    const value = `${user.id}.${Date.now() + TTL_SECONDS * 1000}`;
    await setSignedCookie(c, COOKIE, value, requireSecret(secret), {
      ...cookieOptions,
      maxAge: TTL_SECONDS,
    });
    return c.redirect("/");
  });

  routes.post("/logout", (c) => {
    deleteCookie(c, COOKIE, cookieOptions);
    return c.redirect("/login");
  });

  return routes;
}
