// Cotizaciones (BR-11 a BR-13, specs/api.md § Cotizaciones). El servidor nunca confía en precios
// ni ids del cliente: valida estricto, re-resuelve contra el catálogo activo y calcula con el motor.
import { and, asc, desc, eq, inArray, lt, sql as raw } from "drizzle-orm";
import { z } from "zod";
import {
  type LineInput,
  type PricedLine,
  PricingError,
  priceLine,
  quoteTotals,
} from "../domain/pricing";
import type { Catalog } from "../domain/pricing/types";
import { addDays, canTransition, type QuoteStatus, quoteStatuses } from "../domain/quotes";
import { loadCatalog } from "./catalog";
import type { db as defaultDb } from "./client";
import { customers, quoteLines, quotes, settings, zones } from "./schema";

type Db = typeof defaultDb;
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export class QuoteError extends Error {
  constructor(
    readonly code: string,
    readonly status: 400 | 404 | 409 | 422,
    message: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "QuoteError";
  }
}

const invalid = (message: string, details?: Record<string, unknown>) =>
  new QuoteError("VALIDATION_ERROR", 400, message, details);
const INT4_MAX = 2_147_483_647; // columnas integer de PostgreSQL
const outOfRange = (details?: Record<string, unknown>) =>
  new QuoteError(
    "AMOUNT_OUT_OF_RANGE",
    422,
    "El monto o el área no caben en la cotización",
    details,
  );
const notFound = () => new QuoteError("NOT_FOUND", 404, "Cotización no encontrada");
const invalidState = (status: string) =>
  new QuoteError("INVALID_STATE", 409, `No se permite en una cotización ${status}`);

const cm = z.number().int().min(1).max(2000); // CHECK de quote_lines.width_cm
const text = (max: number) => z.string().trim().min(1).max(max);
export const lineSchema = z.strictObject({
  productId: z.uuid(),
  quantity: z.number().int().min(1).max(1000).optional(),
  widthCm: cm.optional(),
  heightCm: cm.optional(),
  pieces: z
    .array(z.strictObject({ widthCm: cm, heightCm: cm }))
    .min(1)
    .max(1000)
    .optional(), // = quantity máx.
  motorized: z.boolean().optional(),
  valance: z.boolean().optional(),
  twoWay: z.boolean().optional(),
  accessoryIds: z.array(z.uuid()).max(10).optional(),
  extraDiscountBp: z.number().int().min(0).max(10_000).optional(),
  room: text(100).optional(),
  fabric: text(100).optional(), // tela/color (BR-14); varchar(100) en quote_lines
});
export const customerSchema = z.strictObject({
  name: text(200),
  phone: text(50).optional(),
  address: text(300).optional(),
  taxId: text(50).optional(),
});
export const editable = {
  lines: z.array(lineSchema).min(1).max(50),
  sourceText: text(2000).optional(),
  zoneId: z.uuid().nullable().optional(), // null = sin zona (Ciudad de Panamá, BR-09)
  extraVisits: z.number().int().min(0).max(100).optional(),
  validUntil: z.iso.date().optional(),
};
const createSchema = z.strictObject({ customer: customerSchema, ...editable });
// PATCH del cliente: un campo omitido se conserva; null lo borra (salvo el nombre).
const customerPatchSchema = z.strictObject({
  name: text(200).optional(),
  phone: text(50).nullable().optional(),
  address: text(300).nullable().optional(),
  taxId: text(50).nullable().optional(),
});
const updateSchema = z.strictObject({
  customer: customerPatchSchema.optional(),
  ...editable,
  lines: editable.lines.optional(),
});

function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success)
    throw invalid("Datos inválidos", { issues: z.flattenError(result.error).fieldErrors });
  return result.data;
}

type ParsedLine = z.infer<typeof lineSchema>;
type StoredInput = LineInput & { room?: string; fabric?: string };

/**
 * Revisión antes de guardar: por línea, el código del motor si no se puede cotizar (p. ej.
 * MEASURE_OUT_OF_RANGE) o null (también si la línea es null: aún sin modelo). Mismo cálculo que
 * al guardar; no devuelve montos.
 */
export async function lineProblems(database: Db, lines: readonly (ParsedLine | null)[]) {
  const catalog = await loadCatalog(database);
  return lines.map((line) => {
    if (!line) return null;
    try {
      priceLines(catalog, [line]);
      return null;
    } catch (e) {
      if (e instanceof QuoteError) return e.code;
      throw e;
    }
  });
}

/** Precio de cada línea con el catálogo vigente; el error dice qué línea falló. */
function priceLines(catalog: Catalog, lines: readonly ParsedLine[]) {
  return lines.map((line, i) => {
    const product = catalog.products.find((p) => p.id === line.productId);
    const unknownAccessory = line.accessoryIds?.some(
      (id) => !catalog.accessories.some((a) => a.id === id),
    );
    if (!product || unknownAccessory)
      throw invalid("Producto o accesorio inexistente o inactivo en el catálogo", { line: i });
    const { room, fabric, ...engine } = line;
    // per_m2 sin piezas: `quantity` piezas iguales (así llega de la extracción por texto).
    const input: LineInput =
      product.pricingModel === "per_m2" && !engine.pieces && engine.widthCm && engine.heightCm
        ? {
            ...engine,
            quantity: undefined,
            pieces: Array.from({ length: engine.quantity ?? 1 }, () => ({
              widthCm: engine.widthCm as number,
              heightCm: engine.heightCm as number,
            })),
          }
        : engine;
    let priced: PricedLine;
    try {
      priced = priceLine(catalog, input);
    } catch (e) {
      if (!(e instanceof PricingError)) throw e;
      throw new QuoteError(e.code, 422, "No se pudo calcular la línea", {
        line: i,
        ...(e.maxAllowedBp === undefined ? {} : { maxAllowedBp: e.maxAllowedBp }),
      });
    }
    const pieces = input.pieces ?? [];
    const measures = pieces.length
      ? pieces.map((p) => `${p.widthCm} × ${p.heightCm}`).join(", ")
      : input.widthCm && input.heightCm
        ? `${input.widthCm} × ${input.heightCm}`
        : "";
    const perM2 = priced.unit === "m2";
    const row = {
      productId: product.id,
      position: i,
      room: room ?? null,
      fabric: fabric ?? null,
      description: `Suministro e instalación de ${product.name}${measures && ` — ${measures} cm`}`,
      unit: priced.unit,
      quantity: perM2 ? pieces.length : priced.quantity,
      areaCm2: perM2 ? priced.quantity * 100 : null, // m² × 100 → cm² (área cobrada)
      widthCm: input.widthCm ?? null,
      heightCm: input.heightCm ?? null,
      motorized: !!input.motorized,
      valance: !!input.valance,
      twoWay: !!input.twoWay,
      unitPriceCents: priced.unitPriceCents,
      extraDiscountBp: priced.extraDiscountBp,
      extraDiscountCents: priced.extraDiscountCents,
      lineTotalCents: priced.totalCents,
      priceSnapshot: {
        input: { ...input, ...(room ? { room } : {}), ...(fabric ? { fabric } : {}) },
        priced,
      },
    };
    const ints = [
      row.quantity,
      row.areaCm2 ?? 0,
      row.unitPriceCents,
      row.extraDiscountCents,
      row.lineTotalCents,
    ];
    if (ints.some((v) => v > INT4_MAX)) throw outOfRange({ line: i });
    return row;
  });
}

/** Montos de la cotización (BR-08, BR-09) con la zona y los ajustes vigentes en la BD. */
async function amounts(
  database: Db | Tx,
  lines: readonly { lineTotalCents: number }[],
  zoneId: string | null,
  extraVisits: number,
) {
  let zoneSurchargeCents = 0;
  if (zoneId) {
    const [zone] = await database
      .select({ cents: zones.surchargeCents })
      .from(zones)
      .where(eq(zones.id, zoneId));
    if (!zone) throw invalid("Zona inexistente", { field: "zoneId" });
    zoneSurchargeCents = zone.cents;
  }
  const [itbmsBp, visitPriceCents] = await Promise.all([
    intSetting(database, "itbms_bp"),
    intSetting(database, "visit_price_cents"),
  ]);
  // Ajustes corruptos son un error del servidor (500); con ajustes sanos, un desborde viene de los datos.
  if (itbmsBp > 10_000 || visitPriceCents < 0 || itbmsBp < 0)
    throw new Error("Ajustes itbms_bp o visit_price_cents fuera de rango");
  try {
    return quoteTotals(
      lines.map((l) => ({ totalCents: l.lineTotalCents })),
      { zoneSurchargeCents, extraVisits, visitPriceCents, itbmsBp },
    );
  } catch (e) {
    if (e instanceof PricingError) throw e; // extraVisits ya lo valida Zod
    throw outOfRange();
  }
}

/** Vence en la BD lo que pasó su fecha (BR-11): se llama antes de leer o cambiar cotizaciones. */
async function expireDue(database: Db | Tx, today: string) {
  await database
    .update(quotes)
    .set({ status: "expired", updatedAt: new Date() })
    .where(and(inArray(quotes.status, ["draft", "sent"]), lt(quotes.validUntil, today)));
}

// Bloqueo de fila: las creaciones simultáneas se ordenan y un rollback no deja hueco (BR-13).
async function takeNumber(tx: Tx): Promise<number> {
  const rows = (await tx.execute(
    raw`UPDATE settings SET value = to_jsonb((value #>> '{}')::int + 1)
        WHERE key = 'next_quote_number' RETURNING (value #>> '{}')::int - 1 AS n`,
  )) as unknown as { n: number }[];
  if (!rows[0]) throw new Error("Falta el ajuste next_quote_number (corre bun run db:seed)");
  return rows[0].n;
}

async function intSetting(database: Db | Tx, key: string): Promise<number> {
  const [row] = await database
    .select({ value: settings.value })
    .from(settings)
    .where(eq(settings.key, key));
  if (!Number.isInteger(row?.value))
    throw new Error(`Falta el ajuste ${key} (corre bun run db:seed)`);
  return row?.value as number;
}

const checkValidUntil = (validUntil: string | undefined, issuedAt: string) => {
  if (validUntil !== undefined && validUntil < issuedAt)
    throw invalid("La vigencia no puede terminar antes de la emisión");
};

async function insertDraft(
  database: Db,
  userId: string,
  data: {
    customer: typeof customers.$inferInsert;
    lines: readonly ParsedLine[];
    sourceText?: string | null;
    validUntil?: string;
    zoneId?: string | null;
    extraVisits?: number;
  },
  today: string,
) {
  checkValidUntil(data.validUntil, today);
  const lines = priceLines(await loadCatalog(database), data.lines);
  const zoneId = data.zoneId ?? null;
  const extraVisits = data.extraVisits ?? 0;
  const totals = await amounts(database, lines, zoneId, extraVisits);
  const validUntil = data.validUntil ?? addDays(today, await intSetting(database, "validity_days"));
  const id = await database.transaction(async (tx) => {
    // Fila propia por cotización: editar un borrador nunca cambia el cliente de otra (BR-12).
    const [customer] = await tx
      .insert(customers)
      .values(data.customer)
      .returning({ id: customers.id });
    const customerId = customer?.id;
    const [quote] = await tx
      .insert(quotes)
      .values({
        number: await takeNumber(tx),
        userId,
        customerId: customerId as string,
        sourceText: data.sourceText ?? null,
        issuedAt: today,
        validUntil,
        zoneId,
        extraVisits,
        ...totals,
      })
      .returning({ id: quotes.id });
    const quoteId = quote?.id as string;
    await tx.insert(quoteLines).values(lines.map((l) => ({ ...l, quoteId })));
    return quoteId;
  });
  return getQuote(database, id, today);
}

const previewSchema = z.strictObject({
  lines: editable.lines,
  zoneId: editable.zoneId,
  extraVisits: editable.extraVisits,
});

/** QuoteTotals sin guardar nada: líneas con el catálogo vigente y montos con zona y ajustes de la BD. */
export async function previewQuote(database: Db, input: unknown) {
  const data = parse(previewSchema, input);
  const lines = priceLines(await loadCatalog(database), data.lines);
  const totals = await amounts(database, lines, data.zoneId ?? null, data.extraVisits ?? 0);
  return {
    lines: lines.map((l) => ({
      description: l.description,
      unit: l.unit,
      quantity: l.quantity,
      unitPriceCents: l.unitPriceCents,
      extraDiscountCents: l.extraDiscountCents,
      lineTotalCents: l.lineTotalCents,
      components: l.priceSnapshot.priced.components,
    })),
    ...totals,
  };
}

/** Crea un borrador con número correlativo (BR-13) y vigencia por defecto (BR-11). */
export async function createQuote(database: Db, userId: string, input: unknown, today: string) {
  return insertDraft(database, userId, parse(createSchema, input), today);
}

export async function getQuote(database: Db, id: string, today: string) {
  if (!z.uuid().safeParse(id).success) throw notFound();
  await expireDue(database, today);
  const [row] = await database
    .select()
    .from(quotes)
    .innerJoin(customers, eq(quotes.customerId, customers.id))
    .where(eq(quotes.id, id));
  if (!row) throw notFound();
  const lines = await database
    .select()
    .from(quoteLines)
    .where(eq(quoteLines.quoteId, id))
    .orderBy(asc(quoteLines.position));
  return { ...row.quotes, customer: row.customers, lines };
}

export const MAX_LIST = 200;

/** Historial, más reciente primero; `limit` entre 1 y MAX_LIST. */
export async function listQuotes(
  database: Db,
  status: QuoteStatus | undefined,
  today: string,
  limit = 50,
) {
  await expireDue(database, today);
  return database
    .select({
      id: quotes.id,
      number: quotes.number,
      status: quotes.status,
      customerName: customers.name,
      totalCents: quotes.totalCents,
      issuedAt: quotes.issuedAt,
      validUntil: quotes.validUntil,
    })
    .from(quotes)
    .innerJoin(customers, eq(quotes.customerId, customers.id))
    .where(status ? eq(quotes.status, status) : undefined)
    .orderBy(desc(quotes.number))
    .limit(Math.min(limit, MAX_LIST));
}

/** Solo el borrador se edita (BR-12); las líneas nuevas se recalculan con el catálogo vigente. */
export async function updateQuote(database: Db, id: string, input: unknown, today: string) {
  const data = parse(updateSchema, input);
  const current = await getQuote(database, id, today); // vence antes y da NOT_FOUND
  if (current.status !== "draft") throw invalidState(current.status);
  const lines = data.lines && priceLines(await loadCatalog(database), data.lines);
  await database.transaction(async (tx) => {
    // Todo lo que depende de la fila se lee con el bloqueo: dos PATCH cruzados no se pisan.
    const [locked] = await tx.select().from(quotes).where(eq(quotes.id, id)).for("update");
    if (locked?.status !== "draft") throw invalidState(locked?.status ?? "inexistente");
    // Ni antes de la emisión ni antes de hoy: no se puede editar una vigencia ya vencida.
    checkValidUntil(data.validUntil, locked.issuedAt > today ? locked.issuedAt : today);
    const zoneId = data.zoneId === undefined ? locked.zoneId : data.zoneId;
    const extraVisits = data.extraVisits ?? locked.extraVisits;
    // Líneas sin editar: sus montos congelados; zona, visitas e ITBMS con los ajustes vigentes.
    const kept =
      lines ??
      (await tx
        .select({ lineTotalCents: quoteLines.lineTotalCents })
        .from(quoteLines)
        .where(eq(quoteLines.quoteId, id)));
    const totals = await amounts(tx, kept, zoneId, extraVisits);
    // Drizzle omite las claves undefined: solo cambia lo enviado.
    if (data.customer && Object.keys(data.customer).length)
      await tx.update(customers).set(data.customer).where(eq(customers.id, locked.customerId));
    if (lines) {
      await tx.delete(quoteLines).where(eq(quoteLines.quoteId, id));
      await tx.insert(quoteLines).values(lines.map((l) => ({ ...l, quoteId: id })));
    }
    await tx
      .update(quotes)
      .set({
        updatedAt: new Date(),
        zoneId,
        extraVisits,
        ...totals,
        ...(data.sourceText === undefined ? {} : { sourceText: data.sourceText }),
        ...(data.validUntil === undefined ? {} : { validUntil: data.validUntil }),
      })
      .where(eq(quotes.id, id));
  });
  return getQuote(database, id, today);
}

/** Cambio de estado por compare-and-set: dos cambios simultáneos no pisan uno al otro. */
export async function changeStatus(database: Db, id: string, to: QuoteStatus, today: string) {
  const current = await getQuote(database, id, today);
  if (!canTransition(current.status, to)) throw invalidState(current.status);
  const updated = await database
    .update(quotes)
    .set({ status: to, updatedAt: new Date() })
    .where(and(eq(quotes.id, id), eq(quotes.status, current.status)))
    .returning({ id: quotes.id });
  if (!updated.length) throw invalidState("modificada por otro cambio");
  return getQuote(database, id, today);
}

/** Re-cotizar una vencida (BR-11): nueva cotización con copia del cliente, mismas líneas y precios vigentes. */
export async function requote(database: Db, id: string, userId: string, today: string) {
  const old = await getQuote(database, id, today);
  if (old.status !== "expired") throw invalidState(old.status);
  const lines = old.lines.map((l) => (l.priceSnapshot as { input: StoredInput }).input);
  return insertDraft(
    database,
    userId,
    {
      customer: {
        name: old.customer.name,
        phone: old.customer.phone,
        address: old.customer.address,
        taxId: old.customer.taxId,
      },
      lines: parse(z.array(lineSchema), lines),
      sourceText: old.sourceText,
      zoneId: old.zoneId,
      extraVisits: old.extraVisits,
    },
    today,
  );
}

export const statusSchema = z.enum(quoteStatuses);
