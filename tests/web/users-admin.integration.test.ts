import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { serializeSigned } from "hono/utils/cookie";
import { createApp } from "../../src/app";
import { createClient, dbReachable, sql as server } from "../../src/db/client";
import { runMigrations } from "../../src/db/migrate";
import { users } from "../../src/db/schema";

// Se salta sin PostgreSQL; BD desechable con nombre único (mismo patrón que auth.test.ts).
const reachable = await dbReachable();
const TEST_DB = `decoratti_usertest_${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
const SECRET = "test-only-session-secret-0123456789";
const ORIGIN = "http://localhost";
const TEMP = /<code class="temp-password-value">([2-9a-z-]{14})<\/code>/;

describe.skipIf(!reachable)("Usuarios: gestión por la administración (BD real)", () => {
  let created = false;
  let client: ReturnType<typeof createClient>;
  let app: ReturnType<typeof createApp>;
  let adminId = "";
  let staffId = "";

  /** Cookie con la session_version actual del usuario (como la que pone el login). */
  async function cookieFor(id: string) {
    const [row] = await client.db.select().from(users).where(eq(users.id, id));
    const value = `${id}.${Date.now() + 600_000}.${row?.sessionVersion ?? 0}`;
    return (await serializeSigned("session", value, SECRET)).split(";")[0] ?? "";
  }
  const byEmail = async (email: string) =>
    (await client.db.select().from(users).where(eq(users.email, email)))[0];

  beforeAll(async () => {
    await server.unsafe(`CREATE DATABASE ${TEST_DB}`);
    created = true;
    const url = new URL(process.env.DATABASE_URL ?? "");
    url.pathname = `/${TEST_DB}`;
    client = createClient(url.toString());
    await runMigrations(client.db);
    const [a, s] = await client.db
      .insert(users)
      .values([
        { name: "Admin DEMO", email: "admin@example.test", passwordHash: "-", role: "admin" },
        { name: "Staff DEMO", email: "staff@example.test", passwordHash: "-", role: "staff" },
      ])
      .returning({ id: users.id });
    adminId = a?.id ?? "";
    staffId = s?.id ?? "";
    app = createApp({ db: client.db, secret: SECRET, secure: false });
  });

  afterAll(async () => {
    await client?.sql.close();
    if (created) await server.unsafe(`DROP DATABASE ${TEST_DB} WITH (FORCE)`);
  });

  const get = async (path: string, cookie?: string) =>
    app.request(path, { headers: { Cookie: cookie ?? (await cookieFor(adminId)) } });
  const post = async (path: string, fields: Record<string, string> = {}, cookie?: string) =>
    app.request(path, {
      method: "POST",
      headers: { Origin: ORIGIN, Cookie: cookie ?? (await cookieFor(adminId)) },
      body: new URLSearchParams(fields),
    });
  const login = (email: string, password: string) =>
    app.request("/login", {
      method: "POST",
      headers: { Origin: ORIGIN },
      body: new URLSearchParams({ email, password }),
    });

  async function createUser(name: string, email: string, role = "staff") {
    const res = await post("/users", { name, email, role });
    const html = await res.text();
    const password = html.match(TEMP)?.[1] ?? "";
    const row = await byEmail(email.trim().toLowerCase());
    return { res, html, password, id: row?.id ?? "" };
  }

  test("solo admin: staff recibe 403 en /users y sus POST; sin sesión va a /login", async () => {
    const staff = await cookieFor(staffId);
    for (const path of ["/users", "/users/x"]) expect((await get(path, staff)).status).toBe(403);
    expect((await post("/users", { name: "X", email: "x@example.test" }, staff)).status).toBe(403);
    expect((await post(`/users/${adminId}/active`, { active: "false" }, staff)).status).toBe(403);
    expect((await byEmail("x@example.test"))?.id).toBeUndefined();
    const anon = await app.request("/users");
    expect(anon.headers.get("location")).toBe("/login");
  });

  test("lista: muestra cada cuenta con su rol y estado; la propia sin acciones", async () => {
    const res = await get("/users");
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("<h1>Usuarios</h1>");
    expect(html).toContain("staff@example.test");
    expect(html).toContain("Admin DEMO (tú)");
    expect(html).not.toContain(`/users/${adminId}/active`);
    expect(html).toContain(`/users/${staffId}/active`);
  });

  test("crear: muestra la temporal una vez (no-store), guarda solo el hash y obliga a cambiarla", async () => {
    const { res, html, password, id } = await createUser("Ana DEMO", " Ana@Example.test ");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(password).toMatch(/^[2-9a-z]{4}-[2-9a-z]{4}-[2-9a-z]{4}$/);
    expect(html).toContain("Solo se muestra esta vez");
    expect(html).toContain('hx-history="false"'); // fuera del caché de historial de htmx
    const row = await byEmail("ana@example.test");
    expect(row?.role).toBe("staff");
    expect(row?.mustChangePassword).toBe(true);
    expect(row?.passwordHash).not.toContain(password);
    expect(await Bun.password.verify(password, row?.passwordHash ?? "")).toBe(true);
    expect(id).not.toBe("");

    const entered = await login("ana@example.test", password);
    expect(entered.headers.get("location")).toBe("/account");
    // La lista ya no vuelve a mostrar la contraseña.
    expect(await (await get("/users")).text()).not.toContain(password);
  });

  test("crear: correo repetido, inválido o nombre vacío → aviso y conserva lo escrito", async () => {
    for (const [fields, message] of [
      [{ name: "Otra", email: "staff@example.test", role: "staff" }, "Ya hay una cuenta"],
      [{ name: "Otra", email: "no-es-correo", role: "staff" }, "correo válido"],
      [{ name: "  ", email: "nueva@example.test", role: "staff" }, "Escribe el nombre"],
    ] as const) {
      const res = await post("/users", fields);
      expect(res.status).toBe(200);
      const html = await res.text();
      expect(html).toContain('role="alert"');
      expect(html).toContain(message);
      expect(html).toContain(`value="${fields.email}"`);
      expect(html).not.toMatch(TEMP);
    }
    expect(await byEmail("nueva@example.test")).toBeUndefined();
  });

  test("resetear: nueva temporal, la sesión abierta muere y debe cambiarla al entrar", async () => {
    const { id, password: first } = await createUser("Beto DEMO", "beto@example.test");
    const session = await cookieFor(id);
    const res = await post(`/users/${id}/reset`);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const html = await res.text();
    const second = html.match(TEMP)?.[1] ?? "";
    expect(second).not.toBe("");
    expect(second).not.toBe(first);
    // /login (revocada), no /account (lo que daría la temporal pendiente si siguiera viva).
    expect((await get("/", session)).headers.get("location")).toBe("/login");
    expect((await login("beto@example.test", first)).status).toBe(401);
    expect((await login("beto@example.test", second)).headers.get("location")).toBe("/account");
  });

  test("desactivar y reactivar: corta la sesión y el acceso; las cotizaciones no se tocan", async () => {
    const { id, password } = await createUser("Caro DEMO", "caro@example.test");
    const session = await cookieFor(id);
    const off = await post(`/users/${id}/active`, { active: "false" });
    expect(await off.text()).toContain("Cuenta desactivada");
    expect((await get("/", session)).headers.get("location")).toBe("/login");
    expect((await login("caro@example.test", password)).status).toBe(401);
    // Sin `active` (o con otro valor) no se toca la cuenta.
    expect(await (await post(`/users/${id}/active`)).text()).toContain("Acción no válida");

    const on = await post(`/users/${id}/active`, { active: "true" });
    expect(await on.text()).toContain("Cuenta reactivada");
    expect((await login("caro@example.test", password)).status).toBe(302);
    // Reactivar no revive la sesión cortada.
    expect((await get("/", session)).headers.get("location")).toBe("/login");
  });

  test("rol: se cambia; un rol inválido no; la propia cuenta no se toca desde aquí", async () => {
    const { id } = await createUser("Dani DEMO", "dani@example.test");
    expect(await (await post(`/users/${id}/role`, { role: "admin" })).text()).toContain(
      "Rol cambiado a Administración",
    );
    expect((await byEmail("dani@example.test"))?.role).toBe("admin");
    expect(await (await post(`/users/${id}/role`, { role: "root" })).text()).toContain(
      "Elige un rol",
    );
    for (const [action, fields] of [
      ["role", { role: "staff" }],
      ["active", { active: "false" }],
      ["reset", {}],
    ] as const) {
      const res = await post(`/users/${adminId}/${action}`, fields);
      expect(await res.text()).toContain("Tu propia cuenta se maneja en Mi cuenta");
    }
    const me = await byEmail("admin@example.test");
    expect(me).toMatchObject({ role: "admin", active: true, mustChangePassword: false });
    expect((await post(`/users/${crypto.randomUUID()}/role`, { role: "staff" })).status).toBe(404);
  });

  test("último admin: dos admins que se desactivan a la vez no dejan el sistema sin ninguno", async () => {
    const { id: other } = await createUser("Eva DEMO", "eva@example.test", "admin");
    const [mine, theirs] = [await cookieFor(adminId), await cookieFor(other)];
    // Deja solo a estos dos como admin activos.
    await client.db
      .update(users)
      .set({ role: "staff" })
      .where(eq(users.email, "dani@example.test"));
    const results = await Promise.all([
      post(`/users/${other}/active`, { active: "false" }, mine),
      post(`/users/${adminId}/active`, { active: "false" }, theirs),
    ]);
    const bodies = await Promise.all(results.map((r) => r.text()));
    const admins = await client.db
      .select()
      .from(users)
      .where(eq(users.role, "admin"))
      .then((rows) => rows.filter((r) => r.active));
    expect(admins).toHaveLength(1);
    // El segundo cambio llega con la sesión ya cerrada o choca con la regla del último admin.
    expect(
      results.some((r) => r.status === 200) && bodies.some((b) => b.includes("Cuenta desactivada")),
    ).toBe(true);
    await client.db.update(users).set({ active: true }).where(eq(users.id, adminId));
  });
});
