// Pure pricing engine (BR-02..BR-04, BR-10). Integers only: cents, cm, cm², basis points.
import type { Accessory, PriceGrid, Product } from "./types";

export type * from "./types";

export type PricingErrorCode = "INVALID_MEASURE" | "MEASURE_OUT_OF_RANGE" | "MEASURE_NOT_AVAILABLE";

export class PricingError extends Error {
  constructor(readonly code: PricingErrorCode) {
    super(code);
    this.name = "PricingError";
  }
}

/** round(numerator / denominator) half-up, for non-negative integers (BR-10). */
export const roundHalfUp = (numerator: number, denominator: number): number =>
  Math.floor((2 * numerator + denominator) / (2 * denominator));

// Measures come from the user or the AI: whole cm ≥ 1 (data-model CHECK), else the integer math breaks.
const assertMeasures = (widthCm: number, heightCm: number): void => {
  for (const cm of [widthCm, heightCm]) {
    if (!Number.isSafeInteger(cm) || cm < 1) throw new PricingError("INVALID_MEASURE");
  }
};

// Smallest column/row ≥ measure (provisional P-16). Integer compare: cm×100 vs in×254, or cm vs cm.
const pickIndex = (values: number[], cm: number, unit: PriceGrid["unit"]): number => {
  const i =
    unit === "inch"
      ? values.findIndex((v) => v * 254 >= cm * 100)
      : values.findIndex((v) => v >= cm);
  if (i === -1) throw new PricingError("MEASURE_OUT_OF_RANGE");
  return i;
};

/** List price in cents for a `grid` product (BR-02), including derived grids (Ripple Fold). */
export function gridListPrice(
  grids: Record<string, PriceGrid>,
  productId: string,
  widthCm: number,
  heightCm: number,
): number {
  assertMeasures(widthCm, heightCm);
  const grid = grids[productId];
  if (!grid) throw new Error(`Sin tabla de precios para ${productId}`);
  if (grid.derivedFrom) {
    const base = gridListPrice(grids, grid.derivedFrom, widthCm, heightCm);
    return base + roundHalfUp(base * (grid.derivedMarkupBp ?? 0), 10_000);
  }
  const col = pickIndex(grid.widths, widthCm, grid.unit);
  const row = pickIndex(grid.heights, heightCm, grid.unit);
  const cell = grid.cells[row]?.[col];
  if (cell == null) throw new PricingError("MEASURE_NOT_AVAILABLE");
  return cell;
}

export interface PerM2Price {
  areaCm2: number;
  chargedAreaCm2: number;
  /** Quantity shown on the quote: m² × 100, half-up to 0.01 m² (BR-03). */
  quantityHundredthsM2: number;
  /** List amount (price/m² × quantity); the standard discount (BR-07) is applied later. */
  amountCents: number;
}

export interface Piece {
  widthCm: number;
  heightCm: number;
}

/** `per_m2` line (BR-03): pieces add their areas, minimum area, quantity in m² with 2 decimals. */
export function perM2Price(product: Product, pieces: readonly Piece[]): PerM2Price {
  if (product.pricePerM2Cents === undefined)
    throw new Error(`Sin precio por m² para ${product.id}`);
  if (pieces.length === 0) throw new PricingError("INVALID_MEASURE");
  let areaCm2 = 0;
  for (const { widthCm, heightCm } of pieces) {
    assertMeasures(widthCm, heightCm);
    areaCm2 += widthCm * heightCm;
  }
  // Minimum over the line's total area (provisional P-25: per piece not confirmed).
  const chargedAreaCm2 = Math.max(areaCm2, product.minAreaCm2 ?? 0);
  const quantityHundredthsM2 = roundHalfUp(chargedAreaCm2, 100); // 0.01 m² = 100 cm²
  return {
    areaCm2,
    chargedAreaCm2,
    quantityHundredthsM2,
    amountCents: roundHalfUp(product.pricePerM2Cents * quantityHundredthsM2, 100),
  };
}

/** `fixed` product or accessory (BR-04). Tier-by-width and per-linear-meter pricing are not fixed. */
export function fixedPrice(item: Product | Accessory): number {
  const model = "pricingModel" in item ? item.pricingModel : item.pricing;
  if (model !== "fixed" || item.listPriceCents === undefined) {
    throw new Error(`${item.id} usa precio ${model}, no fijo con precio`);
  }
  return item.listPriceCents;
}
