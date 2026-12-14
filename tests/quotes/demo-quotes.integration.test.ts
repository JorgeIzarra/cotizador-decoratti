import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { sql as admin, createClient, dbReachable } from "../../src/db/client";
import { assertLocalTarget, deleteDemoQuotes, seedDemoQuotes } from "../../src/db/demo-quotes";
import { runMigrations } from "../../src/db/migrate";
import { previewQuote } from "../../src/db/quotes";
import { users } from "../../src/db/schema";
import { seedDemo } from "../../src/db/seed";

describe("assertLocalTarget", () => {
  const local = "postgres://u:p@localhost:5433/decoratti";
  test("acepta localhost y 127.0.0.1", () => {
    expect(() => assertLocalTarget({ DATABASE_URL: local })).not.toThrow();
    expect(() =>
      assertLocalTarget({ DATABASE_URL: "postgres://u:p@127.0.0.1:5432/x" }),
    ).not.toThrow();
  });
  test("se niega en producción, con BD remota o sin DATABASE_URL", () => {
    expect(() => assertLocalTarget({ DATABASE_URL: local, NODE_ENV: "production" })).toThrow();
    expect(() =>
      assertLocalTarget({ DATABASE_URL: "postgres://u:p@dpg-x.oregon-postgres.render.com/db" }),
    ).toThrow();
    expect(() => assertLocalTarget({})).toThrow();
  });
  test("BD remota solo con DEMO_QUOTES_REMOTE=si, y nunca en producción", () => {
    const remote = "postgres://u:p@dpg-x.oregon-postgres.render.com/db";
    expect(() =>
      assertLocalTarget({ DATABASE_URL: remote, DEMO_QUOTES_REMOTE: "si" }),
    ).not.toThrow();
    expect(() => assertLocalTarget({ DATABASE_URL: remote, DEMO_QUOTES_REMOTE: "1" })).toThrow();
    expect(() =>
      assertLocalTarget({ DATABASE_URL: remote, DEMO_QUOTES_REMOTE: "si", NODE_ENV: "production" }),
    ).toThrow();
    expect(() => assertLocalTarget({ DEMO_QUOTES_REMOTE: "si" })).toThrow();
  });
  test("acepta ::1", () => {
    expect(() => assertLocalTarget({ DATABASE_URL: "postgres://u:p@[::1]:5433/x" })).not.toThrow();
  });
  test.each([
    "postgres://u:p@localhost.evil.com/db",
    "postgres://localhost@evil.com/db",
    "postgres://u:localhost@evil.com/db",
    "postgres://u:p@localhost:5432,evil.com:5432/db",
    "postgres://u:p@localhost/db?host=evil.com",
    "postgres://u:p@localhost/db?sslmode=disable&hostaddr=203.0.113.7",
    "postgres://u:p@localhost/db?HOST=evil.com",
  ])("rechaza el host disfrazado %s", (url) => {
    expect(() => assertLocalTarget({ DATABASE_URL: url })).toThrow();
  });
});

// Se salta sin PostgreSQL; BD desechable con nombre único (mismo patrón que quotes.integration.test.ts).
const reachable = await dbReachable();
const TEST_DB = `decoratti_itest_${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
let created = false;
let sql: ReturnType<typeof createClient>["sql"];
let db: ReturnType<typeof createClient>["db"];
const TODAY = "2026-12-13";

describe.skipIf(!reachable)("db:demo-quotes (BD real)", () => {
  beforeAll(async () => {
    await admin.unsafe(`CREATE DATABASE ${TEST_DB}`);
    created = true;
    const url = new URL(process.env.DATABASE_URL ?? "");
    url.pathname = `/${TEST_DB}`;
    ({ sql, db } = createClient(url.toString()));
    await runMigrations(db);
  }, 30_000);

  afterAll(async () => {
    await sql?.close();
    if (created) await admin.unsafe(`DROP DATABASE ${TEST_DB} WITH (FORCE)`);
  });

  test("sin productos: pide correr db:seed o catalog:import", async () => {
    await seedDemo(db, { NODE_ENV: "production" }); // solo ajustes, sin catálogo
    // expect(...).rejects se cuelga con Bun.SQL (Bun 1.3.11); try/catch sí funciona.
    let error: unknown;
    try {
      await seedDemoQuotes(db, TODAY);
    } catch (e) {
      error = e;
    }
    expect(String(error)).toMatch(/db:seed o .*catalog:import/);
  });

  test("crea cotizaciones variadas con el motor y no duplica al repetir", async () => {
    await seedDemo(db, {});
    await db
      .insert(users)
      .values({ name: "Admin DEMO", email: "admin@demo.test", passwordHash: "x", role: "admin" });

    const first = await seedDemoQuotes(db, TODAY);
    expect(first.length).toBe(8);
    expect(new Set(first.map((q) => q.status))).toEqual(
      new Set(["draft", "sent", "accepted", "rejected", "expired"]),
    );
    expect(first.every((q) => q.customer.endsWith("(ejemplo)"))).toBe(true);

    const lines =
      await sql`SELECT l.*, p.category FROM quote_lines l JOIN products p ON p.id = l.product_id`;
    expect(new Set(lines.map((l: { category: string }) => l.category))).toEqual(
      new Set(["roller", "curtain", "film", "awning", "roller_volume"]),
    );
    expect(lines.some((l: { motorized: boolean }) => l.motorized)).toBe(true);
    expect(lines.some((l: { valance: boolean }) => l.valance)).toBe(true);
    expect(lines.some((l: { extra_discount_bp: number }) => l.extra_discount_bp > 0)).toBe(true);

    // Los montos guardados son los del motor: recalcular las mismas entradas da el mismo total.
    for (const q of await sql`SELECT id, total_cents FROM quotes`) {
      const inputs =
        await sql`SELECT price_snapshot FROM quote_lines WHERE quote_id = ${q.id} ORDER BY position`;
      const preview = await previewQuote(db, {
        lines: inputs.map((r: { price_snapshot: { input: unknown } }) => r.price_snapshot.input),
      });
      expect(preview.totalCents).toBe(q.total_cents);
    }

    expect(await seedDemoQuotes(db, TODAY)).toEqual([]);
    expect((await sql`SELECT count(*)::int AS n FROM quotes`)[0].n).toBe(8);
  });

  test("--borrar quita solo los ejemplos, sus líneas y sus clientes", async () => {
    const [real] = await sql`INSERT INTO customers (name) VALUES ('Cliente real') RETURNING id`;
    await sql`INSERT INTO quotes (number, user_id, customer_id, issued_at, valid_until)
      SELECT 99999, user_id, ${real.id}, issued_at, valid_until FROM quotes LIMIT 1`;

    expect(await deleteDemoQuotes(db)).toBe(8);
    expect((await sql`SELECT count(*)::int AS n FROM quotes`)[0].n).toBe(1);
    expect((await sql`SELECT count(*)::int AS n FROM quote_lines`)[0].n).toBe(0);
    expect(
      (await sql`SELECT count(*)::int AS n FROM customers WHERE name LIKE '%(ejemplo)'`)[0].n,
    ).toBe(0);
    expect(await deleteDemoQuotes(db)).toBe(0);
  });
});
