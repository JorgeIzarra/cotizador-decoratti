// Catalog shapes used by the pricing engine (mirror of specs/data-model.md, camelCase).
// Money in integer cents, areas in cm², percentages in basis points.

export type Category = "roller" | "roller_volume" | "curtain" | "awning" | "film" | "mesh";
export type PricingModel = "grid" | "per_m2" | "fixed";

export interface DiscountGroup {
  id: string;
  name: string;
  standardBp: number;
  maxBp: number;
}

export interface Product {
  id: string;
  category: Category;
  name: string;
  pricingModel: PricingModel;
  pricePerM2Cents?: number;
  listPriceCents?: number;
  minAreaCm2?: number;
  includesInstallation: boolean;
  installServiceCode?: string;
  installServiceMotorCode?: string;
  discountGroupId: string;
  active: boolean;
}

// unit "inch": widths/heights in inches. unit "cm": whole cm (awnings, converted from meters on import).
export interface PriceGrid {
  productId: string;
  unit: "inch" | "cm";
  widths: number[];
  heights: number[];
  /** cells[heightIndex][widthIndex]; null = not manufacturable */
  cells: (number | null)[][];
  derivedFrom?: string;
  derivedMarkupBp?: number;
}

export interface Accessory {
  id: string;
  kind:
    | "valance"
    | "motor"
    | "control"
    | "charger"
    | "awning_motor"
    | "awning_control"
    | "profile"
    | "two_way_rail"
    | "baton";
  name: string;
  pricing: "fixed" | "per_linear_m" | "tier_by_width";
  listPriceCents: number;
  tierMaxWidthCm?: number;
  appliesTo: "roller" | "curtain" | "awning";
  discountGroupId: string;
  active: boolean;
}

export interface InstallService {
  code: string;
  name: string;
  priceCents: number;
  unit: "piece" | "set";
}

export interface Catalog {
  discountGroups: DiscountGroup[];
  products: Product[];
  priceGrids: Record<string, PriceGrid>;
  accessories: Accessory[];
  installServices: InstallService[];
}
