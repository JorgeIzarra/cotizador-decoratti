// AC-12: propiedades del motor de precios (priceLine) con entradas aleatorias de semilla fija.
// Sin fast-check (no está instalado): generador propio reproducible; un fallo imprime la semilla y el caso.
// Catálogo fixture [DEMO] con grupos de descuento aleatorios: ningún valor corresponde a la lista real.
import { describe, expect, test } from "bun:test";
import {
  type Catalog,
  type LineInput,
  type PricedLine,
  PricingError,
  priceLine,
} from "../../src/domain/pricing";
import { demoCatalog } from "../fixtures/catalog";

const RUNS = 500;
const SEED = 20261206;

type Rng = () => number;
// mulberry32: PRNG de 32 bits, suficiente para generar casos reproducibles.
const mulberry32 = (seed: number): Rng => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const int = (r: Rng, min: number, max: number) => min + Math.floor(r() * (max - min + 1));
const pick = <T>(r: Rng, xs: readonly T[]): T => xs[int(r, 0, xs.length - 1)] as T;

/** Corre `check` RUNS veces; si falla, el mensaje trae la semilla de la corrida para reproducirla. */
const forAll = (check: (r: Rng) => void, seed = SEED) => {
  for (let i = 0; i < RUNS; i++) {
    const runSeed = seed + i;
    try {
      check(mulberry32(runSeed));
    } catch (e) {
      throw new Error(`falló con la semilla ${runSeed}: ${(e as Error).message}`);
    }
  }
};

/** Grupos [DEMO] aleatorios con 0 ≤ estándar ≤ máximo ≤ 100 % (a veces estándar = máximo). */
const randomCatalog = (r: Rng): Catalog => ({
  ...demoCatalog,
  discountGroups: demoCatalog.discountGroups.map((g) => {
    const standardBp = r() < 0.1 ? 0 : int(r, 0, 9_000);
    const maxBp = r() < 0.1 ? standardBp : int(r, standardBp, 10_000);
    return { ...g, standardBp, maxBp };
  }),
});

const motorFor: Record<string, string> = {
  roller: "motor-demo",
  curtain: "curtain-motor-demo",
  awning: "awning-motor-demo",
};

/** Línea aleatoria sin descuento adicional; las medidas pueden caer fuera de la tabla. */
const randomInput = (r: Rng, catalog: Catalog): LineInput => {
  const product = pick(r, catalog.products);
  if (product.pricingModel === "per_m2") {
    const pieces = Array.from({ length: int(r, 1, 3) }, () => ({
      widthCm: int(r, 1, 600),
      heightCm: int(r, 1, 400),
    }));
    return { productId: product.id, pieces };
  }
  const input: LineInput = {
    productId: product.id,
    quantity: int(r, 1, 5),
    widthCm: int(r, 1, product.category === "awning" ? 450 : 220),
    heightCm: int(r, 1, 300),
  };
  const motor = motorFor[product.category];
  if (product.pricingModel === "grid" && motor && r() < 0.4) {
    input.motorized = true;
    input.accessoryIds = [motor];
  }
  if (product.category === "roller" && r() < 0.4) input.valance = true;
  if (product.pricingModel === "grid" && product.category === "curtain" && r() < 0.4)
    input.twoWay = true;
  return input;
};

/** Precio o null si la medida no está en la tabla; cualquier otro error es un fallo. */
const tryPrice = (catalog: Catalog, input: LineInput): PricedLine | null => {
  try {
    return priceLine(catalog, input);
  } catch (e) {
    if (
      e instanceof PricingError &&
      (e.code === "MEASURE_OUT_OF_RANGE" || e.code === "MEASURE_NOT_AVAILABLE")
    )
      return null;
    throw e;
  }
};

/** Caso válido aleatorio con un descuento adicional entre 0 y el tope de la línea (a veces el tope). */
const randomLine = (r: Rng, catalog: Catalog) => {
  for (;;) {
    const input = randomInput(r, catalog);
    const atZero = tryPrice(catalog, input);
    if (!atZero) continue;
    const max = atZero.maxExtraDiscountBp;
    const extraDiscountBp = r() < 0.2 ? max : r() < 0.2 ? 0 : int(r, 0, max);
    const withExtra = { ...input, extraDiscountBp };
    return { input: withExtra, priced: priceLine(catalog, withExtra) };
  }
};

const piecesOf = (input: LineInput) => input.pieces?.length ?? input.quantity ?? 1;

/** Instalación esperada según el catálogo (BR-05), calculada sin el motor. */
const serviceTotal = (catalog: Catalog, input: LineInput) => {
  const product = catalog.products.find((p) => p.id === input.productId);
  if (!product || product.includesInstallation) return 0;
  const code = input.motorized ? product.installServiceMotorCode : product.installServiceCode;
  const service = catalog.installServices.find((s) => s.code === code);
  return (service?.priceCents ?? 0) * piecesOf(input);
};

/** Grupo de descuento de cada componente con descuento (producto y accesorios). */
const groupsOf = (catalog: Catalog, priced: PricedLine) =>
  priced.components
    .filter((c) => c.kind !== "service")
    .map((c) => {
      const groupId =
        c.kind === "product"
          ? catalog.products.find((p) => p.id === c.id)?.discountGroupId
          : catalog.accessories.find((a) => a.id === c.id)?.discountGroupId;
      const group = catalog.discountGroups.find((g) => g.id === groupId);
      if (!group) throw new Error(`sin grupo para ${c.id}`);
      return { component: c, group };
    });

/** Σ lista_i × (1 − máximo_i) de la línea, × 10⁶ para quedar en enteros (BR-06.3). */
const listAtMaxScaled = (catalog: Catalog, input: LineInput, priced: PricedLine) => {
  const scale = priced.unit === "m2" ? priced.quantity : piecesOf(input) * 100;
  return groupsOf(catalog, priced).reduce(
    (sum, { component, group }) => sum + component.listCents * scale * (10_000 - group.maxBp),
    0,
  );
};

describe("AC-12: propiedades de priceLine", () => {
  test("AC-12: montos enteros y ≥ 0; total ≤ subtotal", () => {
    forAll((r) => {
      const catalog = randomCatalog(r);
      const { priced } = randomLine(r, catalog);
      const amounts = [
        priced.totalCents,
        priced.subtotalCents,
        priced.unitPriceCents,
        priced.extraDiscountCents,
        ...priced.components.flatMap((c) => [c.listCents, c.netCents]),
      ];
      for (const a of amounts) {
        expect(Number.isSafeInteger(a)).toBe(true);
        expect(a).toBeGreaterThanOrEqual(0);
      }
      expect(priced.totalCents).toBeLessThanOrEqual(priced.subtotalCents);
    });
  });

  test("AC-12: el tope del adicional cumple (1 − estándar)(1 − adicional) ≥ (1 − máximo) en cada grupo", () => {
    forAll((r) => {
      const catalog = randomCatalog(r);
      const { input, priced } = randomLine(r, catalog);
      expect(priced.extraDiscountBp).toBeLessThanOrEqual(priced.maxExtraDiscountBp);
      for (const { component, group: g } of groupsOf(catalog, priced)) {
        expect(component.standardBp).toBe(g.standardBp);
        if (g.standardBp === 10_000) continue;
        const keep = (10_000 - g.standardBp) * (10_000 - priced.maxExtraDiscountBp);
        expect(keep).toBeGreaterThanOrEqual((10_000 - g.maxBp) * 10_000);
      }
      // Y es el mayor: 1 bp más lo rechaza.
      if (priced.maxExtraDiscountBp < 10_000) {
        expect(() =>
          priceLine(catalog, { ...input, extraDiscountBp: priced.maxExtraDiscountBp + 1 }),
        ).toThrow(PricingError);
      }
    });
  });

  test("AC-12: el descuento adicional nunca deja la línea por debajo de lista × (1 − máximo)", () => {
    forAll((r) => {
      const catalog = randomCatalog(r);
      const { input, priced } = randomLine(r, catalog);
      const discounted = priced.totalCents - serviceTotal(catalog, input);
      const base = priced.subtotalCents - serviceTotal(catalog, input);
      const bound = listAtMaxScaled(catalog, input, priced);
      // Si el neto estándar ya queda bajo el piso por redondeo, el adicional debe ser 0 (ver prueba aparte).
      expect(discounted * 1_000_000).toBeGreaterThanOrEqual(Math.min(base * 1_000_000, bound));
      if (priced.extraDiscountCents > 0)
        expect(discounted * 1_000_000).toBeGreaterThanOrEqual(bound);
    });
  });

  test("AC-12: con los grupos [DEMO] el descuento efectivo nunca supera el máximo", () => {
    forAll((r) => {
      const { input, priced } = randomLine(r, demoCatalog);
      const discounted = priced.totalCents - serviceTotal(demoCatalog, input);
      expect(discounted * 1_000_000).toBeGreaterThanOrEqual(
        listAtMaxScaled(demoCatalog, input, priced),
      );
    });
  });

  test("AC-12: los servicios van a lista y el adicional no los toca (BR-05)", () => {
    forAll((r) => {
      const catalog = randomCatalog(r);
      const { input, priced } = randomLine(r, catalog);
      const services = priced.components.filter((c) => c.kind === "service");
      for (const s of services) {
        expect(s.standardBp).toBe(0);
        expect(s.netCents).toBe(s.listCents);
        expect<number | undefined>(s.listCents).toBe(
          catalog.installServices.find((x) => x.code === s.id)?.priceCents,
        );
      }
      const svc = serviceTotal(catalog, input);
      expect(services.length).toBe(svc > 0 ? 1 : 0);
      expect(priced.extraDiscountCents).toBeLessThanOrEqual(priced.subtotalCents - svc);
      const noExtra = priceLine(catalog, { ...input, extraDiscountBp: 0 });
      expect(noExtra.subtotalCents).toBe(priced.subtotalCents);
      expect(noExtra.components).toEqual(priced.components);
      expect(noExtra.totalCents - priced.totalCents).toBe(priced.extraDiscountCents);
    });
  });

  test("AC-12: una medida mayor nunca da un precio menor (ancho, alto, piezas y m²)", () => {
    forAll((r) => {
      const catalog = randomCatalog(r);
      const { input, priced } = randomLine(r, catalog);
      const bigger: LineInput = input.pieces
        ? {
            ...input,
            pieces: [
              ...input.pieces.map((p) => ({
                widthCm: p.widthCm + int(r, 0, 100),
                heightCm: p.heightCm + int(r, 0, 100),
              })),
              ...(r() < 0.3 ? [{ widthCm: int(r, 1, 300), heightCm: int(r, 1, 300) }] : []),
            ],
          }
        : {
            ...input,
            widthCm: (input.widthCm ?? 0) + int(r, 0, 60),
            heightCm: (input.heightCm ?? 0) + int(r, 0, 60),
            quantity: (input.quantity ?? 1) + int(r, 0, 2),
          };
      const big = tryPrice(catalog, bigger);
      if (!big) return; // fuera de la tabla o celda no fabricable: no hay precio que comparar
      expect(big.subtotalCents).toBeGreaterThanOrEqual(priced.subtotalCents);
      expect(big.totalCents).toBeGreaterThanOrEqual(priced.totalCents);
      if (!input.pieces) expect(big.unitPriceCents).toBeGreaterThanOrEqual(priced.unitPriceCents);
    });
  });

  test("AC-12: más descuento adicional nunca sube el total", () => {
    forAll((r) => {
      const catalog = randomCatalog(r);
      const { input, priced } = randomLine(r, catalog);
      const more = int(r, input.extraDiscountBp ?? 0, priced.maxExtraDiscountBp);
      const r2 = priceLine(catalog, { ...input, extraDiscountBp: more });
      expect(r2.totalCents).toBeLessThanOrEqual(priced.totalCents);
    });
  });

  test("AC-12: mismo input → mismo output, sin mutar catálogo ni entrada", () => {
    forAll((r) => {
      const catalog = randomCatalog(r);
      const { input, priced } = randomLine(r, catalog);
      const catalogCopy = structuredClone(catalog);
      const inputCopy = structuredClone(input);
      expect(priceLine(catalog, input)).toEqual(priced);
      expect(priceLine(structuredClone(catalog), structuredClone(input))).toEqual(priced);
      expect(catalog).toEqual(catalogCopy);
      expect(input).toEqual(inputCopy);
    });
  });

  // Hallazgo (BR-10, [[PENDIENTE: P-18]]): el neto estándar se redondea half-up (BR-06.1), así que con
  // estándar = máximo la línea puede quedar < ½ centavo por componente y pieza bajo lista × (1 − máximo).
  test("AC-12: con estándar = máximo el redondeo del neto estándar puede pasar el máximo por < ½ centavo", () => {
    const catalog: Catalog = {
      ...demoCatalog,
      discountGroups: demoCatalog.discountGroups.map((g) =>
        g.id === "dg-accessory" ? { ...g, standardBp: 3000, maxBp: 3000 } : g,
      ),
      products: demoCatalog.products.map((p) =>
        p.id === "fixed-demo" ? { ...p, listPriceCents: 13 } : p,
      ),
    };
    // 0.13 × 0.70 = 0.091 → 0.09 (descuento efectivo 30.77 % > 30 %); el adicional queda en 0.
    const r = priceLine(catalog, { productId: "fixed-demo", quantity: 3 });
    expect(r.maxExtraDiscountBp).toBe(0);
    expect(r.extraDiscountCents).toBe(0);
    expect(r.totalCents).toBe(27);
    expect(r.totalCents * 10_000).toBeLessThan(13 * 3 * 7_000);
    expect((13 * 3 * 7_000 - r.totalCents * 10_000) * 2).toBeLessThan(3 * 10_000); // < ½ ¢ por pieza
  });
});
