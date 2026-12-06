import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  catalogId,
  DEMO_CATALOG_DIR,
  importCatalog,
  loadCatalog,
  parseCatalog,
  readCatalogDir,
} from "../../src/db/catalog";
import { sql as admin, createClient, dbReachable } from "../../src/db/client";
import { runMigrations } from "../../src/db/migrate";
import { seedDemo } from "../../src/db/seed";

// Se salta sin PostgreSQL; BD desechable con nombre único (mismo patrón que db.integration.test.ts).
const reachable = await dbReachable();
const TEST_DB = `decoratti_itest_${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
let created = false;
let sql: ReturnType<typeof createClient>["sql"];
let db: ReturnType<typeof createClient>["db"];

async function count(table: string): Promise<number> {
  const [row] = await sql.unsafe(`SELECT count(*)::int AS n FROM ${table}`);
  return row.n;
}

describe.skipIf(!reachable)("AC-14: importador del catálogo (BD real)", () => {
  beforeAll(async () => {
    await admin.unsafe(`CREATE DATABASE ${TEST_DB}`);
    created = true;
    const url = new URL(process.env.DATABASE_URL ?? "");
    url.pathname = `/${TEST_DB}`;
    const client = createClient(url.toString());
    sql = client.sql;
    db = client.db;
    await runMigrations(client.db);
  });

  afterAll(async () => {
    await sql?.close();
    if (created) await admin.unsafe(`DROP DATABASE ${TEST_DB} WITH (FORCE)`);
  });

  test("AC-14: db:seed carga el catálogo DEMO en una BD vacía", async () => {
    await seedDemo(db);
    const demo = await readCatalogDir(DEMO_CATALOG_DIR);
    expect(await count("products")).toBe(demo.products.length);
    expect(await count("accessories")).toBe(demo.accessories.length);
  });

  test("AC-14: importar dos veces el mismo JSON es idempotente", async () => {
    const demo = await readCatalogDir(DEMO_CATALOG_DIR);
    await importCatalog(db, demo);
    await importCatalog(db, demo);
    expect(await count("products")).toBe(demo.products.length);
    expect(await count("discount_groups")).toBe(demo.discountGroups.length);
    expect(await count("install_services")).toBe(demo.installServices.length);
    expect(await count("price_grids")).toBe(demo.products.filter((p) => p.grid).length);
    expect(await count("accessories")).toBe(demo.accessories.length);
  });

  test("AC-14: loadCatalog devuelve las tablas y precios tal como se importaron", async () => {
    const catalog = await loadCatalog(db);
    const rollerId = catalogId("roller-demo");
    const roller = catalog.products.find((p) => p.id === rollerId);
    expect(roller).toMatchObject({ category: "roller", pricingModel: "grid", active: true });
    expect(roller?.discountGroupId).toBe(catalogId("rollers"));
    expect(catalog.priceGrids[rollerId]?.cells[4]).toEqual([
      6000,
      6750,
      7500,
      8250,
      9000,
      9750,
      null,
    ]);
    expect(catalog.priceGrids[catalogId("curtain-ripple-demo")]).toMatchObject({
      derivedFrom: catalogId("curtain-hotelero-demo"),
      derivedMarkupBp: 1500,
      cells: [],
    });
    expect(catalog.products.find((p) => p.id === catalogId("film-demo"))).toMatchObject({
      pricePerM2Cents: 2500,
      minAreaCm2: 10000,
      includesInstallation: true,
    });
    const valance = catalog.accessories.find((a) => a.id === catalogId("valance-48-demo"));
    expect(valance).toMatchObject({ pricing: "tier_by_width", tierMaxWidthCm: 122 });
  });

  test("AC-14: lo que ya no viene en el JSON se desactiva, no se borra", async () => {
    const demo = await readCatalogDir(DEMO_CATALOG_DIR);
    const smaller = {
      ...demo,
      products: demo.products
        .filter((p) => p.key !== "mesh-demo")
        .map((p) => (p.key === "roller-demo" ? { ...p, variants: ["Blanco Demo"] } : p)),
      accessories: demo.accessories.filter((a) => a.key !== "motor-demo"),
    };
    await importCatalog(db, smaller);
    expect(await count("products")).toBe(demo.products.length);
    const [mesh] = await sql`SELECT active FROM products WHERE id = ${catalogId("mesh-demo")}`;
    expect(mesh.active).toBe(false);
    const [motor] = await sql`SELECT active FROM accessories WHERE id = ${catalogId("motor-demo")}`;
    expect(motor.active).toBe(false);
    const [gray] = await sql`
      SELECT active FROM product_variants WHERE id = ${catalogId("roller-demo/Gris Demo")}`;
    expect(gray.active).toBe(false);
    const catalog = await loadCatalog(db);
    expect(catalog.products.some((p) => p.id === catalogId("mesh-demo"))).toBe(false);
    expect(catalog.accessories.some((a) => a.id === catalogId("motor-demo"))).toBe(false);
    // volver a importarlo lo reactiva
    await importCatalog(db, demo);
    const [again] = await sql`SELECT active FROM products WHERE id = ${catalogId("mesh-demo")}`;
    expect(again.active).toBe(true);
  });

  test("AC-14: db:seed no apaga un catálogo ya importado (producción)", async () => {
    const real = parseCatalog([
      {
        name: "real.json",
        data: {
          discountGroups: [{ key: "g-otro", name: "Otro [DEMO]", standardBp: 0, maxBp: 100 }],
          products: [
            {
              key: "otro-fijo",
              category: "curtain",
              name: "Otro [DEMO]",
              pricingModel: "fixed",
              listPriceCents: 100,
              discountGroup: "g-otro",
            },
          ],
        },
      },
    ]);
    await importCatalog(db, real);
    const before = await count("products");
    await seedDemo(db);
    expect(await count("products")).toBe(before);
    const [row] = await sql`SELECT active FROM products WHERE id = ${catalogId("otro-fijo")}`;
    expect(row.active).toBe(true);
  });
});
