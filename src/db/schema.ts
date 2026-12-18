// Modelo de datos v2 (specs/data-model.md). Dinero en centavos, medidas en cm/cm², porcentajes en bp.
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  customType,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

// Bun.SQL manda un string JS como string JSON (aun con ::jsonb) y el jsonb de Drizzle hace
// JSON.stringify: el valor quedaba doblemente codificado. El cast ::text::jsonb lo evita.
const jsonb = customType<{ data: unknown; driverData: unknown }>({
  dataType: () => "jsonb",
  toDriver: (value) => sql`${JSON.stringify(value)}::text::jsonb`,
  fromDriver: (value) => value,
});

const id = () => uuid("id").primaryKey().defaultRandom();
const active = () => boolean("active").notNull().default(true);
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

export const discountGroups = pgTable(
  "discount_groups",
  {
    id: id(),
    name: text("name").notNull(),
    standardBp: integer("standard_bp").notNull(),
    maxBp: integer("max_bp").notNull(),
  },
  (t) => [
    check("discount_groups_bp_range", sql`${t.standardBp} >= 0 AND ${t.maxBp} <= 10000`),
    check("discount_groups_standard_le_max", sql`${t.standardBp} <= ${t.maxBp}`), // BR-06
  ],
);

export const products = pgTable(
  "products",
  {
    id: id(),
    category: text("category", {
      enum: ["roller", "roller_volume", "curtain", "awning", "film", "mesh"],
    }).notNull(),
    name: text("name").notNull(),
    pricingModel: text("pricing_model", { enum: ["grid", "per_m2", "fixed"] }).notNull(),
    pricePerM2Cents: integer("price_per_m2_cents"),
    listPriceCents: integer("list_price_cents"),
    minAreaCm2: integer("min_area_cm2"),
    includesInstallation: boolean("includes_installation").notNull().default(false),
    installServiceCode: text("install_service_code").references(() => installServices.code),
    installServiceMotorCode: text("install_service_motor_code").references(
      () => installServices.code,
    ),
    discountGroupId: uuid("discount_group_id").references(() => discountGroups.id),
    notes: text("notes"),
    active: active(),
  },
  (t) => [
    check(
      "products_category",
      sql`${t.category} IN ('roller','roller_volume','curtain','awning','film','mesh')`,
    ),
    check("products_pricing_model", sql`${t.pricingModel} IN ('grid','per_m2','fixed')`),
    check(
      "products_per_m2_price",
      sql`${t.pricingModel} <> 'per_m2' OR ${t.pricePerM2Cents} IS NOT NULL`,
    ),
    check("products_price_per_m2_nonneg", sql`${t.pricePerM2Cents} >= 0`),
    check(
      "products_fixed_price",
      sql`${t.pricingModel} <> 'fixed' OR ${t.listPriceCents} IS NOT NULL`,
    ),
    check("products_list_price_nonneg", sql`${t.listPriceCents} >= 0`),
    check("products_min_area_nonneg", sql`${t.minAreaCm2} >= 0`),
  ],
);

export const priceGrids = pgTable(
  "price_grids",
  {
    productId: uuid("product_id")
      .primaryKey()
      .references(() => products.id),
    unit: text("unit", { enum: ["inch", "cm"] }).notNull(), // toldos: metros de la lista → cm enteros (D-11)
    widths: jsonb("widths").$type<number[]>().notNull(),
    heights: jsonb("heights").$type<number[]>().notNull(),
    cells: jsonb("cells").$type<(number | null)[][]>().notNull(),
    derivedFrom: uuid("derived_from").references(() => products.id),
    derivedMarkupBp: integer("derived_markup_bp"),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("price_grids_unit", sql`${t.unit} IN ('inch','cm')`),
    check("price_grids_markup_nonneg", sql`${t.derivedMarkupBp} >= 0`),
  ],
);

export const productVariants = pgTable("product_variants", {
  id: id(),
  productId: uuid("product_id")
    .notNull()
    .references(() => products.id),
  name: text("name").notNull(),
  active: active(),
});

export const accessories = pgTable(
  "accessories",
  {
    id: id(),
    kind: text("kind", {
      enum: [
        "valance",
        "motor",
        "control",
        "charger",
        "awning_motor",
        "awning_control",
        "profile",
        "two_way_rail",
        "baton",
      ],
    }).notNull(),
    name: text("name").notNull(),
    pricing: text("pricing", { enum: ["fixed", "per_linear_m", "tier_by_width"] }).notNull(),
    listPriceCents: integer("list_price_cents").notNull(),
    tierMaxWidthCm: integer("tier_max_width_cm"),
    appliesTo: text("applies_to", { enum: ["roller", "curtain", "awning"] }),
    discountGroupId: uuid("discount_group_id").references(() => discountGroups.id),
    active: active(),
  },
  (t) => [
    check(
      "accessories_kind",
      sql`${t.kind} IN ('valance','motor','control','charger','awning_motor','awning_control','profile','two_way_rail','baton')`,
    ),
    check("accessories_pricing", sql`${t.pricing} IN ('fixed','per_linear_m','tier_by_width')`),
    check("accessories_applies_to", sql`${t.appliesTo} IN ('roller','curtain','awning')`),
    check("accessories_price_nonneg", sql`${t.listPriceCents} >= 0`),
  ],
);

export const installServices = pgTable(
  "install_services",
  {
    code: text("code").primaryKey(),
    name: text("name").notNull(),
    priceCents: integer("price_cents").notNull(),
    unit: text("unit", { enum: ["piece", "set"] }).notNull(),
  },
  (t) => [
    check("install_services_unit", sql`${t.unit} IN ('piece','set')`),
    check("install_services_price_nonneg", sql`${t.priceCents} >= 0`),
  ],
);

export const zones = pgTable(
  "zones",
  {
    id: id(),
    name: text("name").notNull(),
    surchargeCents: integer("surcharge_cents").notNull().default(0),
  },
  (t) => [check("zones_surcharge_nonneg", sql`${t.surchargeCents} >= 0`)],
);

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
});

export const users = pgTable(
  "users",
  {
    id: id(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    role: text("role", { enum: ["admin", "staff"] }).notNull(),
    active: active(),
    /** Contraseña temporal: hasta cambiarla solo puede entrar a /account. */
    mustChangePassword: boolean("must_change_password").notNull().default(false),
    /** Va en la cookie; subirla cierra todas las sesiones del usuario. */
    sessionVersion: integer("session_version").notNull().default(0),
  },
  (t) => [check("users_role", sql`${t.role} IN ('admin','staff')`)],
);

export const customers = pgTable("customers", {
  id: id(),
  name: text("name").notNull(),
  phone: text("phone"),
  address: text("address"),
  taxId: text("tax_id"),
});

export const quotes = pgTable(
  "quotes",
  {
    id: id(),
    number: integer("number").notNull().unique(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id),
    zoneId: uuid("zone_id").references(() => zones.id),
    status: text("status", { enum: ["draft", "sent", "accepted", "rejected", "expired"] })
      .notNull()
      .default("draft"),
    extraVisits: integer("extra_visits").notNull().default(0),
    linesTotalCents: integer("lines_total_cents").notNull().default(0),
    zoneSurchargeCents: integer("zone_surcharge_cents").notNull().default(0),
    visitsCents: integer("visits_cents").notNull().default(0),
    subtotalCents: integer("subtotal_cents").notNull().default(0),
    itbmsCents: integer("itbms_cents").notNull().default(0),
    totalCents: integer("total_cents").notNull().default(0),
    sourceText: text("source_text"),
    issuedAt: date("issued_at").notNull(),
    validUntil: date("valid_until").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("quotes_status", sql`${t.status} IN ('draft','sent','accepted','rejected','expired')`),
    check("quotes_extra_visits_nonneg", sql`${t.extraVisits} >= 0`),
    check("quotes_lines_total_nonneg", sql`${t.linesTotalCents} >= 0`),
    check("quotes_zone_surcharge_nonneg", sql`${t.zoneSurchargeCents} >= 0`),
    check("quotes_visits_nonneg", sql`${t.visitsCents} >= 0`),
    check("quotes_subtotal_nonneg", sql`${t.subtotalCents} >= 0`),
    check("quotes_itbms_nonneg", sql`${t.itbmsCents} >= 0`),
    check("quotes_total_nonneg", sql`${t.totalCents} >= 0`),
    check("quotes_valid_after_issued", sql`${t.validUntil} >= ${t.issuedAt}`),
    // expireDue corre en cada lectura: solo recorre las que aún pueden vencer (BR-11).
    index("quotes_due_idx").on(t.status, t.validUntil).where(sql`${t.status} IN ('draft','sent')`),
  ],
);

export const quoteLines = pgTable(
  "quote_lines",
  {
    id: id(),
    quoteId: uuid("quote_id")
      .notNull()
      .references(() => quotes.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id), // null si es manual
    position: integer("position").notNull(),
    room: text("room"),
    fabric: varchar("fabric", { length: 100 }), // tela/color (BR-14, BR-15); null si no se dijo
    description: text("description").notNull(),
    unit: text("unit", { enum: ["piece", "m2"] }).notNull(),
    quantity: integer("quantity").notNull(),
    areaCm2: integer("area_cm2"),
    widthCm: integer("width_cm"),
    heightCm: integer("height_cm"),
    motorized: boolean("motorized").notNull().default(false),
    valance: boolean("valance").notNull().default(false),
    twoWay: boolean("two_way").notNull().default(false),
    unitPriceCents: integer("unit_price_cents").notNull(),
    extraDiscountBp: integer("extra_discount_bp").notNull().default(0),
    extraDiscountCents: integer("extra_discount_cents").notNull().default(0),
    lineTotalCents: integer("line_total_cents").notNull(),
    manualPrice: boolean("manual_price").notNull().default(false),
    priceSnapshot: jsonb("price_snapshot"),
    aiFlags: jsonb("ai_flags"),
  },
  (t) => [
    check("quote_lines_unit", sql`${t.unit} IN ('piece','m2')`),
    check("quote_lines_width_range", sql`${t.widthCm} BETWEEN 1 AND 2000`),
    check("quote_lines_quantity_pos", sql`${t.quantity} > 0`),
    check("quote_lines_extra_discount_bp", sql`${t.extraDiscountBp} BETWEEN 0 AND 10000`),
    check("quote_lines_extra_discount_cents_nonneg", sql`${t.extraDiscountCents} >= 0`),
    check("quote_lines_unit_price_nonneg", sql`${t.unitPriceCents} >= 0`),
    check("quote_lines_total_nonneg", sql`${t.lineTotalCents} >= 0`),
  ],
);

/** Cambios del catálogo hechos desde la interfaz (#18, AC-16): quién y cuándo. */
export const catalogChanges = pgTable(
  "catalog_changes",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    productId: uuid("product_id").references(() => products.id),
    discountGroupId: uuid("discount_group_id").references(() => discountGroups.id),
    action: text("action", {
      enum: ["price", "cell", "markup", "adjust", "discount"],
    }).notNull(),
    detail: jsonb("detail").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    check(
      "catalog_changes_action",
      sql`${t.action} IN ('price','cell','markup','adjust','discount')`,
    ),
    check(
      "catalog_changes_target",
      sql`${t.productId} IS NOT NULL OR ${t.discountGroupId} IS NOT NULL`,
    ),
  ],
);
