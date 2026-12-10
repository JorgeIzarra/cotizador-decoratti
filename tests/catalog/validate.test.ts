import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { DEMO_CATALOG_DIR, parseCatalog, readCatalogDir } from "../../src/db/catalog";
import { gridListPrice } from "../../src/domain/pricing";
import type { PriceGrid } from "../../src/domain/pricing/types";

const group = { key: "g", name: "Grupo [DEMO]", standardBp: 1000, maxBp: 2000 };
const gridProduct = {
  key: "p",
  category: "roller",
  name: "Roller [DEMO]",
  pricingModel: "grid",
  discountGroup: "g",
  grid: {
    unit: "inch",
    widths: [30, 40],
    heights: [36, 48],
    cells: [
      [100, 200],
      [300, null],
    ],
  },
};

/** Valida un catálogo de un solo archivo con el producto modificado. */
function parseWith(product: Record<string, unknown>, extra: Record<string, unknown> = {}) {
  return parseCatalog([
    { name: "test.json", data: { discountGroups: [group], products: [product], ...extra } },
  ]);
}

function expectInvalid(fn: () => unknown, fragment: string) {
  expect(fn).toThrow(fragment);
}

describe("AC-14: validación del catálogo JSON", () => {
  test("AC-14: el catálogo DEMO del repo pasa la validación", async () => {
    const catalog = await readCatalogDir(DEMO_CATALOG_DIR);
    expect(catalog.products.length).toBeGreaterThan(0);
    expect(catalog.discountGroups.length).toBeGreaterThan(0);
    // une archivos: los productos de products.json referencian grupos de base.json
    expect(catalog.installServices.length).toBeGreaterThan(0);
  });

  test("AC-14: un producto de tabla válido pasa", () => {
    expect(parseWith(gridProduct).products[0]?.key).toBe("p");
  });

  test("AC-14: anchos o altos no crecientes se rechazan", () => {
    expectInvalid(
      () => parseWith({ ...gridProduct, grid: { ...gridProduct.grid, widths: [40, 30] } }),
      "crecientes",
    );
    expectInvalid(
      () => parseWith({ ...gridProduct, grid: { ...gridProduct.grid, heights: [36, 36] } }),
      "crecientes",
    );
  });

  test("AC-14: una matriz no rectangular se rechaza", () => {
    const cells = [[100, 200], [300]];
    expectInvalid(
      () => parseWith({ ...gridProduct, grid: { ...gridProduct.grid, cells } }),
      "rectangular",
    );
    const rows = [[100, 200]];
    expectInvalid(
      () => parseWith({ ...gridProduct, grid: { ...gridProduct.grid, cells: rows } }),
      "rectangular",
    );
  });

  test("AC-14: celdas negativas o con decimales se rechazan", () => {
    const neg = [
      [100, -1],
      [300, null],
    ];
    expect(() =>
      parseWith({ ...gridProduct, grid: { ...gridProduct.grid, cells: neg } }),
    ).toThrow();
    const float = [
      [100, 200.5],
      [300, null],
    ];
    expect(() =>
      parseWith({ ...gridProduct, grid: { ...gridProduct.grid, cells: float } }),
    ).toThrow();
  });

  test("AC-14: metros o medidas con decimales se rechazan (D-11: toldos en cm enteros)", () => {
    expect(() => parseWith({ ...gridProduct, grid: { ...gridProduct.grid, unit: "m" } })).toThrow();
    expect(() =>
      parseWith({ ...gridProduct, grid: { ...gridProduct.grid, widths: [2.5, 3] } }),
    ).toThrow();
  });

  test("AC-14: un campo desconocido es un error (objetos estrictos)", () => {
    expect(() => parseWith({ ...gridProduct, price_cents: 100 })).toThrow("price_cents");
  });

  test("AC-14: el error dice en qué archivo está", () => {
    expect(() => parseWith({ ...gridProduct, price_cents: 100 })).toThrow("test.json");
  });

  test("AC-14: cada modelo de precio exige su dato y solo grid lleva tabla", () => {
    const { grid: _grid, ...noGrid } = gridProduct;
    expectInvalid(() => parseWith(noGrid), "grid");
    expectInvalid(() => parseWith({ ...noGrid, pricingModel: "per_m2" }), "pricePerM2Cents");
    expectInvalid(() => parseWith({ ...noGrid, pricingModel: "fixed" }), "listPriceCents");
    expectInvalid(
      () => parseWith({ ...gridProduct, pricingModel: "fixed", listPriceCents: 100 }),
      "grid",
    );
  });

  test("AC-14: papel y mallas exigen área mínima > 0 (BR-03, D-06)", () => {
    const { grid: _grid, ...base } = gridProduct;
    for (const category of ["film", "mesh"]) {
      const perM2 = { ...base, category, pricingModel: "per_m2", pricePerM2Cents: 100 };
      expectInvalid(() => parseWith(perM2), "minAreaCm2");
      expectInvalid(() => parseWith({ ...perM2, minAreaCm2: 0 }), "minAreaCm2");
      expect(parseWith({ ...perM2, minAreaCm2: 10000 }).products).toHaveLength(1);
    }
    // rollers por volumen: sin mínimo (provisional, BR-03)
    const volume = {
      ...base,
      category: "roller_volume",
      pricingModel: "per_m2",
      pricePerM2Cents: 100,
    };
    expect(parseWith(volume).products).toHaveLength(1);
  });

  test("AC-14: montos fuera de integer de PostgreSQL se rechazan", () => {
    const { grid: _grid, ...base } = gridProduct;
    const fixed = { ...base, pricingModel: "fixed" };
    expect(() => parseWith({ ...fixed, listPriceCents: 2_147_483_648 })).toThrow();
    expect(parseWith({ ...fixed, listPriceCents: 2_147_483_647 }).products).toHaveLength(1);
    expect(() =>
      parseWith({ ...gridProduct, grid: { derivedFrom: "p", derivedMarkupBp: 2_147_483_648 } }),
    ).toThrow();
  });

  test("AC-14: descuento estándar mayor que el máximo se rechaza (BR-06)", () => {
    expect(() =>
      parseCatalog([
        { name: "g.json", data: { discountGroups: [{ ...group, standardBp: 3000 }] } },
      ]),
    ).toThrow("maxBp");
    expect(() =>
      parseCatalog([{ name: "g.json", data: { discountGroups: [{ ...group, maxBp: 10001 }] } }]),
    ).toThrow();
  });

  test("AC-14: cenefa por tramo exige tierMaxWidthCm", () => {
    const accessory = {
      key: "a",
      kind: "valance",
      name: "Cenefa [DEMO]",
      pricing: "tier_by_width",
      listPriceCents: 100,
      appliesTo: "roller",
      discountGroup: "g",
    };
    expectInvalid(() => parseWith(gridProduct, { accessories: [accessory] }), "tierMaxWidthCm");
  });

  test("AC-14: referencias inexistentes se rechazan", () => {
    expectInvalid(() => parseWith({ ...gridProduct, discountGroup: "x" }), "x");
    expectInvalid(() => parseWith({ ...gridProduct, installServiceCode: "nope" }), "nope");
  });

  test("AC-14: tabla derivada apunta a una tabla propia, sin medidas ni celdas", () => {
    const derived = (derivedFrom: string) => ({
      ...gridProduct,
      key: `d-${derivedFrom}`,
      grid: { derivedFrom, derivedMarkupBp: 1500 },
    });
    const ok = parseCatalog([
      { name: "t.json", data: { discountGroups: [group], products: [gridProduct, derived("p")] } },
    ]);
    expect(ok.products).toHaveLength(2);
    expectInvalid(
      () =>
        parseCatalog([
          {
            name: "t.json",
            data: { discountGroups: [group], products: [gridProduct, derived("zz")] },
          },
        ]),
      "zz",
    );
    // derivada de una derivada
    const chain = { ...derived("d-p"), key: "chain" };
    expect(() =>
      parseCatalog([
        {
          name: "t.json",
          data: { discountGroups: [group], products: [gridProduct, derived("p"), chain] },
        },
      ]),
    ).toThrow("d-p");
    expect(() =>
      parseWith({ ...gridProduct, grid: { derivedFrom: "p", derivedMarkupBp: -1 } }),
    ).toThrow();
  });

  test("AC-14: keys duplicadas entre archivos se rechazan", () => {
    expectInvalid(
      () =>
        parseCatalog([
          { name: "a.json", data: { discountGroups: [group], products: [gridProduct] } },
          { name: "b.json", data: { products: [gridProduct] } },
        ]),
      "duplicad",
    );
  });
});

// Catálogo real: solo local, se salta si no existe la carpeta (CI y máquinas sin datos privados).
const privateCatalog = process.env.PRIVATE_DATA_DIR
  ? join(process.env.PRIVATE_DATA_DIR, "catalog")
  : undefined;

describe.skipIf(!privateCatalog || !existsSync(privateCatalog))(
  "AC-14: catálogo real (local)",
  () => {
    test("AC-14: el catálogo real pasa la validación", async () => {
      const catalog = await readCatalogDir(privateCatalog ?? "");
      expect(catalog.products.length).toBeGreaterThan(0);
    });

    // Valores esperados leídos a mano del PDF, en $PRIVATE_DATA_DIR/golden/ (nunca en el repo, ADR-0003).
    test("AC-14: una muestra de celdas del real coincide con el PDF", async () => {
      const dir = privateCatalog ?? "";
      const expected: {
        cells: {
          product: string;
          width: number;
          height: number;
          cents: number | null;
          toleranceCents?: number;
        }[];
        prices: { kind: "product" | "accessory" | "service"; key: string; cents: number }[];
      } = await Bun.file(join(dir, "../golden/catalog-cells.json")).json();
      const catalog = await readCatalogDir(dir);
      const grids: Record<string, PriceGrid> = {};
      for (const p of catalog.products)
        if (p.grid)
          grids[p.key] = {
            productId: p.key,
            unit: p.grid.unit ?? "inch",
            widths: p.grid.widths ?? [],
            heights: p.grid.heights ?? [],
            cells: p.grid.cells ?? [],
            derivedFrom: p.grid.derivedFrom,
            derivedMarkupBp: p.grid.derivedMarkupBp,
          };
      // Medida de la columna/fila: en pulgadas, el mayor cm entero ≤ la pulgada cae en ella (P-16).
      const unitOf = (key: string) => grids[grids[key]?.derivedFrom ?? key]?.unit;
      const cm = (key: string, v: number) =>
        unitOf(key) === "inch" ? Math.floor((v * 254) / 100) : v;

      expect(expected.cells.length).toBeGreaterThanOrEqual(20);
      expect(expected.prices.length).toBeGreaterThan(0);
      for (const c of expected.cells) {
        const at = `${c.product} ${c.width}×${c.height}`;
        const price = () =>
          gridListPrice(grids, c.product, cm(c.product, c.width), cm(c.product, c.height));
        if (c.cents === null) {
          expect(price, at).toThrow("MEASURE_NOT_AVAILABLE"); // el mensaje de PricingError es su código
          continue;
        }
        expect(Math.abs(price() - c.cents), at).toBeLessThanOrEqual(c.toleranceCents ?? 0);
      }
      for (const p of expected.prices) {
        const actual =
          p.kind === "service"
            ? catalog.installServices.find((s) => s.code === p.key)?.priceCents
            : p.kind === "accessory"
              ? catalog.accessories.find((a) => a.key === p.key)?.listPriceCents
              : catalog.products.find((x) => x.key === p.key)?.pricePerM2Cents;
        expect(actual, p.key).toBe(p.cents);
      }
    });
  },
);
