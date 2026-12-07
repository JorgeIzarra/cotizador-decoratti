// AC-12: propiedades del motor de precios (priceLine) con fast-check (semilla fija, 500 casos).
// Un fallo se reduce (shrinking) y el mensaje trae el contraejemplo: grupos, precios y la línea.
// Catálogo fixture [DEMO] con grupos y precios aleatorios: ningún valor corresponde a la lista real.
import { describe, expect, test } from "bun:test";
import fc from "fast-check";
import {
  type Catalog,
  type DiscountGroup,
  type LineInput,
  type PricedLine,
  PricingError,
  type Product,
  priceLine,
} from "../../src/domain/pricing";
import { demoCatalog } from "../fixtures/catalog";

const params = { seed: 20261206, numRuns: 500 };

// ── Catálogo: grupos de descuento y, a veces, listas de 1–50 centavos ──────────────────────────
type Group = Pick<DiscountGroup, "standardBp" | "maxBp">;
const bp = fc.integer({ min: 0, max: 10_000 });
const groupArb: fc.Arbitrary<Group> = fc.oneof(
  fc.tuple(bp, bp).map(([a, b]) => ({ standardBp: Math.min(a, b), maxBp: Math.max(a, b) })),
  bp.map((b) => ({ standardBp: b, maxBp: b })), // estándar = máximo
  bp.map((b) => ({ standardBp: b, maxBp: 10_000 })), // máximo 100 %
  fc.constant({ standardBp: 10_000, maxBp: 10_000 }), // estándar 100 %
  fc.constant({ standardBp: 0, maxBp: 0 }),
);
const catalogArb = fc.record({
  groups: fc.array(groupArb, {
    minLength: demoCatalog.discountGroups.length,
    maxLength: demoCatalog.discountGroups.length,
  }),
  /** Si viene, todas las listas bajan a 1–50 centavos (las tablas siguen crecientes). */
  smallCents: fc.option(fc.integer({ min: 1, max: 50 }), { nil: undefined }),
});
type CatalogSpec = { groups: Group[]; smallCents?: number | undefined };

const buildCatalog = ({ groups, smallCents: c }: CatalogSpec): Catalog => ({
  ...demoCatalog,
  discountGroups: demoCatalog.discountGroups.map((g, i) => ({ ...g, ...groups[i] })),
  products:
    c === undefined
      ? demoCatalog.products
      : demoCatalog.products.map((p) => ({
          ...p,
          ...(p.listPriceCents === undefined ? {} : { listPriceCents: c }),
          ...(p.pricePerM2Cents === undefined ? {} : { pricePerM2Cents: c }),
        })),
  priceGrids:
    c === undefined
      ? demoCatalog.priceGrids
      : Object.fromEntries(
          Object.entries(demoCatalog.priceGrids).map(([id, g]) => {
            const top = Math.max(1, ...g.cells.flat().map((x) => x ?? 0));
            // floor(celda × c / mayor) es monótona: la tabla sigue creciente.
            const cells = g.cells.map((row) =>
              row.map((x) => (x === null ? null : Math.max(1, Math.floor((x * c) / top)))),
            );
            return [id, { ...g, cells }];
          }),
        ),
  accessories:
    c === undefined
      ? demoCatalog.accessories
      : demoCatalog.accessories.map((a, i) => ({ ...a, listPriceCents: c + i })),
});

// ── Línea: medidas dentro de la tabla, cantidades chicas o grandes, accesorios aplicables ───────
const maxCm = (product: Product, axis: "widths" | "heights") => {
  const own = demoCatalog.priceGrids[product.id];
  const grid = own?.derivedFrom ? demoCatalog.priceGrids[own.derivedFrom] : own;
  if (!grid) throw new Error(`sin tabla ${product.id}`);
  const top = Math.max(...grid[axis]);
  return grid.unit === "inch" ? Math.floor((top * 254) / 100) : top;
};
/** Medida en la tabla; la mitad de las veces en el borde de una columna/fila (exacta o ±1 cm). */
const measureArb = (product: Product, axis: "widths" | "heights") => {
  const own = demoCatalog.priceGrids[product.id];
  const grid = own?.derivedFrom ? demoCatalog.priceGrids[own.derivedFrom] : own;
  if (!grid) throw new Error(`sin tabla ${product.id}`);
  const max = maxCm(product, axis);
  const edges = grid[axis]
    .flatMap((v) => {
      const lo = grid.unit === "inch" ? Math.floor((v * 254) / 100) : v;
      return [lo - 1, lo, lo + 1, lo + 2];
    })
    .filter((cm) => cm >= 1 && cm <= max);
  return fc.oneof(fc.integer({ min: 1, max }), fc.constantFrom(...edges));
};
const applicable = (product: Product) =>
  demoCatalog.accessories.filter(
    (a) => a.active && a.pricing === "fixed" && a.appliesTo === product.category,
  );
const isMotor = (id: string) =>
  demoCatalog.accessories.some(
    (a) => a.id === id && (a.kind === "motor" || a.kind === "awning_motor"),
  );

const inputArb: fc.Arbitrary<LineInput> = fc.constantFrom(...demoCatalog.products).chain((p) => {
  if (p.pricingModel === "per_m2") {
    const piece = fc.record({
      widthCm: fc.integer({ min: 1, max: 1_000 }),
      heightCm: fc.integer({ min: 1, max: 1_000 }),
    });
    return fc
      .array(piece, { minLength: 1, maxLength: 3 })
      .map((pieces) => ({ productId: p.id, pieces }));
  }
  const grid = p.pricingModel === "grid";
  return fc
    .record({
      quantity: fc.oneof(fc.integer({ min: 1, max: 5 }), fc.integer({ min: 100, max: 1_000 })),
      widthCm: grid ? measureArb(p, "widths") : fc.integer({ min: 1, max: 300 }),
      heightCm: grid ? measureArb(p, "heights") : fc.integer({ min: 1, max: 300 }),
      accessoryIds: fc.subarray(applicable(p).map((a) => a.id)),
      motorized: fc.boolean(),
      valance: fc.boolean(),
      twoWay: fc.boolean(),
    })
    .map(({ motorized, valance, twoWay, accessoryIds, ...rest }) => {
      const input: LineInput = { productId: p.id, ...rest, accessoryIds };
      // Motorizado exige un motor elegido (BR-06.6); si el subconjunto no trae uno, se agrega.
      const motor = applicable(p).find((a) => isMotor(a.id));
      if (motorized && grid && motor) {
        input.motorized = true;
        if (!accessoryIds.some(isMotor)) input.accessoryIds = [...accessoryIds, motor.id];
      }
      if (valance && p.category === "roller" && rest.widthCm <= 137) input.valance = true;
      if (twoWay && p.category === "curtain") input.twoWay = true;
      return input;
    });
});

/** Descuento adicional: el tope de la línea o una fracción (en bp del tope) de él. */
const extraArb = fc.oneof(fc.constant("max" as const), bp);
const lineArb = fc.record({ spec: catalogArb, input: inputArb, extra: extraArb });

/** Precio o null si la celda no es fabricable; cualquier otro error es un fallo. */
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

/** Arma el catálogo y calcula la línea con el adicional pedido; null si la medida no tiene precio. */
const priced = ({
  spec,
  input,
  extra,
}: {
  spec: CatalogSpec;
  input: LineInput;
  extra: "max" | number;
}) => {
  const catalog = buildCatalog(spec);
  const atZero = tryPrice(catalog, input);
  if (!atZero) return null;
  const max = atZero.maxExtraDiscountBp;
  const extraDiscountBp = extra === "max" ? max : Math.floor((max * extra) / 10_000);
  const withExtra = { ...input, extraDiscountBp };
  return { catalog, input: withExtra, priced: priceLine(catalog, withExtra) };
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
const groupsOf = (catalog: Catalog, line: PricedLine) =>
  line.components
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

/** Escala de la línea: lista_i × escala / 100 = importe de lista (piezas × 100, o m² × 100). */
const scaleOf = (input: LineInput, line: PricedLine) =>
  line.unit === "m2" ? line.quantity : piecesOf(input) * 100;

/** Σ lista_i × (1 − máximo_i) de la línea, × 10⁶ para quedar en enteros (BR-06.3). */
const listAtMaxScaled = (catalog: Catalog, input: LineInput, line: PricedLine) =>
  groupsOf(catalog, line).reduce(
    (sum, { component, group }) =>
      sum + component.listCents * scaleOf(input, line) * (10_000 - group.maxBp),
    0,
  );

const forAllLines = (check: (c: NonNullable<ReturnType<typeof priced>>) => void) =>
  fc.assert(
    fc.property(lineArb, (args) => {
      const c = priced(args);
      if (c) check(c); // celda no fabricable: no hay precio que revisar
    }),
    params,
  );

describe("AC-12: propiedades de priceLine", () => {
  test("AC-12: montos enteros y ≥ 0; total ≤ subtotal", () => {
    forAllLines(({ priced: line }) => {
      const amounts = [
        line.totalCents,
        line.subtotalCents,
        line.unitPriceCents,
        line.extraDiscountCents,
        ...line.components.flatMap((c) => [c.listCents, c.netCents]),
      ];
      for (const a of amounts) {
        expect(Number.isSafeInteger(a)).toBe(true);
        expect(a).toBeGreaterThanOrEqual(0);
      }
      expect(line.totalCents).toBeLessThanOrEqual(line.subtotalCents);
    });
  });

  test("AC-12: el tope del adicional cumple (1 − estándar)(1 − adicional) ≥ (1 − máximo) en cada grupo", () => {
    forAllLines(({ catalog, input, priced: line }) => {
      expect(line.extraDiscountBp).toBeLessThanOrEqual(line.maxExtraDiscountBp);
      for (const { component, group: g } of groupsOf(catalog, line)) {
        expect(component.standardBp).toBe(g.standardBp);
        if (g.standardBp === 10_000) continue;
        const keep = (10_000 - g.standardBp) * (10_000 - line.maxExtraDiscountBp);
        expect(keep).toBeGreaterThanOrEqual((10_000 - g.maxBp) * 10_000);
      }
      // Y es el mayor: 1 bp más lo rechaza.
      if (line.maxExtraDiscountBp < 10_000) {
        expect(() =>
          priceLine(catalog, { ...input, extraDiscountBp: line.maxExtraDiscountBp + 1 }),
        ).toThrow(PricingError);
      }
    });
  });

  // BR-10 (decisión de Jorge 2026-12-06, P-18): el máximo limita solo el adicional; el neto estándar
  // se redondea half-up (BR-06.1), así que la propiedad se mide sobre el neto redondeado.
  test("AC-12: el adicional nunca pasa el máximo; el redondeo del neto estándar tiene desvío acotado", () => {
    forAllLines(({ catalog, input, priced: line }) => {
      const svc = serviceTotal(catalog, input);
      const discounted = (line.totalCents - svc) * 1_000_000;
      const base = (line.subtotalCents - svc) * 1_000_000;
      const bound = listAtMaxScaled(catalog, input, line);
      expect(discounted).toBeLessThanOrEqual(base);
      // Con adicional, la línea queda ≥ lista × (1 − máximo); sin él, en el neto redondeado.
      if (line.extraDiscountCents > 0) expect(discounted).toBeGreaterThanOrEqual(bound);
      else expect(discounted).toBe(base);
      // Desvío del neto estándar: ½ ¢ por componente y pieza; per_m2: ½ ¢ por m² y componente + ½ ¢ de la línea.
      const components = groupsOf(catalog, line).length;
      const halfCents = components * scaleOf(input, line) + (line.unit === "m2" ? 100 : 0);
      expect(2 * (bound - discounted)).toBeLessThanOrEqual(halfCents * 10_000);
    });
  });

  test("AC-12: con los grupos y precios [DEMO] el descuento efectivo nunca supera el máximo", () => {
    fc.assert(
      fc.property(inputArb, extraArb, (input, extra) => {
        const c = priced({ spec: { groups: demoCatalog.discountGroups }, input, extra });
        if (!c) return;
        const discounted = c.priced.totalCents - serviceTotal(demoCatalog, c.input);
        expect(discounted * 1_000_000).toBeGreaterThanOrEqual(
          listAtMaxScaled(demoCatalog, c.input, c.priced),
        );
      }),
      params,
    );
  });

  test("AC-12: los servicios van a lista y el adicional no los toca (BR-05)", () => {
    forAllLines(({ catalog, input, priced: line }) => {
      const services = line.components.filter((c) => c.kind === "service");
      for (const s of services) {
        expect(s.standardBp).toBe(0);
        expect(s.netCents).toBe(s.listCents);
        expect<number | undefined>(s.listCents).toBe(
          catalog.installServices.find((x) => x.code === s.id)?.priceCents,
        );
      }
      const svc = serviceTotal(catalog, input);
      expect(services.length).toBe(svc > 0 ? 1 : 0);
      expect(line.extraDiscountCents).toBeLessThanOrEqual(line.subtotalCents - svc);
      const noExtra = priceLine(catalog, { ...input, extraDiscountBp: 0 });
      expect(noExtra.subtotalCents).toBe(line.subtotalCents);
      expect(noExtra.components).toEqual(line.components);
      expect(noExtra.totalCents - line.totalCents).toBe(line.extraDiscountCents);
    });
  });

  test("AC-12: una medida mayor nunca da un precio menor (ancho, alto, cantidad, piezas y m²)", () => {
    const growArb = fc.record({
      dw: fc.integer({ min: 0, max: 100 }),
      dh: fc.integer({ min: 0, max: 100 }),
      dq: fc.integer({ min: 0, max: 50 }),
      extraPiece: fc.option(
        fc.record({
          widthCm: fc.integer({ min: 1, max: 500 }),
          heightCm: fc.integer({ min: 1, max: 500 }),
        }),
        { nil: undefined },
      ),
    });
    fc.assert(
      fc.property(lineArb, growArb, (args, { dw, dh, dq, extraPiece }) => {
        const c = priced(args);
        if (!c) return;
        const { catalog, input, priced: line } = c;
        const bigger: LineInput = input.pieces
          ? {
              ...input,
              pieces: [
                ...input.pieces.map((p) => ({
                  widthCm: p.widthCm + dw,
                  heightCm: p.heightCm + dh,
                })),
                ...(extraPiece ? [extraPiece] : []),
              ],
            }
          : {
              ...input,
              widthCm: (input.widthCm ?? 0) + dw,
              heightCm: (input.heightCm ?? 0) + dh,
              quantity: (input.quantity ?? 1) + dq,
            };
        const big = tryPrice(catalog, bigger);
        if (!big) return; // fuera de la tabla o celda no fabricable
        expect(big.subtotalCents).toBeGreaterThanOrEqual(line.subtotalCents);
        expect(big.totalCents).toBeGreaterThanOrEqual(line.totalCents);
        if (!input.pieces) expect(big.unitPriceCents).toBeGreaterThanOrEqual(line.unitPriceCents);
      }),
      params,
    );
  });

  test("AC-12: más descuento adicional nunca sube el total", () => {
    fc.assert(
      fc.property(lineArb, bp, (args, more) => {
        const c = priced(args);
        if (!c) return;
        const from = c.priced.extraDiscountBp;
        const to = from + Math.floor(((c.priced.maxExtraDiscountBp - from) * more) / 10_000);
        const r2 = priceLine(c.catalog, { ...c.input, extraDiscountBp: to });
        expect(r2.totalCents).toBeLessThanOrEqual(c.priced.totalCents);
      }),
      params,
    );
  });

  test("AC-12: mismo input → mismo output, sin mutar catálogo ni entrada", () => {
    forAllLines(({ catalog, input, priced: line }) => {
      const catalogCopy = structuredClone(catalog);
      const inputCopy = structuredClone(input);
      expect(priceLine(catalog, input)).toEqual(line);
      expect(priceLine(structuredClone(catalog), structuredClone(input))).toEqual(line);
      expect(catalog).toEqual(catalogCopy);
      expect(input).toEqual(inputCopy);
    });
  });

  test("AC-12: el precio de lista es la celda del menor ancho y alto ≥ la medida (búsqueda independiente)", () => {
    forAllLines(({ catalog, input, priced: line }) => {
      const product = catalog.products.find((p) => p.id === input.productId);
      if (product?.pricingModel !== "grid") return;
      const own = catalog.priceGrids[product.id];
      const grid = own?.derivedFrom ? catalog.priceGrids[own.derivedFrom] : own;
      if (!own || !grid) throw new Error(`sin tabla ${product.id}`);
      // Índice = cuántos valores quedan por debajo de la medida (en mm para no usar decimales).
      const below = (values: number[], cm: number) =>
        values.filter((v) => (grid.unit === "inch" ? v * 254 : v * 100) < cm * 100).length;
      const cell =
        grid.cells[below(grid.heights, input.heightCm ?? 0)]?.[
          below(grid.widths, input.widthCm ?? 0)
        ];
      if (cell == null) throw new Error("debió lanzar MEASURE_NOT_AVAILABLE");
      const markup = own.derivedFrom
        ? Math.floor((2 * cell * (own.derivedMarkupBp ?? 0) + 10_000) / 20_000)
        : 0;
      expect(line.components[0]?.listCents).toBe(cell + markup);
    });
  });

  test("AC-12: entradas inválidas lanzan el PricingError que corresponde", () => {
    const badCm = fc.oneof(
      fc.integer({ max: 0 }),
      fc.double({ min: 0.01, max: 500, noInteger: true }),
      fc.constantFrom(Number.NaN, Number.POSITIVE_INFINITY),
    );
    const badBp = fc.oneof(
      fc.integer({ max: -1 }),
      fc.integer({ min: 10_001 }),
      fc.double({ min: 0.01, max: 9_999, noInteger: true }),
    );
    const code = (fn: () => unknown) => {
      try {
        fn();
      } catch (e) {
        if (e instanceof PricingError) return e.code;
        throw e;
      }
      return "sin error";
    };
    fc.assert(
      fc.property(lineArb, badCm, badBp, fc.integer({ max: 0 }), (args, cm, extra, qty) => {
        const c = priced(args);
        if (!c) return;
        const { catalog, input, priced: line } = c;
        const bad: LineInput = input.pieces
          ? { ...input, pieces: [{ widthCm: cm, heightCm: 100 }] }
          : { ...input, widthCm: cm };
        // grid/per_m2 validan la medida; el producto fijo no la usa (salvo con cenefa).
        if (catalog.products.find((p) => p.id === input.productId)?.pricingModel !== "fixed")
          expect(code(() => priceLine(catalog, bad))).toBe("INVALID_MEASURE");
        expect(code(() => priceLine(catalog, { ...input, extraDiscountBp: extra }))).toBe(
          "INVALID_DISCOUNT",
        );
        if (!input.pieces)
          expect(code(() => priceLine(catalog, { ...input, quantity: qty }))).toBe(
            "INVALID_QUANTITY",
          );
        if (line.maxExtraDiscountBp < 10_000) {
          try {
            priceLine(catalog, { ...input, extraDiscountBp: 10_000 });
            throw new Error("sin error");
          } catch (e) {
            expect(e).toBeInstanceOf(PricingError);
            expect((e as PricingError).code).toBe("DISCOUNT_ABOVE_MAX");
            expect((e as PricingError).maxAllowedBp).toBe(line.maxExtraDiscountBp);
          }
        }
      }),
      params,
    );
  });

  // BR-10, decisión de Jorge (2026-12-06, P-18): el máximo del grupo limita el descuento adicional;
  // el neto estándar se redondea half-up según BR-06.1. Con estándar = máximo esa diferencia de
  // redondeo queda aceptada y el adicional permitido es 0. Estas pruebas fijan ese comportamiento.
  const sameStdMax = (groupId: string, productId: string, patch: Partial<Product>): Catalog => ({
    ...demoCatalog,
    discountGroups: demoCatalog.discountGroups.map((g) =>
      g.id === groupId ? { ...g, standardBp: 3000, maxBp: 3000 } : g,
    ),
    products: demoCatalog.products.map((p) => (p.id === productId ? { ...p, ...patch } : p)),
  });

  test("AC-12: estándar = máximo, por pieza: adicional 0 y neto half-up (BR-06.1), diferencia < ½ ¢ por pieza aceptada", () => {
    const catalog = sameStdMax("dg-accessory", "fixed-demo", { listPriceCents: 13 });
    // 0.13 × 0.70 = 0.091 → 0.09 por BR-06.1 (30.77 % sobre la lista: diferencia de redondeo aceptada).
    const r = priceLine(catalog, { productId: "fixed-demo", quantity: 3 });
    expect(r.maxExtraDiscountBp).toBe(0);
    expect(r.extraDiscountCents).toBe(0);
    expect(r.totalCents).toBe(27);
    expect(r.totalCents * 10_000).toBeLessThan(13 * 3 * 7_000);
    expect((13 * 3 * 7_000 - r.totalCents * 10_000) * 2).toBeLessThan(3 * 10_000); // < ½ ¢ por pieza
  });

  test("AC-12: estándar = máximo, per_m2: adicional 0 y neto/m² half-up (BR-06.1), diferencia ≤ ½ ¢ por m² aceptada", () => {
    const catalog = sameStdMax("dg-mesh", "mesh-demo", {});
    // malla [DEMO] 12.33/m², 100 m²: neto/m² 8.631 → 8.63; 863.00 contra 863.10 a lista × 0.70.
    // La diferencia crece con el área: ½ ¢ por m² y componente (aceptada, BR-10).
    const r = priceLine(catalog, {
      productId: "mesh-demo",
      pieces: [{ widthCm: 1_000, heightCm: 1_000 }],
    });
    expect(r.quantity).toBe(10_000);
    expect(r.unitPriceCents).toBe(863);
    expect(r.maxExtraDiscountBp).toBe(0);
    expect(r.extraDiscountCents).toBe(0);
    expect(r.totalCents).toBe(86_300);
    expect(1233 * 100 * 7_000 - r.totalCents * 10_000).toBe(10 * 10_000); // 10 centavos
  });
});
