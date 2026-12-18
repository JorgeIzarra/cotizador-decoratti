import { afterAll, beforeAll, describe, expect, setSystemTime, spyOn, test } from "bun:test";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { type AuthEnv, generateTempPassword, passwordSchema, requireRole } from "../src/api/auth";
import { AI_PER_HOUR, CSP, createApp } from "../src/app";
import { createClient, dbReachable, sql as server } from "../src/db/client";
import { runMigrations } from "../src/db/migrate";
import { users } from "../src/db/schema";
import { seedAdmin } from "../src/db/seed";

const reachable = await dbReachable();
const TEST_DB = `decoratti_authtest_${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
const SECRET = "test-only-session-secret-0123456789";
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
      { ADMIN_EMAIL: "x@example.test", ADMIN_PASSWORD: "sin simbolo doce" },
    ]) {
      const error = await seedAdmin(client.db, env).catch((e: Error) => e);
      expect(error).toBeInstanceOf(Error);
      expect(String(error)).not.toMatch(/corta|sin simbolo/);
    }
    expect(await client.db.select().from(users)).toHaveLength(2);
  });

  test("login: correcto crea una cookie HttpOnly, SameSite=Lax y redirige", async () => {
    const res = await login("  ADMIN@example.test ", ADMIN.ADMIN_PASSWORD);
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/");
    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Max-Age=604800");
    expect(cookie).not.toContain("Secure");
  });

  test("login: en producción la cookie es Secure", async () => {
    const prod = createApp({ db: client.db, secret: SECRET, secure: true });
    const res = await login(STAFF.email, STAFF.password, prod);
    expect(res.headers.get("set-cookie")).toContain("Secure");
  });

  test("login: incorrecto → 401 genérico y sin cookie", async () => {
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

  test("AC-27: PDF sin sesión → redirección a /login", async () => {
    const res = await get(`/quotes/${crypto.randomUUID()}/pdf`);
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/login");
  });

  test("sesión: API y MCP sin sesión → 401 UNAUTHORIZED", async () => {
    for (const path of ["/api/quotes", "/mcp"]) {
      const res = await get(path);
      expect(res.status).toBe(401);
      expect(await res.json()).toMatchObject({ error: { code: "UNAUTHORIZED" } });
    }
  });

  test("sesión: petición htmx sin sesión → 401 con HX-Redirect", async () => {
    const res = await get("/quotes/new", undefined, { "HX-Request": "true" });
    expect(res.status).toBe(401);
    expect(res.headers.get("HX-Redirect")).toBe("/login");
  });

  test("AC-22: con sesión pasa el guardia y llega al layout (#17)", async () => {
    expect((await get("/", await staff())).status).toBe(200);
  });

  test("sesión: cookie alterada, sin firma, vencida o de otro secreto no autentica", async () => {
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

  test("sesión: la sesión de un usuario borrado deja de servir", async () => {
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

  test("AC-17: staff no accede a las rutas de catálogo → 403", async () => {
    const cookie = await staff();
    for (const path of ["/catalog", "/catalog/abc", "/catalog/import"]) {
      const res = await get(path, cookie);
      expect(res.status).toBe(403);
      expect(res.headers.get("content-type")).toContain("text/html");
      expect(await res.text()).toContain("No tienes permiso");
    }
    const post = await app.request("/catalog/abc/adjust", {
      method: "POST",
      headers: { Origin: ORIGIN, Cookie: cookie, "Content-Type": "application/json" },
      body: "{}",
    });
    expect(post.status).toBe(403);
  });

  test("AC-17: admin pasa el guardia de rol; anónimo va a /login", async () => {
    expect((await get("/catalog", await admin())).status).toBe(200);
    expect((await get("/catalog")).status).toBe(302);
  });

  test("CSRF: tras un proxy TLS acepta el origen público aunque la petición llegue en http", async () => {
    const proxied = createApp({
      db: client.db,
      secret: SECRET,
      secure: true,
      origin: "https://demo.example.test/", // la barra final no debe importar
    });
    const post = (origin: string) =>
      proxied.request("http://demo.example.test/login", {
        method: "POST",
        headers: { Origin: origin },
        body: new URLSearchParams({ email: STAFF.email, password: STAFF.password }),
      });
    expect((await post("https://demo.example.test")).status).toBe(302);
    expect((await post("https://evil.example")).status).toBe(403);
  });

  test("login: 5 fallos en 15 minutos → 429, por correo normalizado", async () => {
    const limited = createApp({ db: client.db, secret: SECRET, secure: false });
    const start = Date.now();
    try {
      setSystemTime(new Date(start));
      for (let i = 0; i < 5; i++) {
        expect((await login(STAFF.email, "contrasena-mala", limited)).status).toBe(401);
      }
      const blocked = await login(` ${STAFF.email.toUpperCase()} `, STAFF.password, limited);
      expect(blocked.status).toBe(429);
      expect(blocked.headers.get("set-cookie")).toBeNull();
      expect(await blocked.text()).toContain("Demasiados intentos");
      expect((await login(ADMIN.ADMIN_EMAIL, ADMIN.ADMIN_PASSWORD, limited)).status).toBe(302);

      setSystemTime(new Date(start + 15 * 60_000 + 1));
      expect((await login(STAFF.email, STAFF.password, limited)).status).toBe(302);
    } finally {
      setSystemTime();
    }
  });

  test("login: un acierto reinicia el contador y los intentos simultáneos cuentan", async () => {
    const limited = createApp({ db: client.db, secret: SECRET, secure: false });
    for (let i = 0; i < 4; i++) await login(STAFF.email, "contrasena-mala", limited);
    expect((await login(STAFF.email, STAFF.password, limited)).status).toBe(302);

    const burst = await Promise.all(
      Array.from({ length: 8 }, () => login(STAFF.email, "contrasena-mala", limited)),
    );
    expect(burst.map((r) => r.status).sort()).toEqual([401, 401, 401, 401, 401, 429, 429, 429]);
  });

  test("login: un cuerpo ilegible → 401, no 500", async () => {
    const res = await app.request("/login", {
      method: "POST",
      headers: { Origin: ORIGIN, "Content-Type": "multipart/form-data; boundary=x" },
      body: "esto no es multipart",
    });
    expect(res.status).toBe(401);
  });

  test("rol: 403 en JSON solo bajo /api y /mcp", async () => {
    const guarded = new Hono<AuthEnv>();
    guarded.use(async (c, next) => {
      c.set("user", { id: crypto.randomUUID(), name: "Staff DEMO", role: "staff" });
      await next();
    });
    guarded.use(requireRole("admin"));
    for (const path of ["/api/x", "/mcp"]) {
      const res = await guarded.request(path);
      expect(res.status).toBe(403);
      expect(await res.json()).toMatchObject({ error: { code: "FORBIDDEN" } });
    }
  });

  test("sesión: POST /api/extract (IA) sin sesión → 401, no llega al LLM", async () => {
    const res = await app.request("/api/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: "1 roller DEMO" }),
    });
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ error: { code: "UNAUTHORIZED" } });
  });

  test("sesión: con sesión, /api/extract está montada (cuerpo inválido → 400, sin LLM)", async () => {
    const res = await app.request("/api/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: await staff() },
      body: "{}",
    });
    expect(res.status).toBe(400);
  });

  test("sin SESSION_SECRET válido no se crea sesión; /health sigue público", async () => {
    const broken = createApp({ db: client.db, secret: "x".repeat(31), secure: false });
    const log = spyOn(console, "error").mockImplementation(() => {});
    const res = await login(STAFF.email, STAFF.password, broken);
    expect(String(log.mock.calls[0]?.[0])).toContain("SESSION_SECRET");
    log.mockRestore();
    expect(res.status).toBe(500);
    expect(res.headers.get("set-cookie")).toBeNull();
    expect((await broken.request("/health")).status).toBe(200);
  });
  const post = (path: string, cookie: string, fields: Record<string, string> = {}) =>
    app.request(path, {
      method: "POST",
      headers: { Origin: ORIGIN, Cookie: cookie },
      body: new URLSearchParams(fields),
    });
  const cookieOf = (res: Response) => res.headers.get("set-cookie")?.split(";")[0] ?? "";
  async function addUser(
    email: string,
    password: string,
    extra: Partial<typeof users.$inferInsert> = {},
  ) {
    await client.db.insert(users).values({
      name: "Persona DEMO",
      email,
      passwordHash: await Bun.password.hash(password),
      role: "staff",
      ...extra,
    });
  }

  test("contraseña: 12+ caracteres y un símbolo; las temporales cumplen y no se repiten", () => {
    for (const bad of ["corta-1", "sinsimbolodoce", "con espacios sin símbolo"])
      expect(passwordSchema.safeParse(bad).success).toBe(false);
    expect(passwordSchema.safeParse("persiana-azul-2026").success).toBe(true);
    const temps = Array.from({ length: 200 }, generateTempPassword);
    for (const t of temps) {
      expect(t).toMatch(/^[2-9a-z]{4}-[2-9a-z]{4}-[2-9a-z]{4}$/);
      expect(t).not.toMatch(/[01ilo]/);
      expect(passwordSchema.safeParse(t).success).toBe(true);
    }
    expect(new Set(temps).size).toBe(temps.length);
  });

  test("logout: una copia de la cookie deja de servir (revocación en el servidor)", async () => {
    const cookie = await staff();
    const copy = await staff(); // otro dispositivo
    expect((await post("/logout", cookie)).status).toBe(302);
    expect((await get("/", cookie)).status).toBe(302);
    expect((await get("/", copy)).status).toBe(302);
    expect((await get("/", await staff())).status).toBe(200);
  });

  test("sesión: una cookie sin versión deja de servir cuando la versión sube", async () => {
    const [row] = await client.db.select().from(users).where(eq(users.email, STAFF.email));
    const { serializeSigned } = await import("hono/utils/cookie");
    const old = (
      await serializeSigned("session", `${row?.id}.${Date.now() + 60_000}`, SECRET)
    ).split(";")[0];
    expect(row?.sessionVersion).toBeGreaterThan(0); // la subió el logout de las pruebas de arriba
    expect((await get("/", old)).status).toBe(302);
  });

  test("cuenta desactivada: no entra (401 genérico) y su sesión abierta muere", async () => {
    const email = "inactiva@example.test";
    await addUser(email, STAFF.password);
    const cookie = await sessionFor(email, STAFF.password);
    await client.db.update(users).set({ active: false }).where(eq(users.email, email));
    expect((await get("/", cookie)).status).toBe(302);
    const res = await login(email, STAFF.password);
    expect(res.status).toBe(401);
    expect(await res.text()).toContain("Correo o contraseña incorrectos");
  });

  test("contraseña temporal: solo deja ver /account hasta cambiarla", async () => {
    const email = "temporal@example.test";
    const temp = generateTempPassword();
    await addUser(email, temp, { mustChangePassword: true });
    const res = await login(email, temp);
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/account");
    const cookie = cookieOf(res);

    for (const path of ["/", "/quotes/new", "/catalog"])
      expect((await get(path, cookie)).headers.get("location")).toBe("/account");
    for (const path of ["/api/quotes", "/mcp"]) {
      const api = await get(path, cookie);
      expect(api.status).toBe(403);
      expect(await api.json()).toMatchObject({ error: { code: "PASSWORD_CHANGE_REQUIRED" } });
    }
    const htmx = await get("/quotes/new", cookie, { "HX-Request": "true" });
    expect(htmx.headers.get("HX-Redirect")).toBe("/account");

    const page = await get("/account", cookie);
    expect(page.status).toBe(200);
    const html = await page.text();
    expect(html).toContain("Elige tu contraseña");
    expect(html).not.toContain('class="side-nav"');
    expect(html).toContain('action="/logout"');

    const change = (fields: Record<string, string>) => post("/account/password", cookie, fields);
    const next = "persiana-azul-2026";
    for (const [fields, message] of [
      [{ current: temp, password: "corta", confirm: "corta" }, "al menos 12 caracteres"],
      [{ current: temp, password: next, confirm: `${next}x` }, "no coinciden"],
      [{ current: "otra-cosa-mala", password: next, confirm: next }, "actual no es correcta"],
    ] as const) {
      const bad = await change(fields);
      expect(bad.status).toBe(400);
      expect(await bad.text()).toContain(message);
    }

    const ok = await change({ current: temp, password: next, confirm: next });
    expect(ok.status).toBe(302);
    expect(ok.headers.get("location")).toBe("/");
    expect((await get("/", cookie)).status).toBe(302); // la cookie vieja quedó revocada
    expect((await get("/", cookieOf(ok))).status).toBe(200);
    const [row] = await client.db.select().from(users).where(eq(users.email, email));
    expect(row?.mustChangePassword).toBe(false);
    expect((await login(email, temp)).status).toBe(401);
    expect((await login(email, next)).headers.get("location")).toBe("/");
  });

  test("Mi cuenta: staff cambia su contraseña; solo admin ve el enlace a Usuarios", async () => {
    const email = "cuenta@example.test";
    const first = "cortina-roja-2026";
    await addUser(email, first);
    const cookie = await sessionFor(email, first);
    const page = await (await get("/account", cookie)).text();
    expect(page).toContain("<h1>Mi cuenta</h1>");
    expect(page).toContain(email);
    expect(page).not.toContain('href="/users"');
    expect(await (await get("/account", await admin())).text()).toContain('href="/users"');

    const same = await post("/account/password", cookie, {
      current: first,
      password: first,
      confirm: first,
    });
    expect(await same.text()).toContain("distinta de la actual");
    const next = "cortina-roja-2027";
    const ok = await post("/account/password", cookie, {
      current: first,
      password: next,
      confirm: next,
    });
    expect(ok.headers.get("location")).toBe("/account?listo=1");
    expect(await (await get("/account?listo=1", cookieOf(ok))).text()).toContain(
      "Contraseña cambiada",
    );
  });

  test("Mi cuenta: 5 contraseñas actuales erradas → 429", async () => {
    const email = "fuerza@example.test";
    await addUser(email, STAFF.password);
    const cookie = await sessionFor(email, STAFF.password);
    const next = "persiana-azul-2026";
    for (let i = 0; i < 5; i++)
      await post("/account/password", cookie, {
        current: "mala-mala-1",
        password: next,
        confirm: next,
      });
    const blocked = await post("/account/password", cookie, {
      current: STAFF.password,
      password: next,
      confirm: next,
    });
    expect(blocked.status).toBe(429);
  });
  test("login por IP: 20 intentos desde una IP (varias cuentas, en paralelo) la frenan; otra IP sigue", async () => {
    const limited = createApp({ db: client.db, secret: SECRET, secure: false });
    const from = (ip: string, email: string, password: string) =>
      limited.request("/login", {
        method: "POST",
        headers: { Origin: ORIGIN, "CF-Connecting-IP": ip },
        body: new URLSearchParams({ email, password }),
      });
    // Ráfaga en paralelo con correos distintos (el límite por cuenta no salta): pasan 20, el resto 429.
    const burst = await Promise.all(
      Array.from({ length: 25 }, (_, i) => from("203.0.113.7", `bot${i}@example.test`, "x")),
    );
    expect(burst.map((r) => r.status).sort()).toEqual([
      ...Array<number>(20).fill(401),
      ...Array<number>(5).fill(429),
    ]);
    const blocked = await from("203.0.113.7", STAFF.email, STAFF.password);
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("set-cookie")).toBeNull();
    expect((await from("198.51.100.2", STAFF.email, STAFF.password)).status).toBe(302);
    // X-Forwarded-For no cuenta: se puede falsificar detrás de Render.
    const spoof = await limited.request("/login", {
      method: "POST",
      headers: { Origin: ORIGIN, "X-Forwarded-For": "203.0.113.7" },
      body: new URLSearchParams({ email: STAFF.email, password: STAFF.password }),
    });
    expect(spoof.status).toBe(302);
  });

  test("cabeceras de seguridad: CSP en HTML, anti-clickjacking, nosniff y referrer same-origin", async () => {
    const page = await get("/login");
    expect(page.headers.get("content-security-policy")).toBe(CSP);
    expect(CSP).not.toMatch(/unsafe-(inline|eval)/);
    expect(page.headers.get("x-frame-options")).toBe("SAMEORIGIN");
    expect(page.headers.get("x-content-type-options")).toBe("nosniff");
    expect(page.headers.get("referrer-policy")).toBe("same-origin");
    expect(page.headers.get("strict-transport-security")).toBeNull();
    const health = await get("/health");
    expect(health.headers.get("x-content-type-options")).toBe("nosniff");
    expect(health.headers.get("content-security-policy")).toBeNull();
    const prod = createApp({ db: client.db, secret: SECRET, secure: true });
    expect((await prod.request("/login")).headers.get("strict-transport-security")).toContain(
      "max-age=31536000",
    );
  });

  test("tamaño: un cuerpo de más de 1 MB → 413, también sin sesión", async () => {
    const big = "x".repeat(1024 * 1024 + 1);
    const api = await app.request("/api/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: await staff() },
      body: big,
    });
    expect(api.status).toBe(413);
    expect(await api.json()).toMatchObject({ error: { code: "PAYLOAD_TOO_LARGE" } });
    const form = await app.request("/login", {
      method: "POST",
      headers: { Origin: ORIGIN, "Content-Type": "application/x-www-form-urlencoded" },
      body: big,
    });
    expect(form.status).toBe(413);
  });

  test("cuota de IA: 30 por hora y usuario, compartida entre la API y la vista", async () => {
    const quota = createApp({ db: client.db, secret: SECRET, secure: false });
    const cookie = await staff();
    const other = await admin();
    // Cuerpos inválidos: cuentan sin llegar al LLM.
    const api = (c: string) =>
      quota.request("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: c },
        body: "{}",
      });
    const view = (c: string) =>
      quota.request("/quotes/new/extract", {
        method: "POST",
        headers: { Origin: ORIGIN, Cookie: c },
        body: new URLSearchParams({ text: "" }),
      });
    for (let i = 0; i < AI_PER_HOUR; i++)
      expect((await (i % 2 ? api : view)(cookie)).status).toBeLessThan(429);
    const blocked = await api(cookie);
    expect(blocked.status).toBe(429);
    expect(await blocked.json()).toMatchObject({ error: { code: "RATE_LIMITED" } });
    const html = await (await view(cookie)).text();
    expect(html).toContain("límite de 30 interpretaciones");
    expect(html).toContain('class="review-form"'); // queda la carga manual
    expect((await api(other)).status).toBe(400); // otro usuario no se ve afectado
  });
});
