// Catálogo en JSON (specs/data-model.md § Catálogo en JSON): validación Zod, importador y lectura.
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { and, count, eq, inArray, notInArray, sql as raw } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { z } from "zod";
import type { Accessory, Catalog } from "../domain/pricing/types";
import { db as defaultDb, sql } from "./client";
import {
  accessories,
  catalogChanges,
  discountGroups,
  installServices,
  priceGrids,
  products,
  productVariants,
} from "./schema";

/** Accesorios activos que aplican a una categoría (solo nombre y tipo: nunca precios en la vista). */
export type AccessoryOption = {
  id: string;
  name: string;
  kind: Accessory["kind"];
  pricing: Accessory["pricing"];
};
const accessoryCategories = ["roller", "curtain", "awning"] as const;
export const accessoryOptions =
  (database = defaultDb) =>
  async (category: string): Promise<AccessoryOption[]> => {
    const appliesTo = accessoryCategories.find((c) => c === category);
    if (!appliesTo) return [];
    return database
      .select({
        id: accessories.id,
        name: accessories.name,
        kind: accessories.kind,
        pricing: accessories.pricing,
      })
      .from(accessories)
      .where(and(eq(accessories.active, true), eq(accessories.appliesTo, appliesTo)))
      .orderBy(accessories.kind, accessories.name);
  };

export const DEMO_CATALOG_DIR = join(import.meta.dir, "../../data/catalog-demo");
const NAMESPACE = "6746298b-0a4f-486c-8f55-834bb9b3ea2b";

/** id estable de una fila del catálogo: reimportar el mismo JSON no crea filas nuevas. */
export const catalogId = (key: string) => Bun.randomUUIDv5(key, NAMESPACE);

const key = z.string().trim().min(1);
const int = z.number().int().min(0).max(2_147_483_647); // integer de PostgreSQL
const cents = int;
const bp = int.max(10000);
const sizes = z
  .array(int.positive())
  .min(1)
  .refine((a) => a.every((v, i) => i === 0 || v > (a[i - 1] ?? 0)), "deben ser crecientes");

// Una sola forma para tabla propia o derivada: así los errores dicen el campo y no "Invalid input".
const grid = z
  .strictObject({
    unit: z.enum(["inch", "cm"]).optional(), // toldos ya en cm enteros (D-11): sin metros
    widths: sizes.optional(),
    heights: sizes.optional(),
    cells: z.array(z.array(cents.nullable())).optional(),
    derivedFrom: key.optional(),
    derivedMarkupBp: int.optional(),
  })
  .superRefine((g, ctx) => {
    const own = [g.unit, g.widths, g.heights, g.cells];
    if (g.derivedFrom !== undefined) {
      if (g.derivedMarkupBp === undefined)
        ctx.addIssue({ code: "custom", path: ["derivedMarkupBp"], message: "falta el recargo" });
      if (own.some((v) => v !== undefined))
        ctx.addIssue({ code: "custom", message: "una tabla derivada no lleva medidas ni celdas" });
      return;
    }
    if (own.some((v) => v === undefined) || g.derivedMarkupBp !== undefined) {
      ctx.addIssue({
        code: "custom",
        message: "lleva unit, widths, heights y cells, o derivedFrom",
      });
      return;
    }
    const rectangular =
      g.cells?.length === g.heights?.length &&
      g.cells?.every((row) => row.length === g.widths?.length);
    if (!rectangular)
      ctx.addIssue({
        code: "custom",
        path: ["cells"],
        message: "la matriz no es rectangular: una fila por alto y una celda por ancho",
      });
  });

const product = z
  .strictObject({
    key,
    category: z.enum(["roller", "roller_volume", "curtain", "awning", "film", "mesh"]),
    name: key,
    pricingModel: z.enum(["grid", "per_m2", "fixed"]),
    pricePerM2Cents: cents.optional(),
    listPriceCents: cents.optional(),
    minAreaCm2: int.optional(),
    includesInstallation: z.boolean().default(false),
    installServiceCode: key.optional(),
    installServiceMotorCode: key.optional(),
    discountGroup: key,
    notes: z.string().optional(),
    active: z.boolean().default(true),
    variants: z.array(key).default([]),
    grid: grid.optional(),
  })
  .superRefine((p, ctx) => {
    const need = (ok: boolean, path: string, message: string) => {
      if (!ok) ctx.addIssue({ code: "custom", path: [path], message });
    };
    need(
      p.pricingModel !== "per_m2" || p.pricePerM2Cents !== undefined,
      "pricePerM2Cents",
      "per_m2 lo exige",
    );
    need(
      p.pricingModel !== "fixed" || p.listPriceCents !== undefined,
      "listPriceCents",
      "fixed lo exige",
    );
    need(
      !["film", "mesh"].includes(p.category) || (p.minAreaCm2 ?? 0) > 0,
      "minAreaCm2",
      "papel y mallas exigen área mínima > 0 (BR-03, D-06)",
    );
    need(
      (p.pricingModel === "grid") === (p.grid !== undefined),
      "grid",
      "solo y siempre en pricingModel grid",
    );
  });

const accessory = z
  .strictObject({
    key,
    kind: z.enum([
      "valance",
      "motor",
      "control",
      "charger",
      "awning_motor",
      "awning_control",
      "profile",
      "two_way_rail",
      "baton",
    ]),
    name: key,
    pricing: z.enum(["fixed", "per_linear_m", "tier_by_width"]),
    listPriceCents: cents,
    tierMaxWidthCm: int.positive().optional(),
    appliesTo: z.enum(["roller", "curtain", "awning"]),
    discountGroup: key,
    active: z.boolean().default(true),
  })
  .refine((a) => a.pricing !== "tier_by_width" || a.tierMaxWidthCm !== undefined, {
    path: ["tierMaxWidthCm"],
    message: "tier_by_width lo exige",
  });

const catalogFile = z.strictObject({
  discountGroups: z
    .array(
      z
        .strictObject({ key, name: key, standardBp: bp, maxBp: bp })
        .refine((g) => g.standardBp <= g.maxBp, {
          path: ["maxBp"],
          message: "estándar > máximo (BR-06)",
        }),
    )
    .default([]),
  installServices: z
    .array(
      z.strictObject({ code: key, name: key, priceCents: cents, unit: z.enum(["piece", "set"]) }),
    )
    .default([]),
  products: z.array(product).default([]),
  accessories: z.array(accessory).default([]),
});

export type CatalogInput = z.infer<typeof catalogFile>;

/** Valida cada archivo (el error nombra el archivo), los une y valida las referencias cruzadas. */
export function parseCatalog(files: { name: string; data: unknown }[]): CatalogInput {
  const all: CatalogInput = {
    discountGroups: [],
    installServices: [],
    products: [],
    accessories: [],
  };
  for (const { name, data } of files) {
    const parsed = catalogFile.safeParse(data);
    if (!parsed.success) throw new Error(`${name}: ${z.prettifyError(parsed.error)}`);
    for (const k of Object.keys(all) as (keyof CatalogInput)[])
      (all[k] as unknown[]).push(...parsed.data[k]);
  }

  const errors: string[] = [];
  const unique = (what: string, ids: string[]) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) errors.push(`${what} duplicado: ${id}`);
      seen.add(id);
    }
    return seen;
  };
  const groups = unique(
    "grupo de descuento",
    all.discountGroups.map((g) => g.key),
  );
  const services = unique(
    "servicio de instalación",
    all.installServices.map((s) => s.code),
  );
  unique(
    "producto",
    all.products.map((p) => p.key),
  );
  unique(
    "accesorio",
    all.accessories.map((a) => a.key),
  );
  const ownGrids = new Set(all.products.filter((p) => p.grid?.cells).map((p) => p.key));
  const ref = (ok: boolean, msg: string) => ok || errors.push(msg);

  for (const p of all.products) {
    unique(`variante de ${p.key}`, p.variants);
    ref(groups.has(p.discountGroup), `${p.key}: grupo de descuento inexistente ${p.discountGroup}`);
    for (const code of [p.installServiceCode, p.installServiceMotorCode])
      if (code) ref(services.has(code), `${p.key}: servicio de instalación inexistente ${code}`);
    const from = p.grid?.derivedFrom;
    if (from)
      ref(ownGrids.has(from), `${p.key}: derivedFrom ${from} no es un producto con tabla propia`);
  }
  for (const a of all.accessories)
    ref(groups.has(a.discountGroup), `${a.key}: grupo de descuento inexistente ${a.discountGroup}`);

  if (errors.length) throw new Error(`Catálogo inválido:\n- ${errors.join("\n- ")}`);
  return all;
}

/** Lee y valida todos los .json de una carpeta, en orden alfabético. */
export async function readCatalogDir(dir: string): Promise<CatalogInput> {
  const names = (await readdir(dir)).filter((n) => n.endsWith(".json")).sort();
  if (!names.length) throw new Error(`No hay archivos .json en ${dir}`);
  const files = [];
  for (const name of names) {
    try {
      files.push({ name, data: await Bun.file(join(dir, name)).json() });
    } catch (e) {
      throw new Error(`${name}: JSON inválido (${(e as Error).message})`);
    }
  }
  return parseCatalog(files);
}

type Db = typeof defaultDb;

/** `SET col = excluded.col` para cada columna (upsert). */
function excluded<T extends PgTable>(table: T, cols: (keyof T["_"]["columns"] & string)[]) {
  const columns = table as unknown as Record<string, { name: string }>;
  return Object.fromEntries(cols.map((c) => [c, raw.raw(`excluded.${columns[c]?.name}`)]));
}

/**
 * Upsert del catálogo en una transacción (idempotente). Productos, variantes y accesorios que
 * ya no vienen en el JSON quedan con active = false: nunca se borran.
 */
export async function importCatalog(database: Db, catalog: CatalogInput) {
  // Sin productos, desactivar lo ausente apagaría todo el catálogo (p. ej. falta products.json).
  if (!catalog.products.length) throw new Error("Catálogo sin productos: no se importa");
  const groupRows = catalog.discountGroups.map(({ key: k, ...g }) => ({ id: catalogId(k), ...g }));
  const productRows = catalog.products.map(
    ({ key: k, discountGroup, variants: _v, grid: _g, ...p }) => ({
      ...p,
      id: catalogId(k),
      discountGroupId: catalogId(discountGroup),
    }),
  );
  const gridRows = catalog.products.flatMap(({ key: k, grid: g }) =>
    g
      ? [
          {
            productId: catalogId(k),
            unit: g.unit ?? "inch", // derivada: sin medidas propias, usa las de su base
            widths: g.widths ?? [],
            heights: g.heights ?? [],
            cells: g.cells ?? [],
            derivedFrom: g.derivedFrom ? catalogId(g.derivedFrom) : null,
            derivedMarkupBp: g.derivedMarkupBp ?? null,
          },
        ]
      : [],
  );
  const variantRows = catalog.products.flatMap((p) =>
    p.variants.map((name) => ({
      id: catalogId(`${p.key}/${name}`),
      productId: catalogId(p.key),
      name,
      active: p.active,
    })),
  );
  const accessoryRows = catalog.accessories.map(({ key: k, discountGroup, ...a }) => ({
    ...a,
    id: catalogId(k),
    discountGroupId: catalogId(discountGroup),
  }));

  await database.transaction(async (tx) => {
    if (groupRows.length)
      await tx
        .insert(discountGroups)
        .values(groupRows)
        .onConflictDoUpdate({
          target: discountGroups.id,
          set: excluded(discountGroups, ["name", "standardBp", "maxBp"]),
        });
    if (catalog.installServices.length)
      await tx
        .insert(installServices)
        .values(catalog.installServices)
        .onConflictDoUpdate({
          target: installServices.code,
          set: excluded(installServices, ["name", "priceCents", "unit"]),
        });
    if (productRows.length)
      await tx
        .insert(products)
        .values(productRows)
        .onConflictDoUpdate({
          target: products.id,
          set: excluded(products, [
            "category",
            "name",
            "pricingModel",
            "pricePerM2Cents",
            "listPriceCents",
            "minAreaCm2",
            "includesInstallation",
            "installServiceCode",
            "installServiceMotorCode",
            "discountGroupId",
            "notes",
            "active",
          ]),
        });
    if (gridRows.length)
      await tx
        .insert(priceGrids)
        .values(gridRows)
        .onConflictDoUpdate({
          target: priceGrids.productId,
          set: {
            ...excluded(priceGrids, [
              "unit",
              "widths",
              "heights",
              "cells",
              "derivedFrom",
              "derivedMarkupBp",
            ]),
            updatedAt: raw`CASE WHEN (${priceGrids.unit}, ${priceGrids.widths}, ${priceGrids.heights}, ${priceGrids.cells}, ${priceGrids.derivedFrom}, ${priceGrids.derivedMarkupBp}) IS DISTINCT FROM (excluded.unit, excluded.widths, excluded.heights, excluded.cells, excluded.derived_from, excluded.derived_markup_bp) THEN now() ELSE ${priceGrids.updatedAt} END`,
          },
        });
    if (variantRows.length)
      await tx
        .insert(productVariants)
        .values(variantRows)
        .onConflictDoUpdate({
          target: productVariants.id,
          set: excluded(productVariants, ["name", "active"]),
        });
    if (accessoryRows.length)
      await tx
        .insert(accessories)
        .values(accessoryRows)
        .onConflictDoUpdate({
          target: accessories.id,
          set: excluded(accessories, [
            "kind",
            "name",
            "pricing",
            "listPriceCents",
            "tierMaxWidthCm",
            "appliesTo",
            "discountGroupId",
            "active",
          ]),
        });

    const notGrid = catalog.products.filter((p) => !p.grid).map((p) => catalogId(p.key));
    if (notGrid.length) await tx.delete(priceGrids).where(inArray(priceGrids.productId, notGrid));

    const off = { active: false };
    await tx
      .update(products)
      .set(off)
      .where(
        notInArray(
          products.id,
          productRows.map((r) => r.id),
        ),
      );
    await tx
      .update(productVariants)
      .set(off)
      .where(
        notInArray(
          productVariants.id,
          variantRows.map((r) => r.id),
        ),
      );
    await tx
      .update(accessories)
      .set(off)
      .where(
        notInArray(
          accessories.id,
          accessoryRows.map((r) => r.id),
        ),
      );
  });
}

const orUndefined = <T>(v: T | null) => v ?? undefined;

/** Catálogo activo para el motor de precios (ids = UUID de la BD). */
export async function loadCatalog(database: Db = defaultDb): Promise<Catalog> {
  const [groups, productList, grids, accessoryList, services] = await Promise.all([
    database.select().from(discountGroups),
    database.select().from(products).where(eq(products.active, true)),
    database.select().from(priceGrids), // todas: una derivada activa puede apoyarse en una base inactiva
    database.select().from(accessories).where(eq(accessories.active, true)),
    database.select().from(installServices),
  ]);
  return {
    discountGroups: groups,
    products: productList.map((p) => ({
      id: p.id,
      category: p.category,
      name: p.name,
      pricingModel: p.pricingModel,
      pricePerM2Cents: orUndefined(p.pricePerM2Cents),
      listPriceCents: orUndefined(p.listPriceCents),
      minAreaCm2: orUndefined(p.minAreaCm2),
      includesInstallation: p.includesInstallation,
      installServiceCode: orUndefined(p.installServiceCode),
      installServiceMotorCode: orUndefined(p.installServiceMotorCode),
      discountGroupId: p.discountGroupId ?? "", // el importador siempre lo pone
      active: p.active,
    })),
    priceGrids: Object.fromEntries(
      grids.map((g) => [
        g.productId,
        {
          productId: g.productId,
          unit: g.unit,
          widths: g.widths,
          heights: g.heights,
          cells: g.cells,
          derivedFrom: orUndefined(g.derivedFrom),
          derivedMarkupBp: orUndefined(g.derivedMarkupBp),
        },
      ]),
    ),
    accessories: accessoryList.map((a) => ({
      id: a.id,
      kind: a.kind,
      name: a.name,
      pricing: a.pricing,
      listPriceCents: a.listPriceCents,
      tierMaxWidthCm: orUndefined(a.tierMaxWidthCm),
      appliesTo: a.appliesTo as Accessory["appliesTo"], // el importador siempre los pone
      discountGroupId: a.discountGroupId ?? "",
      active: a.active,
    })),
    installServices: services,
  };
}

/** Aviso para catalog:import: las ediciones hechas desde la interfaz se sobrescriben (#18). */
export async function manualEditsWarning(database: Db): Promise<string | null> {
  const [row] = await database.select({ n: count() }).from(catalogChanges);
  const n = row?.n ?? 0;
  return n
    ? `Aviso: hay ${n} cambios hechos a mano desde la interfaz (catalog_changes); esta importación sobrescribe los precios, celdas y descuentos con los del JSON.`
    : null;
}

// bun run catalog:import [carpeta]: por defecto $PRIVATE_DATA_DIR/catalog (producción).
if (import.meta.main) {
  const dir =
    Bun.argv[2] ?? (process.env.PRIVATE_DATA_DIR && join(process.env.PRIVATE_DATA_DIR, "catalog"));
  if (!dir)
    throw new Error("Falta PRIVATE_DATA_DIR (o pasa la carpeta del catálogo como argumento)");
  const catalog = await readCatalogDir(dir);
  const warning = await manualEditsWarning(defaultDb);
  if (warning) console.warn(warning);
  await importCatalog(defaultDb, catalog);
  await sql.close();
  // Solo conteos: nunca precios en la salida.
  console.log(
    `Catálogo importado: ${catalog.products.length} productos, ${catalog.accessories.length} accesorios, ${catalog.discountGroups.length} grupos, ${catalog.installServices.length} servicios`,
  );
}
