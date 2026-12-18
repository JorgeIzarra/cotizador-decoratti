// Sesión y roles (specs/api.md, "Sesión y roles").
import { eq, sql } from "drizzle-orm";
import { type Context, Hono } from "hono";
import { deleteCookie, getSignedCookie, setSignedCookie } from "hono/cookie";
import { createMiddleware } from "hono/factory";
import { z } from "zod";
import type { createClient } from "../db/client";
import { users } from "../db/schema";
import { accountPage } from "../web/auth/account";
import { forbiddenPage, loginPage } from "../web/auth/login";
import { createLimiter } from "./limiter";

const COOKIE = "session";
// La cookie lleva users.session_version: subirla (logout, cambio o reseteo de contraseña,
// desactivar) cierra todas las sesiones del usuario. shortcut: no se cierra un dispositivo
// suelto; pasar a tabla de sesiones si hace falta.
const TTL_SECONDS = 7 * 24 * 60 * 60;
const MAX_ATTEMPTS = 5;
/** Intentos de login desde una misma IP (cualquier cuenta) antes de frenarla. */
const MAX_IP_ATTEMPTS = 20;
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

export const PASSWORD_RULE = "Usa al menos 12 caracteres y un símbolo, por ejemplo - ! # ?";
/** Regla de contraseña para el seed, el cambio de contraseña y las temporales. */
export const passwordSchema = z
  .string()
  .min(12, PASSWORD_RULE)
  .max(200, "Usa como máximo 200 caracteres")
  .regex(/[^\p{L}\p{N}\s]/u, PASSWORD_RULE);

// Sin 0/o, 1/l/i: se dicta por teléfono o WhatsApp. 12 de 31 símbolos ≈ 59 bits.
const TEMP_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";
/** Contraseña temporal tipo `k7qp-m3ax-rt9w`; cumple `passwordSchema` por los guiones. */
export function generateTempPassword(): string {
  const n = TEMP_ALPHABET.length;
  const limit = 256 - (256 % n); // muestreo con rechazo: sin sesgo hacia los primeros símbolos
  let chars = "";
  while (chars.length < 12)
    for (const b of crypto.getRandomValues(new Uint8Array(16)))
      if (b < limit && chars.length < 12) chars += TEMP_ALPHABET[b % n];
  return chars.match(/.{4}/g)?.join("-") ?? chars;
}

export function requireSecret(secret: string | undefined): string {
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET falta o tiene menos de 32 caracteres");
  }
  return secret;
}

export const isApiPath = (c: Context) => /^\/(api|mcp)(\/|$)/.test(c.req.path);

/**
 * IP del cliente según Cloudflare (Render la pone delante de todos sus servicios). No se usa
 * X-Forwarded-For: Render agrega al valor que manda el cliente, así que se puede falsificar.
 * Sin la cabecera (local, pruebas) no hay límite por IP; el límite por cuenta sigue.
 */
export const clientIp = (c: Context) =>
  c.req.header("CF-Connecting-IP")?.trim().slice(0, 64) || undefined;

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

/** Con contraseña temporal solo se llega a /account; la API y el MCP quedan cerrados. */
function passwordChangeRequired(c: Context) {
  if (isApiPath(c)) {
    return c.json(
      { error: { code: "PASSWORD_CHANGE_REQUIRED", message: "Cambia tu contraseña temporal" } },
      403,
    );
  }
  if (c.req.header("HX-Request")) {
    c.header("HX-Redirect", "/account");
    return c.body(null, 403);
  }
  return c.redirect("/account");
}

/** Exige sesión en todo salvo las rutas públicas: una ruta nueva queda protegida por defecto. */
export const requireSession = ({ db, secret }: AuthDeps) =>
  createMiddleware<AuthEnv>(async (c, next) => {
    const { path } = c.req;
    // /assets/* son estáticos sin datos: la página de login y el layout los necesitan sin sesión.
    if (path === "/login" || path === "/health" || path.startsWith("/assets/")) return next();
    if (!c.req.header("Cookie")) return unauthorized(c);
    const value = await getSignedCookie(c, requireSecret(secret), COOKIE);
    // Sin versión (cookies de antes de session_version) cuenta como 0.
    const [id, expires, version = "0"] = value ? value.split(".") : [];
    if (!z.uuid().safeParse(id).success || !(Number(expires) > Date.now())) return unauthorized(c);
    const [user] = await db
      .select({
        id: users.id,
        name: users.name,
        role: users.role,
        active: users.active,
        mustChangePassword: users.mustChangePassword,
        sessionVersion: users.sessionVersion,
      })
      .from(users)
      .where(eq(users.id, id as string));
    if (!user?.active || String(user.sessionVersion) !== version) return unauthorized(c);
    if (user.mustChangePassword && !/^\/(account(\/password)?|logout)$/.test(path))
      return passwordChangeRequired(c);
    c.set("user", { id: user.id, name: user.name, role: user.role });
    return next();
  });

export const requireRole = (role: AuthUser["role"]) =>
  createMiddleware<AuthEnv>(async (c, next) => {
    if (c.get("user")?.role === role) return next();
    if (!isApiPath(c)) return c.html(forbiddenPage(), 403);
    return c.json({ error: { code: "FORBIDDEN", message: "No tienes permiso" } }, 403);
  });

export function createAuthRoutes({ db, secret, secure }: AuthDeps) {
  const routes = new Hono<AuthEnv>();
  const cookieOptions = { path: "/", httpOnly: true, sameSite: "Lax", secure } as const;
  // Se verifica contra este hash cuando el correo no existe, para no delatarlo por el tiempo.
  let dummyHash: Promise<string> | undefined;

  // Por cuenta: cuenta cada intento antes de verificar (un acierto lo reinicia).
  const attempts = createLimiter(MAX_ATTEMPTS, ATTEMPT_WINDOW_MS);
  // Por IP: cada intento, contado antes de verificar (un acierto no lo reinicia): frena a un bot
  // que prueba muchas cuentas, también con peticiones en paralelo.
  const ipAttempts = createLimiter(MAX_IP_ATTEMPTS, ATTEMPT_WINDOW_MS);
  const tooMany = (c: Context) => c.html(loginPage("Demasiados intentos. Espera 15 minutos."), 429);

  async function issueSession(c: Context, user: { id: string; sessionVersion: number }) {
    const value = `${user.id}.${Date.now() + TTL_SECONDS * 1000}.${user.sessionVersion}`;
    await setSignedCookie(c, COOKIE, value, requireSecret(secret), {
      ...cookieOptions,
      maxAge: TTL_SECONDS,
    });
  }

  routes.get("/login", (c) => c.html(loginPage()));

  routes.post("/login", async (c) => {
    const ip = clientIp(c);
    if (ip && ipAttempts.take(ip)) return tooMany(c);
    const parsed = credentials.safeParse(await c.req.parseBody().catch(() => ({})));
    if (parsed.success && attempts.take(parsed.data.email)) return tooMany(c);
    const [user] = parsed.success
      ? await db.select().from(users).where(eq(users.email, parsed.data.email))
      : [];
    dummyHash ??= Bun.password.hash(crypto.randomUUID());
    const valid = await Bun.password.verify(
      parsed.success ? parsed.data.password : "-",
      user?.passwordHash ?? (await dummyHash),
    );
    // Desactivado: el mismo mensaje genérico, después de verificar (no delata la cuenta).
    if (!user || !valid || !user.active)
      return c.html(loginPage("Correo o contraseña incorrectos"), 401);
    attempts.reset(user.email);
    await issueSession(c, user);
    return c.redirect(user.mustChangePassword ? "/account" : "/");
  });

  // Cierra la sesión en todos los dispositivos (sube session_version).
  routes.post("/logout", async (c) => {
    await db
      .update(users)
      .set({ sessionVersion: sql`${users.sessionVersion} + 1` })
      .where(eq(users.id, c.get("user").id));
    deleteCookie(c, COOKIE, cookieOptions);
    return c.redirect("/login");
  });

  async function currentAccount(id: string) {
    const [row] = await db.select().from(users).where(eq(users.id, id));
    return row;
  }

  routes.get("/account", async (c) => {
    const row = await currentAccount(c.get("user").id);
    if (!row) return unauthorized(c);
    return c.html(accountPage({ user: row, done: c.req.query("listo") === "1" }));
  });

  const passwordChange = z.object({
    current: z.string().min(1, "Escribe tu contraseña actual").max(200),
    password: passwordSchema,
    confirm: z.string().max(200),
  });

  routes.post("/account/password", async (c) => {
    const row = await currentAccount(c.get("user").id);
    if (!row) return unauthorized(c);
    const fail = (error: string, status: 400 | 429 = 400) =>
      c.html(accountPage({ user: row, error }), status);
    const parsed = passwordChange.safeParse(await c.req.parseBody().catch(() => ({})));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? PASSWORD_RULE);
    const { current, password, confirm } = parsed.data;
    if (password !== confirm) return fail("La contraseña nueva y su confirmación no coinciden");
    if (password === current) return fail("La contraseña nueva debe ser distinta de la actual");
    // Mismo límite que el login: una sesión robada no prueba contraseñas sin freno.
    if (attempts.take(`account:${row.id}`))
      return fail("Demasiados intentos. Espera 15 minutos.", 429);
    if (!(await Bun.password.verify(current, row.passwordHash)))
      return fail("La contraseña actual no es correcta");
    attempts.reset(`account:${row.id}`);
    const [updated] = await db
      .update(users)
      .set({
        passwordHash: await Bun.password.hash(password),
        mustChangePassword: false,
        sessionVersion: sql`${users.sessionVersion} + 1`,
      })
      .where(eq(users.id, row.id))
      .returning({ id: users.id, sessionVersion: users.sessionVersion });
    if (!updated) return unauthorized(c);
    // Este dispositivo sigue dentro; los demás quedan fuera.
    await issueSession(c, updated);
    return c.redirect(row.mustChangePassword ? "/" : "/account?listo=1");
  });

  return routes;
}
