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
import { priceLine } from "../../src/domain/pricing";

// Se salta sin PostgreSQL; BD desechable con nombre único (mismo patrón que db.integration.test.ts).
const reachable = await dbReachable();
const TEST_DB = `decoratti_itest_${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
let created = false;
let sql: ReturnType<typeof createClient>["sql"];
let db: ReturnType<typeof createClient>["db"];

// expect(...).rejects se cuelga con errores de Bun.SQL (Bun 1.3.11); try/catch sí funciona.
async function rejects(promise: Promise<unknown>, fragment: string) {
  try {
    await promise;
  } catch (e) {
    expect(String(e)).toContain(fragment);
    return;
  }
  throw new Error(`se esperaba un error con ${fragment}`);
}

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

  test("#15: db:seed carga el catálogo DEMO en una BD vacía, salvo en producción", async () => {
    await seedDemo(db, { NODE_ENV: "production" });
    await seedDemo(db, { PRIVATE_DATA_DIR: "/privado" });
    expect(await count("products")).toBe(0);
    await seedDemo(db, {});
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
    expect(roller).toMatchObject({
      installServiceCode: "roller_manual",
      installServiceMotorCode: "roller_motor",
    });
    expect(catalog.installServices).toContainEqual({
      code: "roller_manual",
      name: "Instalación roller manual [DEMO]",
      priceCents: 1500,
      unit: "piece",
    });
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

  test("#15: loadCatalog alimenta priceLine: roller motorizado con motor e instalación [DEMO]", async () => {
    const line = priceLine(await loadCatalog(db), {
      productId: catalogId("roller-demo"),
      quantity: 2,
      widthCm: 100, // 39.4" → columna 40
      heightCm: 90, // 35.4" → fila 36: lista 5000
      motorized: true,
      accessoryIds: [catalogId("motor-demo")],
    });
    expect(line.components).toEqual([
      {
        kind: "product",
        id: catalogId("roller-demo"),
        listCents: 5000,
        standardBp: 4000,
        netCents: 3000,
      },
      {
        kind: "accessory",
        id: catalogId("motor-demo"),
        listCents: 12000,
        standardBp: 2000,
        netCents: 9600,
      },
      { kind: "service", id: "roller_motor", listCents: 3000, standardBp: 0, netCents: 3000 },
    ]);
    expect(line).toMatchObject({
      unit: "piece",
      unitPriceCents: 15600,
      subtotalCents: 31200,
      totalCents: 31200,
    });
  });

  test("#15: lo que ya no viene en el JSON se desactiva, no se borra", async () => {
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

  test("#15: db:seed no apaga un catálogo ya importado (producción)", async () => {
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
    await seedDemo(db, {});
    expect(await count("products")).toBe(before);
    const [row] = await sql`SELECT active FROM products WHERE id = ${catalogId("otro-fijo")}`;
    expect(row.active).toBe(true);
  });

  test("#15: un catálogo sin productos se rechaza y no desactiva nada", async () => {
    const demo = await readCatalogDir(DEMO_CATALOG_DIR);
    await importCatalog(db, demo);
    const active = await count("products WHERE active");
    const empty = parseCatalog([{ name: "base.json", data: { discountGroups: [] } }]);
    await rejects(importCatalog(db, empty), "sin productos");
    expect(await count("products WHERE active")).toBe(active);
    expect(await count("accessories WHERE active")).toBe(demo.accessories.length);
  });

  test("#15: las variantes heredan active del producto", async () => {
    const demo = await readCatalogDir(DEMO_CATALOG_DIR);
    const off = demo.products.map((p) => (p.key === "roller-demo" ? { ...p, active: false } : p));
    await importCatalog(db, { ...demo, products: off });
    const [white] = await sql`
      SELECT active FROM product_variants WHERE id = ${catalogId("roller-demo/Blanco Demo")}`;
    expect(white.active).toBe(false);
    await importCatalog(db, demo);
  });

  test("#15: un producto que deja de ser grid pierde su fila de price_grids", async () => {
    const demo = await readCatalogDir(DEMO_CATALOG_DIR);
    const fixed = demo.products.map((p) =>
      p.key === "awning-demo"
        ? { ...p, pricingModel: "fixed" as const, listPriceCents: 100, grid: undefined }
        : p,
    );
    await importCatalog(db, { ...demo, products: fixed });
    expect(await count(`price_grids WHERE product_id = '${catalogId("awning-demo")}'`)).toBe(0);
    await importCatalog(db, demo);
    expect(await count(`price_grids WHERE product_id = '${catalogId("awning-demo")}'`)).toBe(1);
  });

  test("#15: updated_at de una tabla solo cambia si la tabla cambia", async () => {
    const demo = await readCatalogDir(DEMO_CATALOG_DIR);
    const at = async () => {
      const [row] = await sql`
        SELECT updated_at FROM price_grids WHERE product_id = ${catalogId("roller-demo")}`;
      return new Date(row.updated_at).getTime();
    };
    await importCatalog(db, demo);
    const first = await at();
    await Bun.sleep(5);
    await importCatalog(db, demo);
    expect(await at()).toBe(first);
    const changed = demo.products.map((p) =>
      p.key === "roller-demo" && p.grid?.cells
        ? {
            ...p,
            grid: {
              ...p.grid,
              cells: p.grid.cells.map((r) => r.map((c) => (c === null ? c : c + 1))),
            },
          }
        : p,
    );
    await importCatalog(db, { ...demo, products: changed });
    expect(await at()).toBeGreaterThan(first);
    await importCatalog(db, demo);
  });

  test("#15: si un insert falla a mitad, la importación no deja nada escrito", async () => {
    const demo = await readCatalogDir(DEMO_CATALOG_DIR);
    await importCatalog(db, demo);
    const products = await count("products");
    // Sin pasar por parseCatalog: el accesorio apunta a un grupo inexistente y la FK falla al final.
    const broken = {
      ...demo,
      products: [...demo.products, { ...demo.products[0], key: "nuevo-demo", variants: [] }],
      accessories: [{ ...demo.accessories[0], discountGroup: "no-existe" }],
    } as typeof demo;
    await rejects(importCatalog(db, broken), `insert into "accessories"`);
    expect(await count("products")).toBe(products);
    expect(await count("accessories WHERE active")).toBe(demo.accessories.length);
  });
});
