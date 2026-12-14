import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { serializeSigned } from "hono/utils/cookie";
import { createApp } from "../../src/app";
import { catalogId } from "../../src/db/catalog";
import { sql as admin, createClient, dbReachable } from "../../src/db/client";
import { runMigrations } from "../../src/db/migrate";
import { changeStatus, createQuote, getQuote } from "../../src/db/quotes";
import { users } from "../../src/db/schema";
import { seedDemo } from "../../src/db/seed";
import { todayInPanama } from "../../src/domain/quotes";
import { dateEs } from "../../src/pdf/document";

// Se salta sin PostgreSQL; BD desechable con nombre único (mismo patrón que catalog-admin).
const reachable = await dbReachable();
const TEST_DB = `decoratti_qvtest_${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
const SECRET = "test-only-session-secret-0123456789";
const ORIGIN = "http://localhost";

const ROLLER = catalogId("roller-demo");
// 127 × 152 cm → celda 72.00 [DEMO]; estándar 40 % → 43.20 + instalación 15.00 = 58.20 por pieza.
const rollerLine = { productId: ROLLER, quantity: 2, widthCm: 127, heightCm: 152, room: "Sala" };
// Rollers [DEMO]: estándar 40 %, máximo 50 % → adicional máximo ⌊1000 × 10000 / 6000⌋ = 1666 bp.

describe.skipIf(!reachable)("vistas de cotización (BD real)", () => {
  let created = false;
  let client: ReturnType<typeof createClient>;
  let app: ReturnType<typeof createApp>;
  let cookie = "";
  let userId = "";
  const today = todayInPanama();

  beforeAll(async () => {
    await admin.unsafe(`CREATE DATABASE ${TEST_DB}`);
    created = true;
    const url = new URL(process.env.DATABASE_URL ?? "");
    url.pathname = `/${TEST_DB}`;
    client = createClient(url.toString());
    await runMigrations(client.db);
    await seedDemo(client.db, {});
    const [u] = await client.db
      .insert(users)
      .values({ name: "Staff DEMO", email: "staff@example.test", passwordHash: "-", role: "staff" })
      .returning({ id: users.id });
    userId = u?.id ?? "";
    cookie =
      (await serializeSigned("session", `${userId}.${Date.now() + 600_000}`, SECRET)).split(
        ";",
      )[0] ?? "";
    app = createApp({ db: client.db, secret: SECRET, secure: false });
  }, 30_000);

  afterAll(async () => {
    await client?.sql.close();
    if (created) await admin.unsafe(`DROP DATABASE ${TEST_DB} WITH (FORCE)`);
  });

  beforeEach(async () => {
    await client.sql`DELETE FROM quotes`;
    await client.sql`DELETE FROM customers`;
  });

  const get = (path: string, withCookie = true) =>
    app.request(path, { headers: withCookie ? { Cookie: cookie } : {} });
  const post = (path: string, fields: [string, string][]) =>
    app.request(path, {
      method: "POST",
      headers: { Cookie: cookie, Origin: ORIGIN, "HX-Request": "true" },
      body: new URLSearchParams(fields),
    });
  const draft = (name = "Cliente DEMO") =>
    createQuote(client.db, userId, { customer: { name }, lines: [rollerLine] }, today);

  test("AC-22: el historial lista todas las cotizaciones, la más reciente primero", async () => {
    const a = await draft("Ana DEMO");
    const b = await draft("Beto DEMO");
    await changeStatus(client.db, b.id, "sent", today);
    const res = await get("/");
    expect(res.status).toBe(200);
    const html = await res.text();
    // AC-33 de /: layout, sección activa y un solo h1 (la versión sin BD está en layout.test.ts).
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).toContain("<title>Cotizaciones · Cotizador DECORATTI</title>");
    expect(html).toContain("<h1>Cotizaciones</h1>");
    expect(html.split("<h1").length - 1).toBe(1);
    expect(html).toMatch(/<a[^>]*href="\/"[^>]*aria-current="page"/);
    expect(html).toContain(`href="/quotes/${a.id}"`);
    expect(html).toContain(`href="/quotes/${b.id}"`);
    expect(html.indexOf("Beto DEMO")).toBeLessThan(html.indexOf("Ana DEMO"));
    expect(html).toContain("Borrador");
    expect(html).toContain("Enviada");
    expect(html).toContain("$124.55"); // 116.40 + ITBMS 8.15 [DEMO]
  });

  test("AC-22: el historial filtra por estado", async () => {
    await draft("Ana DEMO");
    const b = await draft("Beto DEMO");
    await changeStatus(client.db, b.id, "sent", today);
    const html = await (await get("/?status=sent")).text();
    expect(html).toContain("Beto DEMO");
    expect(html).not.toContain("Ana DEMO");
    expect(html).toMatch(/<a[^>]*href="\/\?status=sent"[^>]*aria-current="true"/);
    const none = await (await get("/?status=accepted")).text();
    expect(none).toContain("No hay cotizaciones aceptadas");
    // Un estado desconocido muestra todas.
    expect(await (await get("/?status=otro")).text()).toContain("Ana DEMO");
  });

  test("AC-22: el historial requiere sesión; sin cotizaciones enseña a crear la primera", async () => {
    const res = await get("/", false);
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/login");
    expect(await (await get("/")).text()).toContain("Todavía no hay cotizaciones");
  });

  test("el detalle muestra líneas, totales, el descuento máximo por línea y las acciones", async () => {
    const q = await draft();
    const res = await get(`/quotes/${q.id}`);
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain(`<h1>Cotización N.º ${q.number}</h1>`);
    expect(html).toContain("Cliente DEMO");
    expect(html).toContain("Sala");
    expect(html).toContain("$116.40");
    expect(html).toContain("Máximo 16.66 %");
    expect(html).toContain(`hx-post="/quotes/${q.id}"`);
    expect(html).toContain('name="status" value="sent"');
    expect(html).not.toContain('value="expired"');
    expect(html).not.toContain('value="accepted"');
    expect(html).toContain(`href="/quotes/${q.id}/pdf"`);
    expect((await get(`/quotes/${crypto.randomUUID()}`)).status).toBe(404);
  });

  test("recalcular aplica el descuento adicional dentro del tope y guarda el borrador", async () => {
    const q = await draft();
    const res = await post(`/quotes/${q.id}`, [
      ["customerName", "Cliente Editado DEMO"],
      ["customerPhone", ""],
      ["customerAddress", "PH Demo"],
      ["validUntil", q.validUntil],
      ["extraVisits", "0"],
      ["discount", "10"],
    ]);
    expect(res.status).toBe(200);
    const html = await res.text();
    // El descuento no toca la instalación (BR-07): 116.40 − 10 % de 86.40 = 107.76 [DEMO]
    expect(html).toContain("$107.76");
    const saved = await getQuote(client.db, q.id, today);
    expect(saved.lines[0]?.extraDiscountBp).toBe(1000);
    expect(saved.lines[0]?.lineTotalCents).toBe(10776);
    expect(saved.customer.name).toBe("Cliente Editado DEMO");
    expect(saved.customer.address).toBe("PH Demo");
  });

  test("recalcular con un descuento sobre el tope avisa el máximo y no guarda", async () => {
    const q = await draft();
    const html = await (
      await post(`/quotes/${q.id}`, [
        ["customerName", "Cliente DEMO"],
        ["validUntil", q.validUntil],
        ["extraVisits", "0"],
        ["discount", "20"],
      ])
    ).text();
    expect(html).toContain('role="alert"');
    expect(html).toContain("16.66 %");
    expect((await getQuote(client.db, q.id, today)).lines[0]?.extraDiscountBp).toBe(0);
    const bad = await (
      await post(`/quotes/${q.id}`, [
        ["customerName", "Cliente DEMO"],
        ["validUntil", q.validUntil],
        ["extraVisits", "0"],
        ["discount", "abc"],
      ])
    ).text();
    expect(bad).toContain('role="alert"');
  });

  test("UX P1-3: el descuento sobre el tope se marca en su campo y conserva lo escrito", async () => {
    const q = await draft();
    const html = await (
      await post(`/quotes/${q.id}`, [
        ["customerName", "Cliente DEMO"],
        ["validUntil", q.validUntil],
        ["extraVisits", "0"],
        ["discount", "20"],
      ])
    ).text();
    expect(html).toMatch(/<input[^>]*name="discount"[^>]*value="20"[^>]*aria-invalid="true"/);
    expect(html).toContain("Máximo 16.66 %: escribiste 20 %");
    const bad = await (
      await post(`/quotes/${q.id}`, [
        ["customerName", "Cliente DEMO"],
        ["discount", "abc"],
      ])
    ).text();
    expect(bad).toMatch(/<input[^>]*name="discount"[^>]*value="abc"[^>]*aria-invalid="true"/);
  });

  test("UX P1-3: si el guardado falla, se conservan todos los datos del cliente escritos", async () => {
    const q = await draft();
    const html = await (
      await post(`/quotes/${q.id}`, [
        ["customerName", "Nombre Nuevo DEMO"],
        ["customerPhone", "6000-0000"],
        ["customerAddress", "Calle DEMO"],
        ["validUntil", today],
        ["extraVisits", "2"],
        ["discount", "20"],
      ])
    ).text();
    expect(html).toContain('role="alert"');
    expect(html).toMatch(/name="customerName"[^>]*value="Nombre Nuevo DEMO"/);
    expect(html).toMatch(/name="customerPhone"[^>]*value="6000-0000"/);
    expect(html).toMatch(/name="customerAddress"[^>]*value="Calle DEMO"/);
    expect(html).toMatch(new RegExp(`name="validUntil"[^>]*value="${today}"`));
    expect(html).toMatch(/name="extraVisits"[^>]*value="2"/);
    const saved = await getQuote(client.db, q.id, today);
    expect(saved.customer.phone).toBeNull(); // no se guardó nada
  });

  test("UX P1-3: un error de catálogo en la línea va solo en el aviso, no en el campo de descuento", async () => {
    const q = await draft();
    await client.sql`UPDATE products SET active = false WHERE id = ${ROLLER}`;
    try {
      const html = await (
        await post(`/quotes/${q.id}`, [
          ["customerName", "Cliente DEMO"],
          ["discount", "5"],
        ])
      ).text();
      expect(html).toContain('role="alert"');
      expect(html).toContain("Línea 1");
      expect(html).not.toContain('aria-invalid="true"');
      expect(html).toMatch(/<input[^>]*name="discount"[^>]*value="5"/); // lo escrito se conserva
    } finally {
      await client.sql`UPDATE products SET active = true WHERE id = ${ROLLER}`;
    }
  });

  test("UX P1-4/P1-7/P2-6: total una vez arriba, fechas legibles y PDF primario fuera del borrador", async () => {
    const q = await draft();
    const html = await (await get(`/quotes/${q.id}`)).text();
    expect(html.split("$124.55").length - 1).toBe(1);
    expect(html.indexOf("$124.55")).toBeLessThan(html.indexOf("Datos del cliente"));
    expect(html).toContain(`<time datetime="${q.validUntil}">${dateEs(q.validUntil)}</time>`);
    expect(html).toMatch(/<a[^>]*class="button button-secondary"[^>]*\/pdf"/);
    await changeStatus(client.db, q.id, "sent", today);
    const sent = await (await get(`/quotes/${q.id}`)).text();
    expect(sent).toMatch(/<a[^>]*class="button button-primary"[^>]*\/pdf"/);
    const list = await (await get("/")).text();
    expect(list).toContain(`<time datetime="${q.validUntil}">${dateEs(q.validUntil)}</time>`);
  });

  test("cambiar estado sigue las transiciones permitidas (BR-12)", async () => {
    const q = await draft();
    const sent = await (await post(`/quotes/${q.id}/status`, [["status", "sent"]])).text();
    expect(sent).toContain("Enviada");
    expect(sent).toContain('value="accepted"');
    expect(sent).toContain('value="rejected"');
    expect(sent).not.toContain(`hx-post="/quotes/${q.id}"`); // ya no se edita
    expect((await getQuote(client.db, q.id, today)).status).toBe("sent");
    await post(`/quotes/${q.id}/status`, [["status", "accepted"]]);
    const again = await (await post(`/quotes/${q.id}/status`, [["status", "rejected"]])).text();
    expect(again).toContain('role="alert"');
    expect((await getQuote(client.db, q.id, today)).status).toBe("accepted");
  });

  test("guardar las líneas aprobadas crea el borrador y lleva a su detalle", async () => {
    const lines = JSON.stringify([
      {
        ...rollerLine,
        productQuery: "roller",
        category: "roller",
        fabric: "Blackout DEMO",
        notes: null,
      },
    ]);
    const res = await post("/quotes/new/save", [
      ["customerName", "Nuevo DEMO"],
      ["lines", lines],
    ]);
    const to = res.headers.get("HX-Redirect") ?? "";
    expect(to).toMatch(/^\/quotes\/[0-9a-f-]{36}$/);
    const saved = await getQuote(client.db, to.split("/")[2] ?? "", today);
    expect(saved.customer.name).toBe("Nuevo DEMO");
    expect(saved.totalCents).toBe(12455); // 116.40 + ITBMS 8.15 [DEMO]
    expect(saved.lines[0]?.fabric).toBe("Blackout DEMO");
  });

  test("BR-14: el detalle muestra la tela y recalcular la conserva", async () => {
    const q = await createQuote(
      client.db,
      userId,
      { customer: { name: "Cliente DEMO" }, lines: [{ ...rollerLine, fabric: "Screen DEMO" }] },
      today,
    );
    expect(await (await get(`/quotes/${q.id}`)).text()).toContain("Tela: Screen DEMO");
    await post(`/quotes/${q.id}`, [
      ["customerName", "Cliente DEMO"],
      ["discount", "5"],
    ]);
    expect((await getQuote(client.db, q.id, today)).lines[0]?.fabric).toBe("Screen DEMO");
  });

  test("guardar sin cliente o con una línea sin producto del catálogo avisa y no crea nada", async () => {
    const noProduct = JSON.stringify([{ ...rollerLine, productId: null }]);
    const a = await (
      await post("/quotes/new/save", [
        ["customerName", "Nuevo DEMO"],
        ["lines", noProduct],
      ])
    ).text();
    expect(a).toContain('role="alert"');
    expect(a).toContain("línea 1");
    const b = await (
      await post("/quotes/new/save", [
        ["customerName", " "],
        ["lines", JSON.stringify([rollerLine])],
      ])
    ).text();
    expect(b).toContain('role="alert"');
    expect((await client.sql`SELECT count(*)::int AS n FROM quotes`)[0].n).toBe(0);
  });
  test("AC-34: al guardar, el productId elegido se verifica contra el catálogo y su categoría", async () => {
    const save = async (l: object) =>
      (
        await post("/quotes/new/save", [
          ["customerName", "Nuevo DEMO"],
          ["lines", JSON.stringify([l])],
        ])
      ).text();
    // Existe pero no es de la categoría de la línea.
    const wrongCategory = await save({ ...rollerLine, category: "curtain" });
    expect(wrongCategory).toContain('role="alert"');
    expect(wrongCategory).toContain("Línea 1");
    // Sin categoría no hay con qué comparar: se rechaza (la aprobación siempre la pone).
    for (const category of [null, undefined]) {
      const html = await save({ ...rollerLine, category });
      expect(html).toContain('role="alert"');
    }
    // No existe en el catálogo (uuid válido) o ni siquiera es un uuid.
    for (const productId of [crypto.randomUUID(), "p-ajeno"]) {
      const html = await save({ ...rollerLine, productId });
      expect(html).toContain('role="alert"');
      expect(html).toContain("Línea 1");
    }
    expect((await client.sql`SELECT count(*)::int AS n FROM quotes`)[0].n).toBe(0);
    // Misma categoría → se guarda.
    const ok = await post("/quotes/new/save", [
      ["customerName", "Nuevo DEMO"],
      ["lines", JSON.stringify([{ ...rollerLine, category: "roller" }])],
    ]);
    expect(ok.headers.get("HX-Redirect")).toMatch(/^\/quotes\//);
  });

  test("guardar una línea motorizada con su motor del catálogo crea el borrador", async () => {
    const motor = { ...rollerLine, category: "roller", motorized: true };
    const without = await (
      await post("/quotes/new/save", [
        ["customerName", "Nuevo DEMO"],
        ["lines", JSON.stringify([motor])],
      ])
    ).text();
    expect(without).toContain("falta elegir el motor");

    const res = await post("/quotes/new/save", [
      ["customerName", "Nuevo DEMO"],
      ["lines", JSON.stringify([{ ...motor, accessoryIds: [catalogId("motor-demo")] }])],
    ]);
    const to = res.headers.get("HX-Redirect") ?? "";
    expect(to).toMatch(/^\/quotes\//);
    const saved = await getQuote(client.db, to.split("/")[2] ?? "", today);
    expect(saved.lines[0]?.motorized).toBe(true);
  });

  test("AC-34: un producto inactivo al guardar se rechaza", async () => {
    const FILM = catalogId("film-demo");
    await client.sql`UPDATE products SET active = false WHERE id = ${FILM}`;
    try {
      const html = await (
        await post("/quotes/new/save", [
          ["customerName", "Nuevo DEMO"],
          ["lines", JSON.stringify([{ ...rollerLine, productId: FILM, category: "film" }])],
        ])
      ).text();
      expect(html).toContain('role="alert"');
      expect(html).toContain("Línea 1");
      expect((await client.sql`SELECT count(*)::int AS n FROM quotes`)[0].n).toBe(0);
    } finally {
      await client.sql`UPDATE products SET active = true WHERE id = ${FILM}`;
    }
  });
});
