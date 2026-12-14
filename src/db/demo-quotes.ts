// Cotizaciones de ejemplo (`bun run db:demo-quotes`): historial y detalle para la demo.
// Por defecto solo BD local; una BD remota exige DEMO_QUOTES_REMOTE=si. `--borrar` las quita.
// Montos siempre del motor: se crean con createQuote/changeStatus contra el catálogo activo de la BD.
import { asc, eq, inArray } from "drizzle-orm";
import type { Catalog, Category, Product } from "../domain/pricing/types";
import { addDays, type QuoteStatus, todayInPanama } from "../domain/quotes";
import { loadCatalog } from "./catalog";
import { db as defaultDb, sql } from "./client";
import { changeStatus, createQuote, previewQuote, QuoteError } from "./quotes";
import { customers, quotes, users } from "./schema";

type Db = typeof defaultDb;
type Env = Record<string, string | undefined>;

/**
 * Nunca con NODE_ENV=production. Contra una BD remota (Render) solo con DEMO_QUOTES_REMOTE=si:
 * los ejemplos consumen números correlativos reales.
 */
export function assertLocalTarget(env: Env) {
  if (env.NODE_ENV === "production")
    throw new Error("db:demo-quotes no corre con NODE_ENV=production");
  let host = "";
  try {
    const url = new URL(env.DATABASE_URL ?? "");
    // ?host= / ?hostaddr= redirigen la conexión en libpq: el host real ya no sería el de la URL.
    const redirected = [...url.searchParams.keys()].some((k) => /^host(addr)?$/i.test(k));
    if (!redirected) host = url.hostname;
  } catch {}
  if (["localhost", "127.0.0.1", "[::1]"].includes(host)) return;
  if (env.DEMO_QUOTES_REMOTE === "si" && env.DATABASE_URL) return;
  throw new Error(
    "db:demo-quotes solo corre contra una BD local (localhost, 127.0.0.1 o ::1); para una remota define DEMO_QUOTES_REMOTE=si",
  );
}

interface LineSpec {
  categories: Category[]; // la primera que exista en el catálogo activo
  motorized?: boolean;
  valance?: boolean;
  twoWay?: boolean;
  discount?: boolean;
  room: string;
  fabric?: string;
}
interface Sample {
  name: string;
  phone: string;
  address: string;
  lines: LineSpec[];
  status: QuoteStatus;
  daysAgo: number; // solo las finales se fechan atrás: un borrador viejo vencería solo
}

const SAMPLES: Sample[] = [
  {
    name: "Ana Pérez (ejemplo)",
    phone: "0000-1001",
    address: "PH Ejemplo, Costa del Este",
    status: "expired",
    daysAgo: 45,
    lines: [{ categories: ["roller_volume", "roller"], room: "Oficina" }],
  },
  {
    name: "Carlos Gómez (ejemplo)",
    phone: "0000-1002",
    address: "Casa 12, El Dorado",
    status: "accepted",
    daysAgo: 20,
    lines: [
      { categories: ["roller"], motorized: true, valance: true, room: "Sala", fabric: "Blanco" },
      { categories: ["roller"], room: "Recámara principal", fabric: "Gris" },
    ],
  },
  {
    name: "Lucía Herrera (ejemplo)",
    phone: "0000-1003",
    address: "Torre Ejemplo, San Francisco",
    status: "rejected",
    daysAgo: 14,
    lines: [{ categories: ["curtain"], twoWay: true, room: "Comedor", fabric: "Lino" }],
  },
  {
    name: "Restaurante La Brisa (ejemplo)",
    phone: "0000-1004",
    address: "Calle Ejemplo, Casco Antiguo",
    status: "accepted",
    daysAgo: 9,
    lines: [{ categories: ["awning"], motorized: true, room: "Terraza" }],
  },
  {
    name: "Marta Castillo (ejemplo)",
    phone: "0000-1005",
    address: "PH Demo, Punta Pacífica",
    status: "sent",
    daysAgo: 2,
    lines: [
      { categories: ["roller"], discount: true, room: "Estudio", fabric: "Beige" },
      { categories: ["film"], room: "Ventanal" },
    ],
  },
  {
    name: "Jorge Ríos (ejemplo)",
    phone: "0000-1006",
    address: "Casa 4, Clayton",
    status: "sent",
    daysAgo: 1,
    lines: [{ categories: ["film"], room: "Sala" }],
  },
  {
    name: "Oficinas Delta (ejemplo)",
    phone: "0000-1007",
    address: "Edificio Ejemplo, Obarrio",
    status: "draft",
    daysAgo: 0,
    lines: [
      { categories: ["curtain"], room: "Recepción", fabric: "Blackout" },
      { categories: ["roller"], room: "Sala de juntas" },
    ],
  },
  {
    name: "Sofía Vargas (ejemplo)",
    phone: "0000-1008",
    address: "PH Ejemplo, Condado del Rey",
    status: "draft",
    daysAgo: 0,
    lines: [{ categories: ["roller"], motorized: true, room: "Recámara", fabric: "Blanco" }],
  },
];

const PATH: Partial<Record<QuoteStatus, QuoteStatus[]>> = {
  sent: ["sent"],
  accepted: ["sent", "accepted"],
  rejected: ["sent", "rejected"],
  expired: ["expired"],
};

/** Medida de una celda fabricable cerca del centro de la tabla, en cm que caen en esa celda. */
function gridMeasure(catalog: Catalog, product: Product) {
  const grid = catalog.priceGrids[product.id];
  if (!grid) return undefined;
  const toCm = (v: number) => (grid.unit === "inch" ? Math.floor(v * 2.54) : v);
  for (let h = Math.floor(grid.heights.length / 2); h >= 0; h--)
    for (let w = Math.floor(grid.widths.length / 2); w >= 0; w--)
      if (grid.cells[h]?.[w] != null)
        return {
          widthCm: toCm(grid.widths[w] as number),
          heightCm: toCm(grid.heights[h] as number),
        };
  return undefined;
}

/** Variantes de la línea de más completa a más simple: la primera que el motor acepta se usa. */
function variants(catalog: Catalog, product: Product, spec: LineSpec) {
  const base: Record<string, unknown> = { productId: product.id, room: spec.room };
  if (spec.fabric) base.fabric = spec.fabric;
  if (product.pricingModel === "grid")
    Object.assign(base, gridMeasure(catalog, product), { quantity: 2 });
  else if (product.pricingModel === "per_m2")
    Object.assign(base, { widthCm: 120, heightCm: 150, quantity: 3 });
  else base.quantity = 2;

  const extras: Record<string, unknown> = {};
  if (spec.motorized) {
    const motor = catalog.accessories.find(
      (a) =>
        a.active &&
        a.pricing === "fixed" &&
        a.appliesTo === product.category &&
        (a.kind === "motor" || a.kind === "awning_motor"),
    );
    if (motor) Object.assign(extras, { motorized: true, accessoryIds: [motor.id] });
  }
  if (spec.valance) extras.valance = true;
  if (spec.twoWay) extras.twoWay = true;
  const group = catalog.discountGroups.find((g) => g.id === product.discountGroupId);
  const room = group ? group.maxBp - group.standardBp : 0;
  // Mitad del margen del grupo, redondeada a 1 punto porcentual; si choca con un accesorio, 1 %.
  const discounts =
    spec.discount && room > 0 ? [Math.max(100, Math.floor(room / 200) * 100), 100] : [];
  return [
    ...discounts.map((bp) => ({ ...base, ...extras, extraDiscountBp: bp })),
    { ...base, ...extras },
    base,
  ];
}

async function buildLine(database: Db, catalog: Catalog, spec: LineSpec) {
  const category = spec.categories.find((c) => catalog.products.some((p) => p.category === c));
  const candidates = catalog.products
    .filter((p) => p.category === category)
    .sort((a, b) => a.name.localeCompare(b.name));
  for (const product of candidates)
    for (const line of variants(catalog, product, spec)) {
      try {
        await previewQuote(database, { lines: [line] });
        return line;
      } catch (e) {
        if (!(e instanceof QuoteError)) throw e;
      }
    }
  return undefined;
}

/** Idempotente: omite cada ejemplo cuyo cliente "(ejemplo)" ya existe. Devuelve lo creado. */
export async function seedDemoQuotes(database: Db = defaultDb, today = todayInPanama()) {
  const catalog = await loadCatalog(database);
  if (!catalog.products.length)
    throw new Error("No hay productos activos: corre bun run db:seed o bun run catalog:import");
  const [user] = await database
    .select({ id: users.id })
    .from(users)
    .orderBy(asc(users.role)) // "admin" antes que "staff"
    .limit(1);
  if (!user)
    throw new Error(
      "No hay usuarios: crea el admin con ADMIN_EMAIL/ADMIN_PASSWORD bun run db:seed",
    );
  const existing = await database
    .select({ name: customers.name })
    .from(customers)
    .where(
      inArray(
        customers.name,
        SAMPLES.map((s) => s.name),
      ),
    );
  const done = new Set(existing.map((c) => c.name));

  const created: { number: number; customer: string; status: QuoteStatus }[] = [];
  // Más antiguas primero: el número correlativo sigue el orden de las fechas.
  for (const s of [...SAMPLES].sort((a, b) => b.daysAgo - a.daysAgo)) {
    if (done.has(s.name)) continue;
    const lines = [];
    for (const spec of s.lines) {
      const line = await buildLine(database, catalog, spec);
      if (line) lines.push(line);
    }
    if (!lines.length) {
      console.warn(`Sin productos para «${s.name}»: se omite`);
      continue;
    }
    const issued = addDays(today, -s.daysAgo);
    let quote = await createQuote(
      database,
      user.id,
      { customer: { name: s.name, phone: s.phone, address: s.address }, lines },
      issued,
    );
    // Los cambios de estado ocurren el día de emisión: antes de que la vigencia la venza.
    for (const to of PATH[s.status] ?? [])
      quote = await changeStatus(database, quote.id, to, issued);
    created.push({ number: quote.number, customer: s.name, status: quote.status });
  }
  return created;
}

/** Borra solo los ejemplos (clientes con los nombres exactos de SAMPLES) y sus líneas. */
export async function deleteDemoQuotes(database: Db = defaultDb) {
  return database.transaction(async (tx) => {
    const sample = await tx
      .select({ id: customers.id })
      .from(customers)
      .where(
        inArray(
          customers.name,
          SAMPLES.map((s) => s.name),
        ),
      );
    let deleted = 0;
    for (const { id } of sample) {
      // quote_lines se borra en cascada.
      deleted += (await tx.delete(quotes).where(eq(quotes.customerId, id)).returning()).length;
      await tx.delete(customers).where(eq(customers.id, id));
    }
    return deleted;
  });
}

if (import.meta.main) {
  try {
    assertLocalTarget(Bun.env);
    if (Bun.argv.includes("--borrar")) {
      console.log(`db:demo-quotes --borrar: ${await deleteDemoQuotes()} cotizaciones borradas`);
    } else {
      const created = await seedDemoQuotes();
      // Sin montos en la salida: la BD puede tener el catálogo real.
      for (const q of created) console.log(`N.º ${q.number}  ${q.status.padEnd(8)}  ${q.customer}`);
      console.log(`db:demo-quotes: ${created.length} cotizaciones creadas`);
    }
  } finally {
    await sql.close();
  }
}
