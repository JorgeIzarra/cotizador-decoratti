import { describe, expect, test } from "bun:test";
import {
  fixedPrice,
  gridListPrice,
  PricingError,
  perM2Price,
  roundHalfUp,
} from "../../src/domain/pricing";
import { demoCatalog } from "../fixtures/catalog";

const grids = demoCatalog.priceGrids;
const product = (id: string) => {
  const p = demoCatalog.products.find((x) => x.id === id);
  if (!p) throw new Error(`fixture sin producto ${id}`);
  return p;
};
const accessory = (id: string) => {
  const a = demoCatalog.accessories.find((x) => x.id === id);
  if (!a) throw new Error(`fixture sin accesorio ${id}`);
  return a;
};
const errorCode = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    if (e instanceof PricingError) return e.code;
    throw e;
  }
  return "no error";
};

describe("roundHalfUp (BR-10)", () => {
  test("redondea al entero más cercano y .5 hacia arriba", () => {
    expect(roundHalfUp(4, 10)).toBe(0);
    expect(roundHalfUp(5, 10)).toBe(1);
    expect(roundHalfUp(15, 10)).toBe(2);
    expect(roundHalfUp(25, 10)).toBe(3);
    expect(roundHalfUp(289755, 100)).toBe(2898);
    expect(roundHalfUp(0, 7)).toBe(0);
  });
});

describe("modelo grid (BR-02)", () => {
  test("AC-01: medida exacta de columna y fila da el precio de esa celda", () => {
    // 127 cm = 50" exactos; 254 cm = 100" exactos
    expect(gridListPrice(grids, "roller-demo", 127, 254)).toBe(9000);
  });

  test('AC-02: medida entre columnas usa la siguiente mayor (139 cm = 54.7" → 55")', () => {
    // 150 cm = 59.06" → fila 60"
    expect(gridListPrice(grids, "roller-demo", 139, 150)).toBe(7800);
  });

  test("AC-02: 1 cm por encima de una columna exacta salta a la siguiente", () => {
    // 128 cm = 50.39" → 55"
    expect(gridListPrice(grids, "roller-demo", 128, 254)).toBe(9750);
  });

  test("AC-02: medida menor a la primera columna usa la primera", () => {
    expect(gridListPrice(grids, "roller-demo", 10, 10)).toBe(4000);
  });

  test("AC-03: el máximo de la tabla aún tiene precio", () => {
    // 152 cm = 59.84" → 60" (última columna); 182 cm = 71.65" → 72"
    expect(gridListPrice(grids, "roller-demo", 152, 182)).toBe(9100);
  });

  test("AC-03: ancho mayor al máximo de la tabla → MEASURE_OUT_OF_RANGE", () => {
    // 153 cm = 60.24" > 60"
    expect(errorCode(() => gridListPrice(grids, "roller-demo", 153, 100))).toBe(
      "MEASURE_OUT_OF_RANGE",
    );
  });

  test("AC-03: alto mayor al máximo de la tabla → MEASURE_OUT_OF_RANGE", () => {
    // 255 cm = 100.39" > 100"
    expect(errorCode(() => gridListPrice(grids, "roller-demo", 100, 255))).toBe(
      "MEASURE_OUT_OF_RANGE",
    );
  });

  test("AC-03: celda vacía → MEASURE_NOT_AVAILABLE", () => {
    expect(errorCode(() => gridListPrice(grids, "roller-demo", 150, 254))).toBe(
      "MEASURE_NOT_AVAILABLE",
    );
  });

  test("tabla en metros (toldos) compara en cm", () => {
    expect(gridListPrice(grids, "awning-demo", 200, 150)).toBe(30000);
    expect(gridListPrice(grids, "awning-demo", 201, 151)).toBe(46000);
    expect(errorCode(() => gridListPrice(grids, "awning-demo", 401, 150))).toBe(
      "MEASURE_OUT_OF_RANGE",
    );
  });

  test("producto sin tabla es un error de catálogo", () => {
    expect(() => gridListPrice(grids, "film-demo", 100, 100)).toThrow("film-demo");
  });
});

describe("Ripple Fold (BR-02, tabla derivada)", () => {
  test("AC-08: Ripple Fold = celda Hotelero + recargo, redondeado al centavo half-up", () => {
    // 150 cm → 60"; 243 cm → 96" ; Hotelero 100.10 + 15 % (15.015 → 15.02) = 115.12
    expect(gridListPrice(grids, "curtain-hotelero-demo", 150, 243)).toBe(10010);
    expect(gridListPrice(grids, "curtain-ripple-demo", 150, 243)).toBe(11512);
  });

  test("AC-08: Ripple Fold hereda los errores de la tabla Hotelero", () => {
    expect(errorCode(() => gridListPrice(grids, "curtain-ripple-demo", 203, 274))).toBe(
      "MEASURE_NOT_AVAILABLE",
    );
  });

  // La suma a la línea (BR-07) queda para el issue de accesorios e instalación.
  test("AC-08 (parcial): el riel dos vías tiene cargo fijo", () => {
    expect(fixedPrice(accessory("two-way-demo"))).toBe(4500);
  });

  test("tabla derivada con base inexistente es un error de catálogo", () => {
    const broken = {
      x: { ...grids["curtain-ripple-demo"], productId: "x", derivedFrom: "nope" },
    } as typeof grids;
    expect(() => gridListPrice(broken, "x", 100, 100)).toThrow("nope");
  });
});

describe("modelo per_m2 (BR-03)", () => {
  test("AC-07: papel solar de 50 × 60 cm se cobra 1.00 m²", () => {
    expect(perM2Price(product("film-demo"), 50, 60)).toEqual({
      areaCm2: 3000,
      chargedAreaCm2: 10000,
      quantityHundredthsM2: 100,
      amountCents: 2500,
    });
  });

  test("AC-07: área igual al mínimo se cobra tal cual", () => {
    expect(perM2Price(product("film-demo"), 100, 100).quantityHundredthsM2).toBe(100);
  });

  test("AC-07: malla de 2.35 m² → cantidad 2.35 e importe 2.35 × precio/m² al centavo", () => {
    // 2.35 × 12.33 = 28.9755 → 28.98
    const r = perM2Price(product("mesh-demo"), 235, 100);
    expect(r.quantityHundredthsM2).toBe(235);
    expect(r.amountCents).toBe(2898);
  });

  test("AC-07: la cantidad en m² redondea half-up a 0.01", () => {
    // 201 × 50 = 10050 cm² = 1.005 m² → 1.01 ; 773 × 13 = 10049 cm² → 1.00
    expect(perM2Price(product("mesh-demo"), 201, 50).quantityHundredthsM2).toBe(101);
    expect(perM2Price(product("mesh-demo"), 773, 13).quantityHundredthsM2).toBe(100);
  });

  test("producto per_m2 sin precio por m² es un error de catálogo", () => {
    expect(() => perM2Price(product("roller-demo"), 100, 100)).toThrow("roller-demo");
  });
});

describe("modelo fixed (BR-04)", () => {
  test("accesorio fijo devuelve su precio de lista", () => {
    expect(fixedPrice(accessory("two-way-demo"))).toBe(4500);
  });

  test("accesorio por tramo o por metro no se cobra como fijo", () => {
    expect(() => fixedPrice(accessory("valance-48-demo"))).toThrow("tier_by_width");
  });
});

describe("medidas inválidas (frontera de confianza)", () => {
  const invalid = [0, -1, 100.5, Number.NaN, Number.POSITIVE_INFINITY];

  test.each(invalid)("grid rechaza ancho o alto %p con INVALID_MEASURE", (bad) => {
    expect(errorCode(() => gridListPrice(grids, "roller-demo", bad, 100))).toBe("INVALID_MEASURE");
    expect(errorCode(() => gridListPrice(grids, "roller-demo", 100, bad))).toBe("INVALID_MEASURE");
  });

  test.each(invalid)("Ripple Fold rechaza medida %p con INVALID_MEASURE", (bad) => {
    expect(errorCode(() => gridListPrice(grids, "curtain-ripple-demo", bad, 100))).toBe(
      "INVALID_MEASURE",
    );
  });

  test.each(invalid)("per_m2 rechaza ancho o alto %p con INVALID_MEASURE", (bad) => {
    expect(errorCode(() => perM2Price(product("film-demo"), bad, 100))).toBe("INVALID_MEASURE");
    expect(errorCode(() => perM2Price(product("film-demo"), 100, bad))).toBe("INVALID_MEASURE");
  });

  test("1 cm es la medida válida mínima", () => {
    expect(gridListPrice(grids, "roller-demo", 1, 1)).toBe(4000);
    expect(perM2Price(product("film-demo"), 1, 1).quantityHundredthsM2).toBe(100);
  });
});
