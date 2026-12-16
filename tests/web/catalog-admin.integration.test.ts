import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { serializeSigned } from "hono/utils/cookie";
import { createApp } from "../../src/app";
import {
  catalogId,
  DEMO_CATALOG_DIR,
  importCatalog,
  loadCatalog,
  manualEditsWarning,
  readCatalogDir,
} from "../../src/db/catalog";
import { sql as admin, createClient, dbReachable } from "../../src/db/client";
import { runMigrations } from "../../src/db/migrate";
import { users } from "../../src/db/schema";
import { gridListPrice, priceLine } from "../../src/domain/pricing";

// Se salta sin PostgreSQL; BD desechable con nombre único (mismo patrón que auth.test.ts).
const reachable = await dbReachable();
const TEST_DB = `decoratti_cattest_${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
const SECRET = "test-only-session-secret-0123456789";
const ORIGIN = "http://localhost";

const ROLLER = catalogId("roller-demo");
const VOLUME = catalogId("roller-volume-demo");
const FIXED = catalogId("fixed-demo");
const HOTELERO = catalogId("curtain-hotelero-demo");
const RIPPLE = catalogId("curtain-ripple-demo");
const ROLLERS_GROUP = catalogId("rollers");

describe.skipIf(!reachable)("administración del catálogo (BD real)", () => {
  let created = false;
  let client: ReturnType<typeof createClient>;
  let app: ReturnType<typeof createApp>;
  let demo: Awaited<ReturnType<typeof readCatalogDir>>;
  let adminCookie = "";
  let staffCookie = "";
  let adminId = "";

  const cookieFor = async (id: string) =>
    (await serializeSigned("session", `${id}.${Date.now() + 600_000}`, SECRET)).split(";")[0] ?? "";

  beforeAll(async () => {
    await admin.unsafe(`CREATE DATABASE ${TEST_DB}`);
    created = true;
    const url = new URL(process.env.DATABASE_URL ?? "");
    url.pathname = `/${TEST_DB}`;
    client = createClient(url.toString());
    await runMigrations(client.db);
    demo = await readCatalogDir(DEMO_CATALOG_DIR);
    const [a, s] = await client.db
      .insert(users)
      .values([
        { name: "Admin DEMO", email: "admin@example.test", passwordHash: "-", role: "admin" },
        { name: "Staff DEMO", email: "staff@example.test", passwordHash: "-", role: "staff" },
      ])
      .returning({ id: users.id });
    adminId = a?.id ?? "";
    adminCookie = await cookieFor(adminId);
    staffCookie = await cookieFor(s?.id ?? "");
    app = createApp({ db: client.db, secret: SECRET, secure: false });
  });

  // Cada prueba parte del catálogo DEMO tal como se importa (el upsert repone los precios).
  beforeEach(async () => {
    await importCatalog(client.db, demo);
  });

  afterAll(async () => {
    await client?.sql.close();
    if (created) await admin.unsafe(`DROP DATABASE ${TEST_DB} WITH (FORCE)`);
  });

  const get = (path: string, cookie = adminCookie) =>
    app.request(path, { headers: { Cookie: cookie } });
  const post = (
    path: string,
    fields: Record<string, string>,
    cookie = adminCookie,
    origin = ORIGIN,
  ) =>
    app.request(path, {
      method: "POST",
      headers: { Cookie: cookie, Origin: origin, "HX-Request": "true" },
      body: new URLSearchParams(fields),
    });
  const catalog = () => loadCatalog(client.db);
  const cells = async (id: string) => (await catalog()).priceGrids[id]?.cells;
  const product = async (id: string) => (await catalog()).products.find((p) => p.id === id);
  const changes = async () => {
    const rows = await client.sql`SELECT * FROM catalog_changes ORDER BY created_at`;
    return rows as {
      user_id: string;
      product_id: string | null;
      action: string;
      detail: unknown;
      created_at: Date;
    }[];
  };
  const token = (html: string) => html.match(/name="token" value="([^"]+)"/)?.[1] ?? "";

  test("AC-33: /catalog lista productos y grupos de descuento dentro del layout", async () => {
    const res = await get("/catalog?ver=roller");
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).toContain("<title>Catálogo · Cotizador DECORATTI</title>");
    expect(html).toContain("<h1>Catálogo</h1>");
    expect(html).toMatch(/<a[^>]*href="\/catalog"[^>]*aria-current="page"/);
    expect(html).toContain(`href="/catalog/${ROLLER}"`);
    expect(html).toContain("Roller Línea Demo");
    // Botones de categoría: solo se ve la elegida; los descuentos van en su propia sección.
    expect(html).toMatch(/<a[^>]*href="\/catalog\?ver=roller"[^>]*aria-current="true"/);
    expect(html).not.toContain(`hx-post="/catalog/groups/${ROLLERS_GROUP}"`);
    const discounts = await (await get("/catalog?ver=descuentos")).text();
    expect(discounts).toContain("Rollers [DEMO]");
    expect(discounts).toContain(`hx-post="/catalog/groups/${ROLLERS_GROUP}"`);
    expect(discounts).not.toContain(`href="/catalog/${ROLLER}"`);
    // Sin ?ver (o con uno inválido) abre la primera categoría con productos.
    for (const url of ["/catalog", "/catalog?ver=nada"]) {
      expect(await (await get(url)).text()).toMatch(
        /<a[^>]*href="\/catalog\?ver=roller"[^>]*aria-current="true"/,
      );
    }
  });

  test("/catalog oculta los productos inactivos (p. ej. los DEMO tras importar el real)", async () => {
    await client.sql`UPDATE products SET active = false WHERE id = ${ROLLER}`;
    const html = await (await get("/catalog?ver=roller")).text();
    expect(html).not.toContain(`href="/catalog/${ROLLER}"`);
    expect(html).not.toContain("Inactivo");
  });

  test("/catalog/:id muestra la tabla con sus precios; id inexistente → 404", async () => {
    const html = await (await get(`/catalog/${ROLLER}`)).text();
    expect(html).toContain("<h1>Roller Línea Demo</h1>");
    expect(html).toContain("$40.00");
    expect(html).toContain(`hx-get="/catalog/${ROLLER}/cell?row=0&amp;col=0"`);
    expect((await get(`/catalog/${crypto.randomUUID()}`)).status).toBe(404);
    expect((await get("/catalog/no-es-uuid")).status).toBe(404);
  });

  test("AC-15: editar una celda se refleja en la siguiente cotización", async () => {
    const editor = await (await get(`/catalog/${ROLLER}/cell?row=0&col=2`)).text();
    expect(editor).toMatch(/<input[^>]*name="price"[^>]*value="50.00"/);
    expect(editor).toContain('inputmode="decimal"');

    const res = await post(`/catalog/${ROLLER}/cell`, { row: "0", col: "2", price: "52.50" });
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("$52.50");
    const line = priceLine(await catalog(), {
      productId: ROLLER,
      quantity: 1,
      widthCm: 100, // 39.4" → columna 40
      heightCm: 90, // 35.4" → fila 36
    });
    expect(line.components[0]?.listCents).toBe(5250);
    const log = (await changes()).find((c) => c.action === "cell");
    expect(log).toMatchObject({ user_id: adminId, product_id: ROLLER, action: "cell" });
  });

  test("AC-15: celda vacía = no fabricable; fila, columna o precio inválidos no cambian nada", async () => {
    await post(`/catalog/${ROLLER}/cell`, { row: "1", col: "1", price: "" });
    expect((await cells(ROLLER))?.[1]?.[1]).toBeNull();

    const before = await cells(ROLLER);
    for (const fields of [
      { row: "9", col: "0", price: "10" },
      { row: "0", col: "-1", price: "10" },
      { row: "0", col: "0", price: "abc" },
      { row: "0", col: "0", price: "-5" },
    ]) {
      const res = await post(`/catalog/${ROLLER}/cell`, fields);
      expect(res.status).toBe(200);
      expect(await res.text()).toContain('role="alert"');
    }
    expect(await cells(ROLLER)).toEqual(before);
    // Una tabla derivada no tiene celdas propias.
    expect(
      await (await post(`/catalog/${RIPPLE}/cell`, { row: "0", col: "0", price: "1" })).text(),
    ).toContain('role="alert"');
  });

  test("AC-15: precio por m², precio fijo y recargo de una tabla derivada", async () => {
    expect((await post(`/catalog/${VOLUME}/price`, { price: "27.35" })).status).toBe(200);
    expect((await product(VOLUME))?.pricePerM2Cents).toBe(2735);
    await post(`/catalog/${FIXED}/price`, { price: "$1,000" });
    expect((await product(FIXED))?.listPriceCents).toBe(100000);
    await post(`/catalog/${RIPPLE}/price`, { markup: "20" });
    expect((await catalog()).priceGrids[RIPPLE]?.derivedMarkupBp).toBe(2000);

    const res = await post(`/catalog/${VOLUME}/price`, { price: "1.234" });
    expect(await res.text()).toContain('role="alert"');
    expect((await product(VOLUME))?.pricePerM2Cents).toBe(2735);
    expect((await changes()).map((c) => c.action)).toEqual(
      expect.arrayContaining(["price", "markup"]),
    );
  });

  test("AC-16: la vista previa no guarda; aplicar +5 % sube todas las celdas al centavo y registra quién y cuándo", async () => {
    const before = (await cells(ROLLER)) ?? [];
    const preview = await (
      await post(`/catalog/${ROLLER}/adjust/preview`, { percent: "5" })
    ).text();
    expect(preview).toContain("$49.50");
    expect(preview).toContain("$51.98"); // 4950 × 1.05 = 5197.5 → 5198
    expect(await cells(ROLLER)).toEqual(before);

    const since = Date.now() - 1000;
    const res = await post(`/catalog/${ROLLER}/adjust`, { percent: "5", token: token(preview) });
    expect(res.status).toBe(200);
    expect(await cells(ROLLER)).toEqual(
      before.map((row) =>
        row.map((c) => (c === null ? null : Math.floor((2 * c * 10500 + 10000) / 20000))),
      ),
    );
    expect((await cells(ROLLER))?.[4]?.[6]).toBeNull();
    const log = (await changes()).find((c) => c.action === "adjust");
    expect(log).toMatchObject({ user_id: adminId, product_id: ROLLER });
    expect(log?.created_at.getTime()).toBeGreaterThan(since);
    const page = await (await get(`/catalog/${ROLLER}`)).text();
    expect(page).toContain("Admin DEMO");
    expect(page).toContain("+5 %");
  });

  test("AC-16: un segundo toque con el mismo token no vuelve a aplicar el ajuste", async () => {
    const preview = await (
      await post(`/catalog/${ROLLER}/adjust/preview`, { percent: "5" })
    ).text();
    await post(`/catalog/${ROLLER}/adjust`, { percent: "5", token: token(preview) });
    const once = await cells(ROLLER);
    const again = await post(`/catalog/${ROLLER}/adjust`, { percent: "5", token: token(preview) });
    expect(await again.text()).toContain('role="alert"');
    expect(await cells(ROLLER)).toEqual(once);
  });

  test("AC-16: −10 % en un precio por m²; porcentajes fuera de rango y tablas derivadas se rechazan", async () => {
    const preview = await (
      await post(`/catalog/${VOLUME}/adjust/preview`, { percent: "-10" })
    ).text();
    await post(`/catalog/${VOLUME}/adjust`, { percent: "-10", token: token(preview) });
    expect((await product(VOLUME))?.pricePerM2Cents).toBe(2700);

    for (const percent of ["0", "-95", "150", "abc"]) {
      const html = await (await post(`/catalog/${HOTELERO}/adjust/preview`, { percent })).text();
      expect(html).toContain('role="alert"');
    }
    const derived = await (
      await post(`/catalog/${RIPPLE}/adjust/preview`, { percent: "5" })
    ).text();
    expect(derived).toContain('role="alert"');
  });

  test("BR-06: editar el descuento estándar y el máximo de un grupo; estándar > máximo se rechaza", async () => {
    const saved = await (
      await post(`/catalog/groups/${ROLLERS_GROUP}`, { standard: "35", max: "45.5" })
    ).text();
    // Auditoría UX P2-8: cada grupo es un <details>; tras guardar vuelve abierto y su resumen al día.
    expect(saved).toMatch(/^<details[^>]*open/);
    // Revisión #76: tras el swap el foco vuelve al grupo, no al <body>.
    expect(saved).toMatch(/<summary[^>]*autofocus/);
    expect(saved).toMatch(/<summary[\s\S]*estándar 35 %[\s\S]*máximo 45.5 %[\s\S]*<\/summary>/);
    expect(await (await get("/catalog?ver=descuentos")).text()).toMatch(
      /<details class="group"><summary>[\s\S]*?Rollers \[DEMO\]/,
    );
    let group = (await catalog()).discountGroups.find((g) => g.id === ROLLERS_GROUP);
    expect(group).toMatchObject({ standardBp: 3500, maxBp: 4550 });

    for (const fields of [
      { standard: "50", max: "40" },
      { standard: "10", max: "101" },
      { standard: "", max: "40" },
    ]) {
      const html = await (await post(`/catalog/groups/${ROLLERS_GROUP}`, fields)).text();
      expect(html).toContain('role="alert"');
    }
    group = (await catalog()).discountGroups.find((g) => g.id === ROLLERS_GROUP);
    expect(group).toMatchObject({ standardBp: 3500, maxBp: 4550 });
    expect((await changes()).some((c) => c.action === "discount")).toBe(true);
  });

  test("revisión #56: el token amarra producto y porcentaje; otro porcentaje con el mismo token no aplica", async () => {
    const before = await cells(ROLLER);
    const logged = (await changes()).length;
    const preview = await (
      await post(`/catalog/${ROLLER}/adjust/preview`, { percent: "5" })
    ).text();
    const res = await post(`/catalog/${ROLLER}/adjust`, { percent: "100", token: token(preview) });
    expect(await res.text()).toContain('role="alert"');
    expect(await cells(ROLLER)).toEqual(before);
    // Tampoco sirve para otro producto.
    const other = await post(`/catalog/${HOTELERO}/adjust`, {
      percent: "5",
      token: token(preview),
    });
    expect(await other.text()).toContain('role="alert"');
    expect(await changes()).toHaveLength(logged);
  });

  test("revisión #56: un ajuste que no cambia ningún precio no se puede reaplicar con el mismo token", async () => {
    // 2000 × 1.0001 = 2000.2 → 2000: el precio no cambia.
    const preview = await (
      await post(`/catalog/${FIXED}/adjust/preview`, { percent: "0.01" })
    ).text();
    await post(`/catalog/${FIXED}/adjust`, { percent: "0.01", token: token(preview) });
    const again = await post(`/catalog/${FIXED}/adjust`, {
      percent: "0.01",
      token: token(preview),
    });
    expect(await again.text()).toContain('role="alert"');
    expect(
      (await changes()).filter((c) => c.action === "adjust" && c.product_id === FIXED),
    ).toHaveLength(1);
  });

  test("revisión #56: el registro del ajuste guarda los precios de antes", async () => {
    const before = await cells(ROLLER);
    const preview = await (
      await post(`/catalog/${ROLLER}/adjust/preview`, { percent: "5" })
    ).text();
    await post(`/catalog/${ROLLER}/adjust`, { percent: "5", token: token(preview) });
    const log = (await changes()).findLast((c) => c.action === "adjust" && c.product_id === ROLLER);
    expect(log?.detail).toEqual({ bp: 500, before: { cells: before } });

    const p = await (await post(`/catalog/${VOLUME}/adjust/preview`, { percent: "-10" })).text();
    await post(`/catalog/${VOLUME}/adjust`, { percent: "-10", token: token(p) });
    const perM2 = (await changes()).findLast(
      (c) => c.action === "adjust" && c.product_id === VOLUME,
    );
    expect(perM2?.detail).toEqual({
      bp: -1000,
      before: { pricePerM2Cents: 3000, listPriceCents: null },
    });
  });

  test("revisión #56: la vista previa de una tabla base avisa qué derivadas cambian, y la derivada sigue al ajuste", async () => {
    const preview = await (
      await post(`/catalog/${HOTELERO}/adjust/preview`, { percent: "10" })
    ).text();
    expect(preview).toContain("Velo Demo – Ripple Fold");
    const base = (await catalog()).priceGrids;
    const ripple = gridListPrice(base, RIPPLE, 100, 200);
    await post(`/catalog/${HOTELERO}/adjust`, { percent: "10", token: token(preview) });
    const after = (await catalog()).priceGrids;
    const hotelero = gridListPrice(after, HOTELERO, 100, 200);
    expect(gridListPrice(after, RIPPLE, 100, 200)).toBe(
      hotelero + Math.floor((2 * hotelero * 1500 + 10000) / 20000),
    );
    expect(gridListPrice(after, RIPPLE, 100, 200)).toBeGreaterThan(ripple);
  });

  test("revisión #56: si falla la validación del grupo se conserva lo escrito; grupo inexistente → 404", async () => {
    const html = await (
      await post(`/catalog/groups/${ROLLERS_GROUP}`, { standard: "55", max: "45" })
    ).text();
    expect(html).toContain('role="alert"');
    expect(html).toMatch(/name="standard"[^>]*value="55"/);
    expect(html).toMatch(/name="max"[^>]*value="45"/);
    const missing = await post(`/catalog/groups/${crypto.randomUUID()}`, {
      standard: "1",
      max: "2",
    });
    expect(missing.status).toBe(404);
  });

  test("revisión #56: recargo fuera de rango se rechaza sin cambios", async () => {
    for (const markup of ["101", "-1", "abc"]) {
      const html = await (await post(`/catalog/${RIPPLE}/price`, { markup })).text();
      expect(html).toContain('role="alert"');
    }
    expect((await catalog()).priceGrids[RIPPLE]?.derivedMarkupBp).toBe(1500);
  });

  test("revisión #56: coma decimal en un precio → aviso claro y la BD no cambia", async () => {
    for (const price of ["45,50", "45,5"]) {
      const html = await (await post(`/catalog/${FIXED}/price`, { price })).text();
      expect(html).toContain('role="alert"');
      expect(html).toContain("punto");
    }
    expect((await product(FIXED))?.listPriceCents).toBe(2000);
  });

  test("revisión #56: catalog:import avisa si hay ediciones manuales que se sobrescriben", async () => {
    await client.sql`DELETE FROM catalog_changes`;
    expect(await manualEditsWarning(client.db)).toBeNull();
    await post(`/catalog/${FIXED}/price`, { price: "21" });
    expect(await manualEditsWarning(client.db)).toContain("1");
  });

  test("AC-17: staff no puede editar nada del catálogo (403) y la BD no cambia", async () => {
    const before = await catalog();
    const attempts: [string, Record<string, string>][] = [
      [`/catalog/${ROLLER}/cell`, { row: "0", col: "0", price: "1" }],
      [`/catalog/${VOLUME}/price`, { price: "1" }],
      [`/catalog/${ROLLER}/adjust`, { percent: "50", token: "x" }],
      [`/catalog/groups/${ROLLERS_GROUP}`, { standard: "0", max: "100" }],
    ];
    for (const [path, fields] of attempts)
      expect((await post(path, fields, staffCookie)).status).toBe(403);
    expect((await get(`/catalog/${ROLLER}`, staffCookie)).status).toBe(403);
    expect((await get("/catalog", staffCookie)).status).toBe(403);
    expect((await get(`/catalog/${ROLLER}/cell?row=0&col=0`, staffCookie)).status).toBe(403);
    expect(
      (await post(`/catalog/${ROLLER}/adjust/preview`, { percent: "5" }, staffCookie)).status,
    ).toBe(403);
    expect(await catalog()).toEqual(before);
  });

  test("CSRF: un POST de otro origen se rechaza aunque sea admin", async () => {
    const before = await cells(ROLLER);
    const res = await post(
      `/catalog/${ROLLER}/cell`,
      { row: "0", col: "0", price: "1" },
      adminCookie,
      "http://evil.example",
    );
    expect(res.status).toBe(403);
    expect(await cells(ROLLER)).toEqual(before);
  });
});
