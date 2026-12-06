// BR-05..BR-07: neto por componente, accesorios, instalación y descuento adicional con tope.
// Catálogo fixture [DEMO]: ningún valor corresponde a la lista real.
import { describe, expect, test } from "bun:test";
import {
  type Catalog,
  type LineInput,
  netCents,
  PricingError,
  priceLine,
} from "../../src/domain/pricing";
import { demoCatalog } from "../fixtures/catalog";

const line = (input: LineInput, catalog: Catalog = demoCatalog) => priceLine(catalog, input);
const pricingError = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    if (e instanceof PricingError) return e;
    throw e;
  }
  throw new Error("no lanzó PricingError");
};
// roller-demo 127 × 254 cm = 50" × 100" → lista 90.00
const roller = { productId: "roller-demo", widthCm: 127, heightCm: 254 };

describe("precio neto por componente (BR-06.1)", () => {
  test("AC-04: neto = lista × (1 − estándar), al centavo half-up", () => {
    expect(netCents(9000, 4000)).toBe(5400);
    expect(netCents(15, 3000)).toBe(11); // 10.5 → 11
    expect(netCents(1233, 1000)).toBe(1110); // 1109.7 → 1110
    expect(netCents(11512, 3000)).toBe(8058); // 8058.4 → 8058
    expect(netCents(9000, 0)).toBe(9000);
    expect(netCents(9000, 10_000)).toBe(0);
  });

  test("AC-04: cada componente de la línea usa el estándar de su grupo", () => {
    const r = line({ ...roller, valance: true, accessoryIds: ["motor-demo"], motorized: true });
    expect(r.components).toEqual([
      { kind: "product", id: "roller-demo", listCents: 9000, standardBp: 4000, netCents: 5400 },
      // 127 cm > 122 (48") → tramo 54" (137 cm)
      {
        kind: "accessory",
        id: "valance-54-demo",
        listCents: 3300,
        standardBp: 2000,
        netCents: 2640,
      },
      { kind: "accessory", id: "motor-demo", listCents: 15000, standardBp: 2000, netCents: 12000 },
      { kind: "service", id: "roller_motor", listCents: 2500, standardBp: 0, netCents: 2500 },
    ]);
    expect(r.unitPriceCents).toBe(22540);
  });

  test("AC-04: per_m2 aplica el estándar al precio por m² y luego multiplica por los m²", () => {
    // malla 5.35 m²: neto/m² 11.10 × 5.35 = 59.385 → 59.39 (no 65.97 × 0.9)
    const r = line({ productId: "mesh-demo", pieces: [{ widthCm: 535, heightCm: 100 }] });
    expect(r.unit).toBe("m2");
    expect(r.quantity).toBe(535);
    expect(r.unitPriceCents).toBe(1110);
    expect(r.subtotalCents).toBe(5939);
  });

  test("AC-04: producto fixed con cantidad", () => {
    const r = line({ productId: "fixed-demo", quantity: 3 });
    expect(r.unitPriceCents).toBe(1600);
    expect(r.subtotalCents).toBe(4800);
    expect(r.totalCents).toBe(4800);
  });
});

describe("accesorios (BR-04)", () => {
  test("AC-05: la cenefa usa el menor tramo ≥ ancho (borde exacto del tramo)", () => {
    const at = (widthCm: number) =>
      line({ ...roller, widthCm, valance: true }).components.find((c) => c.kind === "accessory");
    expect(at(122)?.id).toBe("valance-48-demo");
    expect(at(123)?.id).toBe("valance-54-demo");
    expect(at(137)?.id).toBe("valance-54-demo");
  });

  test("AC-05: ancho mayor al último tramo de cenefa → MEASURE_OUT_OF_RANGE", () => {
    // 138 cm cabe en la tabla del roller (55") pero no en ningún tramo de cenefa
    expect(pricingError(() => line({ ...roller, widthCm: 138, valance: true })).code).toBe(
      "MEASURE_OUT_OF_RANGE",
    );
  });

  test("AC-05: cenefa sin ancho válido → INVALID_MEASURE (no elige un tramo al azar)", () => {
    const noWidth = { productId: "fixed-demo", valance: true };
    expect(pricingError(() => line(noWidth)).code).toBe("INVALID_MEASURE");
  });

  test("AC-05: motorizado suma el motor elegido", () => {
    const r = line({ ...roller, motorized: true, accessoryIds: ["motor-demo"] });
    expect(r.components.map((c) => c.id)).toEqual(["roller-demo", "motor-demo", "roller_motor"]);
    expect(r.unitPriceCents).toBe(5400 + 12000 + 2500);
  });

  test("AC-08: cortina de dos vías suma el cargo fijo del riel (neto)", () => {
    // Ripple 115.12 × 0.7 = 80.58 ; riel 45.00 × 0.8 = 36.00 ; instalación 20.00
    const r = line({
      productId: "curtain-ripple-demo",
      widthCm: 150,
      heightCm: 243,
      twoWay: true,
    });
    expect(r.components.map((c) => [c.id, c.netCents])).toEqual([
      ["curtain-ripple-demo", 8058],
      ["two-way-demo", 3600],
      ["curtain_manual", 2000],
    ]);
    expect(r.unitPriceCents).toBe(13658);
  });

  test("accesorio inexistente o que no es fijo es un error de catálogo", () => {
    expect(() => line({ ...roller, accessoryIds: ["nope"] })).toThrow("nope");
    expect(() => line({ ...roller, accessoryIds: ["profile-demo"] })).toThrow("per_linear_m");
  });
});

describe("instalación (BR-05)", () => {
  test("AC-06: roller manual y motorizado usan su servicio", () => {
    expect(line(roller).components.at(-1)).toEqual({
      kind: "service",
      id: "roller_manual",
      listCents: 1500,
      standardBp: 0,
      netCents: 1500,
    });
    expect(line({ ...roller, motorized: true }).components.at(-1)?.id).toBe("roller_motor");
  });

  test("AC-06: cortina y toldo, manual y motorizado", () => {
    const curtain = { productId: "curtain-hotelero-demo", widthCm: 150, heightCm: 243 };
    expect(line(curtain).components.at(-1)?.id).toBe("curtain_manual");
    expect(line({ ...curtain, motorized: true }).components.at(-1)?.id).toBe("curtain_motor");
    const awning = { productId: "awning-demo", widthCm: 200, heightCm: 150 };
    expect(line(awning).components.at(-1)?.id).toBe("awning_manual");
    const motor = line({ ...awning, motorized: true });
    expect(motor.components.at(-1)?.id).toBe("awning_motor");
    expect(motor.unitPriceCents).toBe(30000 + 7500); // toldos con estándar 0 [DEMO]
  });

  test("AC-06: papel y mallas no suman instalación", () => {
    for (const productId of ["film-demo", "mesh-demo"]) {
      const r = line({ productId, pieces: [{ widthCm: 100, heightCm: 100 }] });
      expect(r.components.map((c) => c.kind)).toEqual(["product"]);
    }
  });

  test("AC-06: la instalación es por pieza (se multiplica por la cantidad)", () => {
    const r = line({ ...roller, quantity: 2 });
    expect(r.unitPriceCents).toBe(6900);
    expect(r.subtotalCents).toBe(13800);
  });

  test("servicio de instalación inexistente es un error de catálogo", () => {
    const broken = { ...demoCatalog, installServices: [] };
    expect(() => line(roller, broken)).toThrow("roller_manual");
  });
});

describe("descuento adicional con tope (BR-06.2–4)", () => {
  test("AC-09: sin descuento adicional el total es el subtotal", () => {
    const r = line(roller);
    expect(r.extraDiscountBp).toBe(0);
    expect(r.extraDiscountCents).toBe(0);
    expect(r.totalCents).toBe(6900);
  });

  test("AC-09: descuento exactamente en el tope se aplica sobre el neto y aparece en la línea", () => {
    // estándar 40 %, máximo 50 % → adicional máximo 16.66 % (1666 bp)
    const r = line({ ...roller, extraDiscountBp: 1666 });
    expect(r.maxExtraDiscountBp).toBe(1666);
    expect(r.extraDiscountBp).toBe(1666);
    expect(r.extraDiscountCents).toBe(1150); // 69.00 × 16.66 % = 11.4954 → 11.50
    expect(r.totalCents).toBe(5750);
  });

  test("AC-09: 1 bp por encima del tope → DISCOUNT_ABOVE_MAX con el máximo permitido", () => {
    const e = pricingError(() => line({ ...roller, extraDiscountBp: 1667 }));
    expect(e.code).toBe("DISCOUNT_ABOVE_MAX");
    expect(e.maxAllowedBp).toBe(1666);
  });

  test("AC-09: el tope de una línea con varios grupos es el menor de sus componentes", () => {
    // roller 1666 bp; cenefa y motor (accesorios 20 %/30 %) 1250 bp exactos
    const input = {
      ...roller,
      quantity: 2,
      motorized: true,
      valance: true,
      accessoryIds: ["motor-demo"],
    };
    const r = line({ ...input, extraDiscountBp: 1250 });
    expect(r.maxExtraDiscountBp).toBe(1250);
    expect(r.subtotalCents).toBe(45080);
    expect(r.extraDiscountCents).toBe(5635);
    expect(r.totalCents).toBe(39445);
    const e = pricingError(() => line({ ...input, extraDiscountBp: 1251 }));
    expect(e.code).toBe("DISCOUNT_ABOVE_MAX");
    expect(e.maxAllowedBp).toBe(1250);
  });

  test("AC-09: el descuento efectivo en el tope nunca supera el máximo del grupo", () => {
    for (const g of demoCatalog.discountGroups) {
      const product = demoCatalog.products.find((p) => p.discountGroupId === g.id);
      if (!product) continue;
      const max = line({
        productId: product.id,
        widthCm: 150,
        heightCm: 150,
        pieces: [{ widthCm: 100, heightCm: 100 }],
      }).maxExtraDiscountBp;
      // (1 − estándar)(1 − adicional) ≥ (1 − máximo), y con 1 bp más ya no
      expect((10_000 - g.standardBp) * (10_000 - max)).toBeGreaterThanOrEqual(
        (10_000 - g.maxBp) * 10_000,
      );
      expect((10_000 - g.standardBp) * (10_000 - max - 1)).toBeLessThan(
        (10_000 - g.maxBp) * 10_000,
      );
    }
  });

  test("AC-09: grupo con estándar del 100 % no divide entre cero", () => {
    const catalog = {
      ...demoCatalog,
      discountGroups: demoCatalog.discountGroups.map((g) =>
        g.id === "dg-awning" ? { ...g, standardBp: 10_000, maxBp: 10_000 } : g,
      ),
    };
    const r = line({ productId: "awning-demo", widthCm: 200, heightCm: 150 }, catalog);
    expect(r.maxExtraDiscountBp).toBe(10_000);
  });

  test.each([-1, 1.5, 10_001, Number.NaN])("descuento adicional %p → INVALID_DISCOUNT", (bad) => {
    expect(pricingError(() => line({ ...roller, extraDiscountBp: bad })).code).toBe(
      "INVALID_DISCOUNT",
    );
  });

  test.each([0, -1, 1.5])("cantidad %p → INVALID_QUANTITY", (bad) => {
    expect(pricingError(() => line({ ...roller, quantity: bad })).code).toBe("INVALID_QUANTITY");
  });

  test("producto o grupo inexistente es un error de catálogo", () => {
    expect(() => line({ productId: "nope" })).toThrow("nope");
    const noGroups = { ...demoCatalog, discountGroups: [] };
    expect(() => line(roller, noGroups)).toThrow("dg-roller");
  });
});
