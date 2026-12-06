import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { sql as admin, createClient, dbReachable } from "../src/db/client";
import { runMigrations } from "../src/db/migrate";
import { settings } from "../src/db/schema";
import { seedDemo } from "../src/db/seed";

// Se salta si no hay PostgreSQL accesible (local sin Docker); en CI corre con el servicio postgres.
const reachable = await dbReachable();
// BD desechable con nombre único por corrida: nunca borra una BD que no haya creado ella misma.
const TEST_DB = `decoratti_itest_${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
let created = false;
let sql: ReturnType<typeof createClient>["sql"];
let db: ReturnType<typeof createClient>["db"];

// expect(...).rejects se cuelga con errores de Bun.SQL (Bun 1.3.11); try/catch sí funciona.
async function rejects(query: PromiseLike<unknown>, constraint: string) {
  try {
    await query;
  } catch (e) {
    expect(String(e)).toContain(constraint);
    return;
  }
  throw new Error(`se esperaba que fallara por ${constraint}`);
}

const TABLES = [
  "discount_groups",
  "products",
  "price_grids",
  "product_variants",
  "accessories",
  "install_services",
  "zones",
  "settings",
  "users",
  "customers",
  "quotes",
  "quote_lines",
];

/** Crea una cotización mínima [DEMO] y devuelve su id. */
async function demoQuote(number: number): Promise<string> {
  const [user] = await sql`
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('Demo', ${`${crypto.randomUUID()}@example.test`}, 'x', 'staff') RETURNING id`;
  const [customer] = await sql`INSERT INTO customers (name) VALUES ('Cliente DEMO') RETURNING id`;
  const [quote] = await sql`
    INSERT INTO quotes (number, user_id, customer_id, issued_at, valid_until)
    VALUES (${number}, ${user.id}, ${customer.id}, CURRENT_DATE, CURRENT_DATE + 15) RETURNING id`;
  return quote.id;
}

function line(quoteId: string, overrides: Record<string, unknown> = {}) {
  return {
    quote_id: quoteId,
    position: 1,
    description: "Roller DEMO",
    unit: "piece",
    quantity: 1,
    width_cm: 180,
    height_cm: 210,
    unit_price_cents: 1000,
    line_total_cents: 1000,
    ...overrides,
  };
}

describe.skipIf(!reachable)("migración inicial (BD real)", () => {
  beforeAll(async () => {
    await admin.unsafe(`CREATE DATABASE ${TEST_DB}`); // falla si ya existe: nunca la pisa
    created = true;
    const url = new URL(process.env.DATABASE_URL ?? "");
    url.pathname = `/${TEST_DB}`;
    const client = createClient(url.toString());
    sql = client.sql;
    db = client.db;
    await runMigrations(client.db);
    await runMigrations(client.db); // idempotente
  });

  afterAll(async () => {
    await sql?.close();
    if (created) await admin.unsafe(`DROP DATABASE ${TEST_DB} WITH (FORCE)`);
  });

  test("crea todas las tablas del modelo de datos", async () => {
    const rows = await sql`
      SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`;
    const names = rows.map((r: { table_name: string }) => r.table_name);
    for (const t of TABLES) expect(names).toContain(t);
  });

  test("CHECK: width_cm fuera de 1–2000 se rechaza", async () => {
    const q = await demoQuote(9001);
    await rejects(
      sql`INSERT INTO quote_lines ${sql(line(q, { width_cm: 0 }))}`,
      "quote_lines_width_range",
    );
    await rejects(
      sql`INSERT INTO quote_lines ${sql(line(q, { width_cm: 2001 }))}`,
      "quote_lines_width_range",
    );
    await sql`INSERT INTO quote_lines ${sql(line(q, { width_cm: 2000 }))}`;
  });

  test("CHECK: quantity > 0 y extra_discount_bp entre 0 y 10000", async () => {
    const q = await demoQuote(9002);
    await rejects(
      sql`INSERT INTO quote_lines ${sql(line(q, { quantity: 0 }))}`,
      "quote_lines_quantity_pos",
    );
    await rejects(
      sql`INSERT INTO quote_lines ${sql(line(q, { extra_discount_bp: 10001 }))}`,
      "quote_lines_extra_discount_bp",
    );
  });

  test("CHECK: total_cents >= 0 y número de cotización único", async () => {
    const q = await demoQuote(9003);
    await rejects(sql`UPDATE quotes SET total_cents = -1 WHERE id = ${q}`, "quotes_total_nonneg");
    await rejects(demoQuote(9003), "quotes_number_unique");
  });

  test("CHECK: ningún monto de la cotización puede ser negativo", async () => {
    const q = await demoQuote(9006);
    for (const col of [
      "lines_total_cents",
      "zone_surcharge_cents",
      "visits_cents",
      "subtotal_cents",
      "itbms_cents",
    ]) {
      await rejects(
        sql`UPDATE quotes SET ${sql({ [col]: -1 })} WHERE id = ${q}`,
        `quotes_${col.replace("_cents", "")}_nonneg`,
      );
    }
    await rejects(
      sql`INSERT INTO quote_lines ${sql(line(q, { extra_discount_cents: -1 }))}`,
      "quote_lines_extra_discount_cents_nonneg",
    );
  });

  test("seed [DEMO]: idempotente y numeración inicial 3056 (data-model.md)", async () => {
    await seedDemo(db);
    await seedDemo(db);
    const [row] = await sql`SELECT value FROM settings WHERE key = 'next_quote_number'`;
    expect(row.value).toBe(3056);
  });

  test("jsonb vía Drizzle no queda doblemente codificado", async () => {
    const matrix = [
      [1000, null],
      [2000, 3000],
    ];
    await db.insert(settings).values({ key: "demo_matrix", value: matrix });
    const rows = await sql`
      SELECT key, jsonb_typeof(value) AS t FROM settings
      WHERE key IN ('itbms_bp', 'seller_name', 'demo_matrix') ORDER BY key`;
    expect(rows.map((r: { t: string }) => r.t)).toEqual(["array", "number", "string"]);
    const [back] = await db.select().from(settings).where(eq(settings.key, "demo_matrix"));
    expect(back?.value).toEqual(matrix);
  });

  test("CHECK: descuento estándar ≤ máximo del grupo (BR-06)", async () => {
    await rejects(
      sql`INSERT INTO discount_groups (name, standard_bp, max_bp) VALUES ('DEMO', 5000, 4000)`,
      "discount_groups_standard_le_max",
    );
  });

  test("FK: borrar una cotización borra sus líneas (ON DELETE CASCADE)", async () => {
    const q = await demoQuote(9004);
    await sql`INSERT INTO quote_lines ${sql(line(q))}`;
    await sql`DELETE FROM quotes WHERE id = ${q}`;
    const [{ n }] = await sql`SELECT count(*)::int AS n FROM quote_lines WHERE quote_id = ${q}`;
    expect(n).toBe(0);
  });

  test("CHECK: producto fixed exige list_price_cents >= 0 (BR-04)", async () => {
    const fixed = { category: "curtain", name: "Fijo DEMO", pricing_model: "fixed" };
    await rejects(sql`INSERT INTO products ${sql(fixed)}`, "products_fixed_price");
    await rejects(
      sql`INSERT INTO products ${sql({ ...fixed, list_price_cents: -1 })}`,
      "products_list_price_nonneg",
    );
    await sql`INSERT INTO products ${sql({ ...fixed, list_price_cents: 0 })}`;
  });

  test("CHECK: las tablas usan unit inch | cm; metros ya no (D-11)", async () => {
    const grid = (unit: string) => ({ unit, widths: "[200]", heights: "[150]", cells: "[[1000]]" });
    const product = async () => {
      const [p] = await sql`
        INSERT INTO products (category, name, pricing_model)
        VALUES ('awning', 'Toldo DEMO', 'grid') RETURNING id`;
      return p.id as string;
    };
    await rejects(
      sql`INSERT INTO price_grids ${sql({ product_id: await product(), ...grid("meter") })}`,
      "price_grids_unit",
    );
    await sql`INSERT INTO price_grids ${sql({ product_id: await product(), ...grid("cm") })}`;
  });

  test("FK: una línea con producto inexistente se rechaza", async () => {
    const q = await demoQuote(9005);
    await rejects(
      sql`INSERT INTO quote_lines ${sql(line(q, { product_id: crypto.randomUUID() }))}`,
      "quote_lines_product_id_products_id_fk",
    );
  });
});
