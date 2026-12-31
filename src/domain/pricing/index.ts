// Pure pricing engine (BR-02..BR-10). Integers only: cents, cm, cm², basis points.
import type { Accessory, Catalog, PriceGrid, Product } from "./types";

export type * from "./types";

export type PricingErrorCode =
  | "INVALID_MEASURE"
  | "MEASURE_OUT_OF_RANGE"
  | "MEASURE_NOT_AVAILABLE"
  | "INVALID_QUANTITY"
  | "INVALID_DISCOUNT"
  | "DISCOUNT_ABOVE_MAX"
  | "ACCESSORY_NOT_APPLICABLE"
  | "MOTOR_REQUIRED";

export class PricingError extends Error {
  constructor(
    readonly code: PricingErrorCode,
    /** DISCOUNT_ABOVE_MAX: the largest extra discount the line accepts (BR-06.4). */
    readonly maxAllowedBp?: number,
  ) {
    super(code);
    this.name = "PricingError";
  }
}

/** round(numerator / denominator) half-up, for non-negative integers (BR-10). */
export const roundHalfUp = (numerator: number, denominator: number): number =>
  Math.floor((2 * numerator + denominator) / (2 * denominator));

/** Bulk ±X % adjustment of a list price (AC-16), half-up to the cent. Needs bp > −10000. */
export const adjustCents = (cents: number, bp: number): number =>
  roundHalfUp(cents * (10_000 + bp), 10_000);

// Measures come from the user or the AI: whole cm ≥ 1 (data-model CHECK), else the integer math breaks.
const assertMeasures = (widthCm: number, heightCm: number): void => {
  for (const cm of [widthCm, heightCm]) {
    if (!Number.isSafeInteger(cm) || cm < 1) throw new PricingError("INVALID_MEASURE");
  }
};

// Smallest column/row ≥ measure (P-16). Integer compare: cm×100 vs in×254, or cm vs cm.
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

/** Net of a component: round(list × (1 − standard)) half-up (BR-06.1). */
export const netCents = (listCents: number, standardBp: number): number =>
  roundHalfUp(listCents * (10_000 - standardBp), 10_000);

/** Largest extra bp with (1 − std)(1 − extra) ≥ (1 − max) (BR-06.3, provisional P-18). */
const maxExtraBp = ({ standardBp, maxBp }: { standardBp: number; maxBp: number }): number =>
  standardBp >= 10_000
    ? 10_000
    : Math.floor(((maxBp - standardBp) * 10_000) / (10_000 - standardBp));

export interface LineInput {
  productId: string;
  /** Pieces for grid/fixed lines (default 1); per_m2 lines use `pieces` and only accept 1. */
  quantity?: number;
  widthCm?: number;
  heightCm?: number;
  pieces?: readonly Piece[];
  motorized?: boolean;
  valance?: boolean;
  twoWay?: boolean;
  /** Accessories the owner picked (motor, control, charger…), priced as fixed. */
  accessoryIds?: readonly string[];
  extraDiscountBp?: number;
}

export interface LineComponent {
  kind: "product" | "accessory" | "service";
  id: string;
  listCents: number;
  standardBp: number;
  netCents: number;
}

export interface PricedLine {
  /** Breakdown for price_snapshot; the customer only sees unitPriceCents. */
  components: LineComponent[];
  unit: "piece" | "m2";
  /** Pieces, or m² × 100 when unit is m2. */
  quantity: number;
  /** piece: Σ net incl. installation. m2: net per m²; installation goes per piece on top. */
  unitPriceCents: number;
  subtotalCents: number;
  extraDiscountBp: number;
  maxExtraDiscountBp: number;
  extraDiscountCents: number;
  totalCents: number;
}

const find = <T extends { id: string }>(items: readonly T[], id: string, what: string): T => {
  const item = items.find((x) => x.id === id);
  if (!item) throw new Error(`Sin ${what} ${id}`);
  return item;
};

// ceil(a / b) for non-negative integers, without float rounding.
const ceilDiv = (a: number, b: number): number => (a + b - 1 - ((a + b - 1) % b)) / b;

/** One quote line in BR-07 order: Σ net components × quantity − capped extra discount. */
export function priceLine(catalog: Catalog, input: LineInput): PricedLine {
  const product = find(catalog.products, input.productId, "producto");
  const perM2 = product.pricingModel === "per_m2";
  const quantity = input.quantity ?? 1;
  // per_m2: the quantity is the area of `pieces`, so any other quantity would be ignored silently.
  if (!Number.isSafeInteger(quantity) || quantity < 1 || (perM2 && quantity !== 1))
    throw new PricingError("INVALID_QUANTITY");
  const extraBp = input.extraDiscountBp ?? 0;
  if (!Number.isInteger(extraBp) || extraBp < 0 || extraBp > 10_000)
    throw new PricingError("INVALID_DISCOUNT");
  const widthCm = input.widthCm ?? 0;

  const components: LineComponent[] = [];
  const groupMaxBp: number[] = []; // per discounted component, same order as components
  let maxBp = 10_000;
  const discounted = (kind: "product" | "accessory", id: string, groupId: string, list: number) => {
    const group = find(catalog.discountGroups, groupId, "grupo de descuento");
    maxBp = Math.min(maxBp, maxExtraBp(group));
    groupMaxBp.push(group.maxBp);
    components.push({
      kind,
      id,
      listCents: list,
      standardBp: group.standardBp,
      netCents: netCents(list, group.standardBp),
    });
  };
  // Accessories are per piece and must belong to the product's category (none apply to per_m2 lines).
  const accessory = (a: Accessory) => {
    if (!a.active || a.appliesTo !== product.category)
      throw new PricingError("ACCESSORY_NOT_APPLICABLE");
    discounted("accessory", a.id, a.discountGroupId, a.listPriceCents);
  };
  const ofKind = (kind: Accessory["kind"]) => {
    const found = catalog.accessories.filter(
      (a) => a.active && a.kind === kind && a.appliesTo === product.category,
    );
    if (found.length === 0) throw new PricingError("ACCESSORY_NOT_APPLICABLE");
    return found;
  };

  let lineQuantity = quantity;
  if (perM2) {
    lineQuantity = perM2Price(product, input.pieces ?? []).quantityHundredthsM2;
    discounted("product", product.id, product.discountGroupId, product.pricePerM2Cents ?? 0);
  } else {
    const list =
      product.pricingModel === "grid"
        ? gridListPrice(catalog.priceGrids, product.id, widthCm, input.heightCm ?? 0)
        : fixedPrice(product);
    discounted("product", product.id, product.discountGroupId, list);
  }

  if (input.valance) {
    assertMeasures(widthCm, 1);
    // Smallest tier ≥ width; wider than the last tier: [[PENDIENTE: confirmar con la dueña]].
    const tier = ofKind("valance")
      .filter((a) => a.pricing === "tier_by_width" && (a.tierMaxWidthCm ?? 0) >= widthCm)
      .sort((a, b) => (a.tierMaxWidthCm ?? 0) - (b.tierMaxWidthCm ?? 0))[0];
    if (!tier) throw new PricingError("MEASURE_OUT_OF_RANGE");
    accessory(tier);
  }
  if (input.twoWay) accessory(ofKind("two_way_rail")[0] as Accessory);
  const picked = (input.accessoryIds ?? []).map((id) => find(catalog.accessories, id, "accesorio"));
  for (const a of picked) {
    if (a.pricing !== "fixed") throw new PricingError("ACCESSORY_NOT_APPLICABLE");
    accessory(a);
  }
  if (input.motorized && !picked.some((a) => a.kind === "motor" || a.kind === "awning_motor"))
    throw new PricingError("MOTOR_REQUIRED");
  if (extraBp > maxBp) throw new PricingError("DISCOUNT_ABOVE_MAX", maxBp);

  // Discounted part: per_m2 → net/m² × m² ; otherwise Σ net × pieces.
  const discountedNet = components.reduce((sum, c) => sum + c.netCents, 0);
  const base = perM2 ? roundHalfUp(discountedNet * lineQuantity, 100) : discountedNet * quantity;
  // Floor so rounding never lets the effective discount pass each group's max (AC-12, BR-10).
  const scale = perM2 ? lineQuantity : quantity * 100; // list × scale / 100 = list amount of the line
  const floor = components.reduce(
    (sum, c, i) => sum + ceilDiv(c.listCents * scale * (10_000 - (groupMaxBp[i] ?? 0)), 1_000_000),
    0,
  );
  const extraDiscountCents = Math.min(
    roundHalfUp(base * extraBp, 10_000),
    Math.max(0, base - floor),
  );

  const serviceCode = product.includesInstallation
    ? undefined
    : input.motorized
      ? product.installServiceMotorCode
      : product.installServiceCode;
  let serviceCents = 0;
  if (serviceCode) {
    const service = catalog.installServices.find((s) => s.code === serviceCode);
    if (!service) throw new Error(`Sin servicio de instalación ${serviceCode}`);
    // Services are per piece and carry no discount, standard or extra (BR-05).
    components.push({
      kind: "service",
      id: service.code,
      listCents: service.priceCents,
      standardBp: 0,
      netCents: service.priceCents,
    });
    serviceCents = service.priceCents;
  }

  const pieces = perM2 ? (input.pieces ?? []).length : quantity;
  const subtotalCents = base + serviceCents * pieces;
  return {
    components,
    unit: perM2 ? "m2" : "piece",
    quantity: lineQuantity,
    unitPriceCents: perM2 ? discountedNet : discountedNet + serviceCents,
    subtotalCents,
    extraDiscountBp: extraBp,
    maxExtraDiscountBp: maxBp,
    extraDiscountCents,
    totalCents: subtotalCents - extraDiscountCents,
  };
}

/** ITBMS: round(subtotal × itbmsBp) al centavo half-up (BR-08, BR-10). */
export const itbmsCents = (subtotalCents: number, itbmsBp: number): number =>
  roundHalfUp(subtotalCents * itbmsBp, 10_000);

export interface QuoteSettings {
  /** Fixed per quote, from the quote's zone (BR-09); 0 for Ciudad de Panamá or no zone. */
  zoneSurchargeCents: number;
  /** Visits beyond the first, which is free (BR-09). */
  extraVisits: number;
  visitPriceCents: number;
  itbmsBp: number;
}

/** Quote-level amounts (columns of `quotes`). The API's QuoteTotals = priced lines + these. */
export interface QuoteAmounts {
  linesTotalCents: number;
  zoneSurchargeCents: number;
  visitsCents: number;
  subtotalCents: number;
  itbmsCents: number;
  totalCents: number;
}

// quotes.* amounts are Postgres integer (int4).
const MAX_CENTS = 2_147_483_647;

const assertCents = (value: number, what: string, max = MAX_CENTS): void => {
  if (!Number.isSafeInteger(value) || value < 0 || value > max)
    throw new Error(`${what} inválido: ${value}`);
};

/** Quote totals in BR-08 order. Takes priceLine results (or frozen snapshots): only totalCents is read. */
export function quoteTotals(
  lines: readonly Pick<PricedLine, "totalCents">[],
  settings: QuoteSettings,
): QuoteAmounts {
  const { zoneSurchargeCents, extraVisits, visitPriceCents, itbmsBp } = settings;
  if (!Number.isSafeInteger(extraVisits) || extraVisits < 0)
    throw new PricingError("INVALID_QUANTITY");
  assertCents(zoneSurchargeCents, "recargo de zona");
  assertCents(visitPriceCents, "precio de visita");
  assertCents(itbmsBp, "ITBMS", 10_000);
  let linesTotalCents = 0;
  for (const { totalCents } of lines) {
    assertCents(totalCents, "total de línea");
    linesTotalCents += totalCents;
  }
  assertCents(linesTotalCents, "total de líneas");
  const visitsCents = extraVisits * visitPriceCents;
  assertCents(visitsCents, "visitas");
  const subtotalCents = linesTotalCents + zoneSurchargeCents + visitsCents;
  assertCents(subtotalCents, "subtotal");
  const itbms = itbmsCents(subtotalCents, itbmsBp);
  assertCents(subtotalCents + itbms, "total");
  return {
    linesTotalCents,
    zoneSurchargeCents,
    visitsCents,
    subtotalCents,
    itbmsCents: itbms,
    totalCents: subtotalCents + itbms,
  };
}

export const pruebaA = (a: number): number => {
  const b = a + 1;
  return b * 2;
};
export const pruebaB = (a: number): number => {
  const b = a - 1;
  return b * 3;
};
