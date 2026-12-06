// BR-08..BR-10: totales de la cotización (zona, visitas, ITBMS). Valores [DEMO].
import { describe, expect, test } from "bun:test";
import { itbmsCents, PricingError, type QuoteAmounts, quoteTotals } from "../../src/domain/pricing";

const settings = { itbmsBp: 700, visitPriceCents: 1500 }; // [DEMO] 7 %, visita $15

describe("ITBMS (BR-08, BR-10)", () => {
  test("AC-10: ITBMS = round(7 % × subtotal) al centavo half-up", () => {
    expect(itbmsCents(10_000, 700)).toBe(700); // 100.00 → 7.00
    expect(itbmsCents(12_345, 700)).toBe(864); // 8.6415 → 8.64
    expect(itbmsCents(5_050, 700)).toBe(354); // 3.535 → 3.54
    expect(itbmsCents(0, 700)).toBe(0);
  });
});

describe("totales de la cotización (BR-08, BR-09)", () => {
  test("AC-10: total = subtotal + ITBMS, sumando los totales de línea", () => {
    const t = quoteTotals([{ totalCents: 10_000 }, { totalCents: 2_345 }], {
      ...settings,
      zoneSurchargeCents: 0,
      extraVisits: 0,
    });
    expect(t).toEqual({
      linesTotalCents: 12_345,
      zoneSurchargeCents: 0,
      visitsCents: 0,
      subtotalCents: 12_345,
      itbmsCents: 864,
      totalCents: 13_209,
    });
  });

  test("AC-11: el recargo de zona se suma una vez por cotización y las visitas extra a precio de visita", () => {
    const lines = [{ totalCents: 5_000 }, { totalCents: 3_000 }, { totalCents: 2_000 }];
    const t = quoteTotals(lines, { ...settings, zoneSurchargeCents: 2_500, extraVisits: 2 });
    expect(t.zoneSurchargeCents).toBe(2_500); // una vez, no por línea
    expect(t.visitsCents).toBe(3_000); // 2 × 15.00; la primera visita no se cobra
    expect(t.subtotalCents).toBe(10_000 + 2_500 + 3_000);
    expect(t.itbmsCents).toBe(1_085);
    expect(t.totalCents).toBe(15_500 + 1_085);
  });

  test("AC-11: sin visitas extra (solo la primera, gratis) no se cobra visita", () => {
    const t = quoteTotals([{ totalCents: 1_000 }], {
      ...settings,
      zoneSurchargeCents: 0,
      extraVisits: 0,
    });
    expect(t.visitsCents).toBe(0);
  });

  test("cotización sin líneas: solo zona y visitas", () => {
    const t = quoteTotals([], { ...settings, zoneSurchargeCents: 500, extraVisits: 1 });
    expect(t.linesTotalCents).toBe(0);
    expect(t.subtotalCents).toBe(2_000);
    expect(t.totalCents).toBe(2_140);
  });

  test("visitas extra negativas o no enteras → INVALID_QUANTITY", () => {
    for (const extraVisits of [-1, 1.5, Number.NaN]) {
      expect(() => quoteTotals([], { ...settings, zoneSurchargeCents: 0, extraVisits })).toThrow(
        PricingError,
      );
    }
  });

  // Datos inválidos de catálogo/ajustes → Error genérico (500), nunca PricingError (4xx del usuario).
  const notPricingError = (fn: () => unknown) => {
    try {
      fn();
    } catch (e) {
      expect(e).toBeInstanceOf(Error);
      expect(e).not.toBeInstanceOf(PricingError);
      return;
    }
    throw new Error("no lanzó");
  };
  const ok = { ...settings, zoneSurchargeCents: 0, extraVisits: 0 };

  test("ajustes o montos negativos o no enteros se rechazan sin PricingError", () => {
    notPricingError(() => quoteTotals([], { ...ok, zoneSurchargeCents: -1 }));
    notPricingError(() => quoteTotals([], { ...ok, visitPriceCents: 1.5 }));
    notPricingError(() => quoteTotals([], { ...ok, itbmsBp: -700 }));
    notPricingError(() => quoteTotals([], { ...ok, itbmsBp: 7.5 }));
    notPricingError(() => quoteTotals([{ totalCents: -1 }], ok));
    notPricingError(() => quoteTotals([{ totalCents: 1.5 }], ok));
  });

  test("ITBMS de los ajustes: 0 % no cobra y más de 100 % se rechaza", () => {
    const amounts: QuoteAmounts = quoteTotals([{ totalCents: 10_000 }], { ...ok, itbmsBp: 0 });
    expect(amounts.itbmsCents).toBe(0);
    expect(amounts.totalCents).toBe(10_000);
    expect(quoteTotals([{ totalCents: 100 }], { ...ok, itbmsBp: 10_000 }).itbmsCents).toBe(100);
    notPricingError(() => quoteTotals([], { ...ok, itbmsBp: 10_001 }));
  });

  test("subtotal y total caben en las columnas int4 de quotes", () => {
    const max = 2_147_483_647;
    // Exactamente en el tope sin ITBMS pasa; un centavo más (líneas, zona o visitas) se rechaza.
    expect(quoteTotals([{ totalCents: max }], { ...ok, itbmsBp: 0 }).totalCents).toBe(max);
    notPricingError(() => quoteTotals([{ totalCents: max }, { totalCents: 1 }], ok));
    notPricingError(() => quoteTotals([{ totalCents: max }], { ...ok, zoneSurchargeCents: 1 }));
    notPricingError(() =>
      quoteTotals([], { ...ok, visitPriceCents: 1_073_741_824, extraVisits: 2 }),
    );
    // El ITBMS empuja el total por encima del tope.
    notPricingError(() => quoteTotals([{ totalCents: max - 100 }], ok));
  });
});
