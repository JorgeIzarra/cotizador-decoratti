import { afterAll, beforeAll, describe, expect, spyOn, test } from "bun:test";
import { eq } from "drizzle-orm";
import { createApp } from "../src/app";
import { createClient, dbReachable, sql as server } from "../src/db/client";
import { runMigrations } from "../src/db/migrate";
import { users } from "../src/db/schema";
import { seedAdmin } from "../src/db/seed";

const reachable = await dbReachable();
const TEST_DB = `decoratti_authtest_${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
const SECRET = "test-only-session-secret";
const ORIGIN = "http://localhost";
const ADMIN = { ADMIN_EMAIL: "Admin@Example.test", ADMIN_PASSWORD: "demo-admin-password" };
const STAFF = { email: "staff@example.test", password: "demo-staff-password" };

describe.skipIf(!reachable)("autenticación y roles (BD real)", () => {
  let created = false;
  let client: ReturnType<typeof createClient>;
  let app: ReturnType<typeof createApp>;

  beforeAll(async () => {
    await server.unsafe(`CREATE DATABASE ${TEST_DB}`);
    created = true;
    const url = new URL(process.env.DATABASE_URL ?? "");
    url.pathname = `/${TEST_DB}`;
    client = createClient(url.toString());
    await runMigrations(client.db);
    await seedAdmin(client.db, ADMIN);
    await client.db.insert(users).values({
      name: "Staff DEMO",
      email: STAFF.email,
      passwordHash: await Bun.password.hash(STAFF.password),
      role: "staff",
    });
    app = createApp({ db: client.db, secret: SECRET, secure: false });
  });

  afterAll(async () => {
    await client?.sql.close();
    if (created) await server.unsafe(`DROP DATABASE ${TEST_DB} WITH (FORCE)`);
  });

  const login = (email: string, password: string, target = app) =>
    target.request("/login", {
      method: "POST",
      headers: { Origin: ORIGIN },
      body: new URLSearchParams({ email, password }),
    });

  /** Devuelve el par `session=...` listo para el encabezado Cookie. */
  async function sessionFor(email: string, password: string): Promise<string> {
    const res = await login(email, password);
    expect(res.status).toBe(302);
    return res.headers.get("set-cookie")?.split(";")[0] ?? "";
  }
  const admin = () => sessionFor(ADMIN.ADMIN_EMAIL, ADMIN.ADMIN_PASSWORD);
  const staff = () => sessionFor(STAFF.email, STAFF.password);
  const get = (path: string, cookie?: string, headers: Record<string, string> = {}) =>
    app.request(path, { headers: cookie ? { ...headers, Cookie: cookie } : headers });

  test("seed: crea el admin una sola vez, con hash y sin pisar la contraseña", async () => {
    await seedAdmin(client.db, { ...ADMIN, ADMIN_PASSWORD: "otra-contrasena-demo" });
    const rows = await client.db.select().from(users).where(eq(users.role, "admin"));
    expect(rows).toHaveLength(1);
    expect(rows[0]?.email).toBe("admin@example.test");
    expect(rows[0]?.passwordHash).toStartWith("$argon2id$");
    expect(await Bun.password.verify(ADMIN.ADMIN_PASSWORD, rows[0]?.passwordHash ?? "")).toBe(true);
  });

  test("seed: sin variables no crea nada; incompletas o contraseña corta fallan", async () => {
    expect(await seedAdmin(client.db, {})).toBe(false);
    for (const env of [
      { ADMIN_EMAIL: "x@example.test" },
      { ADMIN_EMAIL: "x@example.test", ADMIN_PASSWORD: "corta" },
    ]) {
      const error = await seedAdmin(client.db, env).catch((e: Error) => e);
      expect(error).toBeInstanceOf(Error);
      expect(String(error)).not.toContain("corta");
    }
    expect(await client.db.select().from(users)).toHaveLength(2);
  });

  test("AC-22: login correcto crea una cookie HttpOnly, SameSite=Lax y redirige", async () => {
    const res = await login("  ADMIN@example.test ", ADMIN.ADMIN_PASSWORD);
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/");
    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Max-Age=604800");
    expect(cookie).not.toContain("Secure");
  });

  test("AC-22: en producción la cookie es Secure", async () => {
    const prod = createApp({ db: client.db, secret: SECRET, secure: true });
    const res = await login(STAFF.email, STAFF.password, prod);
    expect(res.headers.get("set-cookie")).toContain("Secure");
  });

  test("AC-22: login incorrecto → 401 genérico y sin cookie", async () => {
    const bad = await login(STAFF.email, "contrasena-mala");
    const unknown = await login("nadie@example.test", STAFF.password);
    const empty = await login("", "");
    for (const res of [bad, unknown, empty]) {
      expect(res.status).toBe(401);
      expect(res.headers.get("set-cookie")).toBeNull();
      expect(await res.text()).toContain("Correo o contraseña incorrectos");
    }
  });

  test("login: formulario accesible en GET /login", async () => {
    const res = await get("/login");
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('name="email"');
    expect(html).toContain('type="password"');
  });

  test("CSRF: un POST desde otro origen se rechaza", async () => {
    const res = await app.request("/login", {
      method: "POST",
      headers: { Origin: "https://evil.example" },
      body: new URLSearchParams({ email: STAFF.email, password: STAFF.password }),
    });
    expect(res.status).toBe(403);
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  test("AC-22: historial sin sesión → redirección a /login", async () => {
    const res = await get("/");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/login");
  });

  test("AC-22: API y MCP sin sesión → 401 UNAUTHORIZED", async () => {
    for (const path of ["/api/quotes", "/mcp"]) {
      const res = await get(path);
      expect(res.status).toBe(401);
      expect(await res.json()).toMatchObject({ error: { code: "UNAUTHORIZED" } });
    }
  });

  test("AC-22: petición htmx sin sesión → 401 con HX-Redirect", async () => {
    const res = await get("/quotes/new", undefined, { "HX-Request": "true" });
    expect(res.status).toBe(401);
    expect(res.headers.get("HX-Redirect")).toBe("/login");
  });

  test("AC-22: con sesión pasa el guardia (la ruta aún no existe → 404)", async () => {
    expect((await get("/", await staff())).status).toBe(404);
  });

  test("AC-22: cookie alterada, sin firma, vencida o de otro secreto no autentica", async () => {
    const cookie = await staff();
    const [row] = await client.db.select().from(users).where(eq(users.email, STAFF.email));
    const { serializeSigned } = await import("hono/utils/cookie");
    const forge = async (value: string, secret = SECRET) =>
      (await serializeSigned("session", value, secret)).split(";")[0] ?? "";
    const future = Date.now() + 60_000;
    for (const bad of [
      `${cookie}x`,
      `session=${row?.id}.${future}`,
      await forge(`${row?.id}.${Date.now() - 1}`),
      await forge(`${row?.id}.${future}`, "another-secret-0000"),
      await forge("no-es-un-uuid"),
    ]) {
      expect((await get("/", bad)).status).toBe(302);
    }
  });

  test("AC-22: la sesión de un usuario borrado deja de servir", async () => {
    const email = "temp@example.test";
    await client.db.insert(users).values({
      name: "Temporal DEMO",
      email,
      passwordHash: await Bun.password.hash(STAFF.password),
      role: "staff",
    });
    const cookie = await sessionFor(email, STAFF.password);
    await client.db.delete(users).where(eq(users.email, email));
    expect((await get("/", cookie)).status).toBe(302);
  });

  test("logout: POST borra la cookie y redirige a /login", async () => {
    const res = await app.request("/logout", {
      method: "POST",
      headers: { Origin: ORIGIN, Cookie: await staff() },
      body: new URLSearchParams(),
    });
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/login");
    expect(res.headers.get("set-cookie")).toMatch(/^session=;.*Max-Age=0/);
  });

  test("AC-17: staff no accede a las rutas de catálogo → 403 FORBIDDEN", async () => {
    const cookie = await staff();
    for (const path of ["/catalog", "/catalog/abc", "/catalog/import"]) {
      const res = await get(path, cookie);
      expect(res.status).toBe(403);
      expect(await res.json()).toMatchObject({ error: { code: "FORBIDDEN" } });
    }
    const post = await app.request("/catalog/abc/adjust", {
      method: "POST",
      headers: { Origin: ORIGIN, Cookie: cookie, "Content-Type": "application/json" },
      body: "{}",
    });
    expect(post.status).toBe(403);
  });

  test("AC-17: admin pasa el guardia de rol; anónimo va a /login", async () => {
    expect((await get("/catalog", await admin())).status).toBe(404); // ruta aún no construida
    expect((await get("/catalog")).status).toBe(302);
  });

  test("sin SESSION_SECRET válido no se crea sesión; /health sigue público", async () => {
    const broken = createApp({ db: client.db, secret: "corto", secure: false });
    const log = spyOn(console, "error").mockImplementation(() => {});
    const res = await login(STAFF.email, STAFF.password, broken);
    expect(String(log.mock.calls[0]?.[0])).toContain("SESSION_SECRET");
    log.mockRestore();
    expect(res.status).toBe(500);
    expect(res.headers.get("set-cookie")).toBeNull();
    expect((await broken.request("/health")).status).toBe(200);
  });
});
