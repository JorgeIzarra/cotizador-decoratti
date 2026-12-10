import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { Hono } from "hono";
import type { AuthEnv } from "../../src/api/auth";
import { createQuotes } from "../../src/api/quotes";
import { catalogId } from "../../src/db/catalog";
import { sql as admin, createClient, dbReachable } from "../../src/db/client";
import { runMigrations } from "../../src/db/migrate";
import {
  changeStatus,
  createQuote,
  getQuote,
  listQuotes,
  QuoteError,
  requote,
  updateQuote,
} from "../../src/db/quotes";
import { users } from "../../src/db/schema";
import { seedDemo } from "../../src/db/seed";

// Se salta sin PostgreSQL; BD desechable con nombre único (mismo patrón que db.integration.test.ts).
const reachable = await dbReachable();
const TEST_DB = `decoratti_itest_${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
let created = false;
let sql: ReturnType<typeof createClient>["sql"];
let db: ReturnType<typeof createClient>["db"];
let userId: string;

const TODAY = "2026-12-06";
const ROLLER = catalogId("roller-demo");
const FILM = catalogId("film-demo");
const MOTOR = catalogId("motor-demo");
const customer = { name: "Cliente DEMO", address: "PH Demo" };
// 127 × 152 cm = 50" × 59.8" → celda 50 × 60 = 72.00 [DEMO]; estándar 40 % → 43.20 + instalación 15.00.
const rollerLine = { productId: ROLLER, quantity: 2, widthCm: 127, heightCm: 152, room: "Sala" };
const ROLLER_TOTAL = 2 * (4320 + 1500);

// expect(...).rejects se cuelga con errores de Bun.SQL (Bun 1.3.11); try/catch sí funciona.
async function rejects(promise: Promise<unknown>, code: string) {
  try {
    await promise;
  } catch (e) {
    expect(e).toBeInstanceOf(QuoteError);
    expect((e as QuoteError).code).toBe(code);
    return e as QuoteError;
  }
  throw new Error(`se esperaba ${code}`);
}

const nextNumber = async () =>
  (await sql`SELECT (value #>> '{}')::int AS n FROM settings WHERE key = 'next_quote_number'`)[0].n;

function api(today = TODAY, role: "admin" | "staff" = "admin") {
  const app = new Hono<AuthEnv>();
  app.use(async (c, next) => {
    c.set("user", { id: userId, name: "Usuario DEMO", role });
    await next();
  });
  app.route(
    "/",
    createQuotes(db, () => today),
  );
  return app;
}
const post = (app: Hono<AuthEnv>, path: string, body: unknown) =>
  app.request(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

describe.skipIf(!reachable)("cotizaciones (BD real)", () => {
  beforeAll(async () => {
    await admin.unsafe(`CREATE DATABASE ${TEST_DB}`);
    created = true;
    const url = new URL(process.env.DATABASE_URL ?? "");
    url.pathname = `/${TEST_DB}`;
    const client = createClient(url.toString());
    sql = client.sql;
    db = client.db;
    await runMigrations(db);
    await seedDemo(db, {});
    const [user] = await db
      .insert(users)
      .values({ name: "Admin DEMO", email: "admin@demo.test", passwordHash: "x", role: "admin" })
      .returning({ id: users.id });
    userId = user?.id ?? "";
  }, 30_000); // en frío: crear la BD y migrar puede pasar de los 5 s por defecto

  afterAll(async () => {
    await sql?.close();
    if (created) await admin.unsafe(`DROP DATABASE ${TEST_DB} WITH (FORCE)`);
  });

  beforeEach(async () => {
    await sql`DELETE FROM quotes`;
    await sql`DELETE FROM customers`;
    await sql`DELETE FROM zones`;
    await sql`UPDATE settings SET value = '3056'::jsonb WHERE key = 'next_quote_number'`;
    await sql`UPDATE discount_groups SET standard_bp = 4000 WHERE id = ${catalogId("rollers")}`;
    await sql`UPDATE products SET active = true`;
  });

  test("AC-21: la numeración arranca en el valor configurado y avanza de uno en uno", async () => {
    const a = await createQuote(db, userId, { customer, lines: [rollerLine] }, TODAY);
    const b = await createQuote(db, userId, { customer, lines: [rollerLine] }, TODAY);
    expect([a.number, b.number]).toEqual([3056, 3057]);
    expect(await nextNumber()).toBe(3058);
  });

  test("AC-21: dos o más creaciones simultáneas no duplican ni saltan números", async () => {
    const quotes = await Promise.all(
      Array.from({ length: 6 }, () =>
        createQuote(db, userId, { customer, lines: [rollerLine] }, TODAY),
      ),
    );
    expect(quotes.map((q) => q.number).sort()).toEqual([3056, 3057, 3058, 3059, 3060, 3061]);
  });

  test("AC-21: una creación rechazada no consume número", async () => {
    await rejects(
      createQuote(db, userId, { customer, lines: [{ ...rollerLine, widthCm: 999 }] }, TODAY),
      "MEASURE_OUT_OF_RANGE",
    );
    await rejects(
      createQuote(
        db,
        userId,
        { customer, lines: [{ ...rollerLine, productId: crypto.randomUUID() }] },
        TODAY,
      ),
      "VALIDATION_ERROR",
    );
    const q = await createQuote(db, userId, { customer, lines: [rollerLine] }, TODAY);
    expect(q.number).toBe(3056);
  });

  test("borrador: montos del motor, descripción del servidor, snapshot y vigencia de 15 días", async () => {
    const q = await createQuote(
      db,
      userId,
      { customer, lines: [rollerLine], sourceText: "2 rollers sala" },
      TODAY,
    );
    expect(q).toMatchObject({
      status: "draft",
      issuedAt: TODAY,
      validUntil: "2026-12-21",
      linesTotalCents: ROLLER_TOTAL,
      zoneSurchargeCents: 0,
      visitsCents: 0,
      subtotalCents: ROLLER_TOTAL,
      itbmsCents: 815, // 7 % de 116.40 = 8.148 → 8.15
      totalCents: ROLLER_TOTAL + 815,
      sourceText: "2 rollers sala",
      customer: { name: "Cliente DEMO", address: "PH Demo" },
    });
    const [line] = q.lines;
    expect(line).toMatchObject({
      productId: ROLLER,
      position: 0,
      room: "Sala",
      unit: "piece",
      quantity: 2,
      widthCm: 127,
      heightCm: 152,
      unitPriceCents: 5820,
      lineTotalCents: ROLLER_TOTAL,
      description: "Suministro e instalación de Roller Línea Demo — 127 × 152 cm",
    });
    expect(line?.priceSnapshot).toMatchObject({
      input: { productId: ROLLER, quantity: 2, widthCm: 127, heightCm: 152 },
      priced: { totalCents: ROLLER_TOTAL },
    });
  });

  test("línea per_m2: quantity = piezas y área cobrada en area_cm2", async () => {
    const q = await createQuote(
      db,
      userId,
      { customer, lines: [{ productId: FILM, quantity: 2, widthCm: 100, heightCm: 150 }] },
      TODAY,
    );
    expect(q.lines[0]).toMatchObject({ unit: "m2", quantity: 2, areaCm2: 30_000 });
    expect(q.lines[0]?.priceSnapshot).toMatchObject({
      input: {
        pieces: [
          { widthCm: 100, heightCm: 150 },
          { widthCm: 100, heightCm: 150 },
        ],
      },
      priced: { quantity: 300 },
    });
  });

  test("BR-14: la tela se guarda en la línea y sobrevive a editar el borrador y a re-cotizar", async () => {
    const q = await createQuote(
      db,
      userId,
      { customer, lines: [{ ...rollerLine, fabric: "  Blackout DEMO gris " }] },
      TODAY,
    );
    expect(q.lines[0]?.fabric).toBe("Blackout DEMO gris");
    expect(q.lines[0]?.priceSnapshot).toMatchObject({ input: { fabric: "Blackout DEMO gris" } });
    expect(
      (await createQuote(db, userId, { customer, lines: [rollerLine] }, TODAY)).lines[0]?.fabric,
    ).toBeNull();

    const edited = await updateQuote(
      db,
      q.id,
      { lines: [{ ...rollerLine, fabric: "Screen DEMO" }] },
      TODAY,
    );
    expect(edited.lines[0]?.fabric).toBe("Screen DEMO");

    const fresh = await requote(db, q.id, userId, "2026-12-22");
    expect(fresh.lines[0]?.fabric).toBe("Screen DEMO");

    for (const fabric of ["x".repeat(101), "", 3, null]) {
      await rejects(
        createQuote(db, userId, { customer, lines: [{ ...rollerLine, fabric }] }, TODAY),
        "VALIDATION_ERROR",
      );
    }
  });

  test("el servidor rechaza precios, descripciones e ids que no estén en el catálogo activo", async () => {
    for (const bad of [
      { ...rollerLine, unitPriceCents: 1 },
      { ...rollerLine, description: "gratis" },
      { ...rollerLine, manualPriceCents: 1 },
      { ...rollerLine, widthCm: 2001 },
      { ...rollerLine, accessoryIds: [crypto.randomUUID()] },
    ]) {
      await rejects(createQuote(db, userId, { customer, lines: [bad] }, TODAY), "VALIDATION_ERROR");
    }
    await sql`UPDATE products SET active = false WHERE id = ${ROLLER}`;
    const err = await rejects(
      createQuote(db, userId, { customer, lines: [rollerLine] }, TODAY),
      "VALIDATION_ERROR",
    );
    expect(err.details).toMatchObject({ line: 0 });
    expect(await nextNumber()).toBe(3056);
  });

  test("montos que no caben en integer de PostgreSQL → 422 AMOUNT_OUT_OF_RANGE, no 500", async () => {
    const huge = { productId: FILM, quantity: 1000, widthCm: 2000, heightCm: 2000 };
    const one = await rejects(
      createQuote(db, userId, { customer, lines: [huge] }, TODAY),
      "AMOUNT_OUT_OF_RANGE",
    );
    expect(one.status).toBe(422);
    expect(one.details).toEqual({ line: 0 });
    // Cada línea cabe (4 500 000.00 [DEMO]), la suma no: 5 × 500 piezas de 2000 × 2000 cm.
    const half = { ...huge, quantity: 500 };
    const sum = await rejects(
      createQuote(db, userId, { customer, lines: [half, half, half, half, half] }, TODAY),
      "AMOUNT_OUT_OF_RANGE",
    );
    expect(sum.status).toBe(422);
    expect(await nextNumber()).toBe(3056);
  });

  test("PATCH simultáneos del mismo borrador: zona y líneas no se pisan y los totales cuadran", async () => {
    const [zone] =
      await sql`INSERT INTO zones (name, surcharge_cents) VALUES ('Zona DEMO', 2500) RETURNING id`;
    for (let round = 0; round < 5; round++) {
      const q = await createQuote(db, userId, { customer, lines: [rollerLine] }, TODAY);
      await Promise.all([
        updateQuote(db, q.id, { zoneId: zone.id }, TODAY),
        updateQuote(db, q.id, { lines: [rollerLine, rollerLine] }, TODAY),
      ]);
      const after = await getQuote(db, q.id, TODAY);
      expect(after.zoneId).toBe(zone.id);
      expect(after.lines).toHaveLength(2);
      expect(after.linesTotalCents).toBe(2 * ROLLER_TOTAL);
      expect(after.subtotalCents).toBe(2 * ROLLER_TOTAL + 2500);
    }
  });

  test("errores del motor: DISCOUNT_ABOVE_MAX con el máximo permitido y la línea", async () => {
    const err = await rejects(
      createQuote(
        db,
        userId,
        { customer, lines: [rollerLine, { ...rollerLine, extraDiscountBp: 5000 }] },
        TODAY,
      ),
      "DISCOUNT_ABOVE_MAX",
    );
    expect(err.status).toBe(422);
    expect(err.details).toEqual({ line: 1, maxAllowedBp: 1666 });
  });

  test("AC-18: cambiar el catálogo no altera una cotización existente", async () => {
    const q = await createQuote(db, userId, { customer, lines: [rollerLine] }, TODAY);
    await sql`UPDATE discount_groups SET standard_bp = 0 WHERE id = ${catalogId("rollers")}`;
    await sql`UPDATE price_grids SET cells = '[[1,1,1,1,1,1,1],[1,1,1,1,1,1,1],[1,1,1,1,1,1,1],[1,1,1,1,1,1,1],[1,1,1,1,1,1,1]]'::jsonb WHERE product_id = ${ROLLER}`;
    const again = await getQuote(db, q.id, TODAY);
    expect(again.totalCents).toBe(q.totalCents);
    expect(again.lines).toEqual(q.lines);
    await sql`UPDATE price_grids SET cells = ${JSON.stringify([
      [4000, 4500, 5000, 5500, 6000, 6500, 7000],
      [4400, 4950, 5500, 6050, 6600, 7150, 7700],
      [4800, 5400, 6000, 6600, 7200, 7800, 8400],
      [5200, 5850, 6500, 7150, 7800, 8450, 9100],
      [6000, 6750, 7500, 8250, 9000, 9750, null],
    ])}::text::jsonb WHERE product_id = ${ROLLER}`;
  });

  test("AC-10, AC-11: zona una vez por cotización, visitas extra e ITBMS leídos de la BD", async () => {
    const [zone] =
      await sql`INSERT INTO zones (name, surcharge_cents) VALUES ('Zona DEMO', 2500) RETURNING id`;
    const q = await createQuote(
      db,
      userId,
      { customer, lines: [rollerLine, rollerLine], zoneId: zone.id, extraVisits: 2 },
      TODAY,
    );
    // 232.80 + zona 25.00 + 2 × 15.00 [DEMO] = 287.80; ITBMS 20.146 → 20.15.
    expect(q).toMatchObject({
      zoneId: zone.id,
      extraVisits: 2,
      linesTotalCents: 2 * ROLLER_TOTAL,
      zoneSurchargeCents: 2500,
      visitsCents: 3000,
      subtotalCents: 28_780,
      itbmsCents: 2015,
      totalCents: 30_795,
    });
    // Quitar zona y visitas en el borrador recalcula sin tocar las líneas.
    const edited = await updateQuote(db, q.id, { zoneId: null, extraVisits: 0 }, TODAY);
    expect(edited).toMatchObject({
      zoneId: null,
      subtotalCents: 2 * ROLLER_TOTAL,
      itbmsCents: 1630,
    });
    expect(edited.lines).toEqual(q.lines);
    await rejects(
      createQuote(
        db,
        userId,
        { customer, lines: [rollerLine], zoneId: crypto.randomUUID() },
        TODAY,
      ),
      "VALIDATION_ERROR",
    );
    await rejects(
      createQuote(db, userId, { customer, lines: [rollerLine], extraVisits: -1 }, TODAY),
      "VALIDATION_ERROR",
    );
  });

  test("AC-19: queda expired al pasar valid_until y re-cotizar crea una nueva con precios vigentes", async () => {
    const q = await createQuote(
      db,
      userId,
      { customer, lines: [{ ...rollerLine, motorized: true, accessoryIds: [MOTOR] }] },
      TODAY,
    );
    expect((await getQuote(db, q.id, "2026-12-21")).status).toBe("draft");
    await rejects(requote(db, q.id, userId, "2026-12-21"), "INVALID_STATE");
    expect((await getQuote(db, q.id, "2026-12-22")).status).toBe("expired");

    await sql`UPDATE discount_groups SET standard_bp = 0 WHERE id = ${catalogId("rollers")}`;
    const fresh = await requote(db, q.id, userId, "2026-12-22");
    expect(fresh).toMatchObject({
      number: q.number + 1,
      status: "draft",
      issuedAt: "2026-12-22",
      validUntil: "2027-01-06",
      customer: { name: "Cliente DEMO", address: "PH Demo" },
    });
    expect(fresh.lines[0]?.priceSnapshot).toMatchObject({
      input: { motorized: true, accessoryIds: [MOTOR] },
    });
    expect(fresh.totalCents).toBeGreaterThan(q.totalCents);
    expect((await getQuote(db, q.id, "2026-12-22")).totalCents).toBe(q.totalCents);

    // Editar el cliente del nuevo borrador no toca a la cotización vencida (BR-12).
    const renamed = await updateQuote(
      db,
      fresh.id,
      { customer: { name: "Otro DEMO" } },
      "2026-12-22",
    );
    expect(renamed.customer).toMatchObject({ name: "Otro DEMO", address: "PH Demo" });
    expect((await getQuote(db, q.id, "2026-12-22")).customer.name).toBe("Cliente DEMO");
    // null borra un campo de forma explícita; omitirlo lo conserva.
    const cleared = await updateQuote(db, fresh.id, { customer: { address: null } }, "2026-12-22");
    expect(cleared.customer).toMatchObject({ name: "Otro DEMO", address: null });
  });

  test("AC-19: una cotización enviada también vence; las finales no", async () => {
    const sent = await createQuote(db, userId, { customer, lines: [rollerLine] }, TODAY);
    const accepted = await createQuote(db, userId, { customer, lines: [rollerLine] }, TODAY);
    await changeStatus(db, sent.id, "sent", TODAY);
    await changeStatus(db, accepted.id, "sent", TODAY);
    await changeStatus(db, accepted.id, "accepted", TODAY);
    const list = await listQuotes(db, undefined, "2027-01-01");
    expect(Object.fromEntries(list.map((q) => [q.number, q.status]))).toEqual({
      [sent.number]: "expired",
      [accepted.number]: "accepted",
    });
    expect((await listQuotes(db, "expired", "2027-01-01")).map((q) => q.id)).toEqual([sent.id]);
  });

  test("AC-22: historial filtrado por estado, más reciente primero, con límite y un índice parcial para vencer", async () => {
    for (let i = 0; i < 3; i++)
      await createQuote(db, userId, { customer, lines: [rollerLine] }, TODAY);
    expect((await listQuotes(db, undefined, TODAY, 2)).map((q) => q.number)).toEqual([3058, 3057]);
    expect(await listQuotes(db, undefined, TODAY)).toHaveLength(3);
    const res = await api().request("/api/quotes?limit=1");
    expect(((await res.json()) as { quotes: unknown[] }).quotes).toHaveLength(1);
    const [idx] = await sql`SELECT indexdef FROM pg_indexes WHERE indexname = 'quotes_due_idx'`;
    expect(idx?.indexdef).toContain("WHERE");
    await changeStatus(
      db,
      (await listQuotes(db, undefined, TODAY, 1))[0]?.id as string,
      "sent",
      TODAY,
    );
    expect((await listQuotes(db, "sent", TODAY)).map((q) => q.number)).toEqual([3058]);
    expect((await listQuotes(db, "draft", TODAY)).map((q) => q.number)).toEqual([3057, 3056]);
  });

  test("AC-20: transiciones válidas e inválidas por la BD", async () => {
    const q = await createQuote(db, userId, { customer, lines: [rollerLine] }, TODAY);
    await rejects(changeStatus(db, q.id, "accepted", TODAY), "INVALID_STATE");
    expect((await changeStatus(db, q.id, "sent", TODAY)).status).toBe("sent");
    expect((await changeStatus(db, q.id, "rejected", TODAY)).status).toBe("rejected");
    await rejects(changeStatus(db, q.id, "sent", TODAY), "INVALID_STATE");
    await rejects(changeStatus(db, crypto.randomUUID(), "sent", TODAY), "NOT_FOUND");
  });

  test("AC-20: solo el borrador se edita; editar recalcula con el catálogo vigente", async () => {
    const q = await createQuote(db, userId, { customer, lines: [rollerLine] }, TODAY);
    const edited = await updateQuote(
      db,
      q.id,
      {
        lines: [{ ...rollerLine, quantity: 1 }],
        customer: { name: "Otro DEMO" },
        validUntil: "2026-12-31",
      },
      TODAY,
    );
    expect(edited).toMatchObject({
      number: q.number,
      linesTotalCents: ROLLER_TOTAL / 2,
      validUntil: "2026-12-31",
      customer: { name: "Otro DEMO", address: "PH Demo" },
    });
    expect(edited.lines).toHaveLength(1);
    await rejects(updateQuote(db, q.id, { validUntil: "2026-12-01" }, TODAY), "VALIDATION_ERROR");
    // Tampoco antes de hoy (Panamá), aunque sea después de la emisión.
    await rejects(
      updateQuote(db, q.id, { validUntil: "2026-12-08" }, "2026-12-10"),
      "VALIDATION_ERROR",
    );
    expect(
      (await updateQuote(db, q.id, { validUntil: "2026-12-10" }, "2026-12-10")).validUntil,
    ).toBe("2026-12-10");
    await changeStatus(db, q.id, "sent", TODAY);
    await rejects(updateQuote(db, q.id, { lines: [rollerLine] }, TODAY), "INVALID_STATE");
    expect((await getQuote(db, q.id, TODAY)).linesTotalCents).toBe(ROLLER_TOTAL / 2);
  });

  test("API: crear, leer, listar, editar, cambiar estado y re-cotizar con códigos HTTP", async () => {
    const app = api();
    const res = await post(app, "/api/quotes", { customer, lines: [rollerLine] });
    expect(res.status).toBe(201);
    const q = (await res.json()) as { id: string };
    expect(q).toMatchObject({ number: 3056, userId, linesTotalCents: ROLLER_TOTAL });

    expect((await app.request(`/api/quotes/${q.id}`)).status).toBe(200);
    expect((await app.request(`/api/quotes/${crypto.randomUUID()}`)).status).toBe(404);
    expect((await app.request("/api/quotes/no-uuid")).status).toBe(404);
    const list = (await (await app.request("/api/quotes?status=draft")).json()) as {
      quotes: unknown[];
    };
    expect(list.quotes).toHaveLength(1);
    expect((await app.request("/api/quotes?status=otro")).status).toBe(400);
    expect((await app.request("/api/quotes?limit=201")).status).toBe(400);
    expect((await app.request("/api/quotes?limit=0")).status).toBe(400);

    const bad = await post(app, "/api/quotes", {
      customer,
      lines: [{ ...rollerLine, unitPriceCents: 1 }],
    });
    expect(bad.status).toBe(400);
    expect(((await bad.json()) as { error: { code: string } }).error.code).toBe("VALIDATION_ERROR");
    expect((await post(app, "/api/quotes", "{")).status).toBe(400);

    const patch = await app.request(`/api/quotes/${q.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sourceText: "editado" }),
    });
    expect(patch.status).toBe(200);
    expect((await post(app, `/api/quotes/${q.id}/status`, { status: "expired" })).status).toBe(400);
    expect((await post(app, `/api/quotes/${q.id}/status`, { status: "accepted" })).status).toBe(
      409,
    );
    expect((await post(app, `/api/quotes/${q.id}/status`, { status: "sent" })).status).toBe(200);
    const above = await post(app, "/api/quotes", {
      customer,
      lines: [{ ...rollerLine, extraDiscountBp: 9000 }],
    });
    expect(above.status).toBe(422);
    expect(((await above.json()) as { error: unknown }).error).toMatchObject({
      code: "DISCOUNT_ABOVE_MAX",
      details: { line: 0, maxAllowedBp: 1666 },
    });

    // Staff también cotiza: solo el catálogo es de admin (AC-17).
    const staff = await post(api(TODAY, "staff"), "/api/quotes", { customer, lines: [rollerLine] });
    expect(staff.status).toBe(201);

    const later = api("2027-02-01");
    const re = await post(later, `/api/quotes/${q.id}/requote`, {});
    expect(re.status).toBe(201);
    expect(((await re.json()) as { number: number }).number).toBe(3058);
  });

  test("sin next_quote_number la creación falla en vez de inventar un número", async () => {
    await sql`DELETE FROM settings WHERE key = 'next_quote_number'`;
    try {
      await createQuote(db, userId, { customer, lines: [rollerLine] }, TODAY);
      throw new Error("se esperaba un error");
    } catch (e) {
      expect(String(e)).toContain("next_quote_number");
    } finally {
      await sql`INSERT INTO settings (key, value) VALUES ('next_quote_number', '3056'::jsonb)`;
    }
  });
});
