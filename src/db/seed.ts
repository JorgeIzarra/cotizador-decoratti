// Seed mínimo [DEMO]: solo ajustes generales. El catálogo DEMO llega con su propio issue (fase 2).
import { db, sql } from "./client";
import { settings } from "./schema";

const DEMO_SETTINGS = [
  { key: "itbms_bp", value: 700 },
  { key: "validity_days", value: 15 },
  { key: "next_quote_number", value: 3056 }, // correlativo de data-model.md / AC-21
  { key: "seller_name", value: "Vendedor DEMO" },
];

/** Idempotente: no pisa ajustes ya existentes. */
export async function seedDemo(database = db) {
  await database.insert(settings).values(DEMO_SETTINGS).onConflictDoNothing();
}

if (import.meta.main) {
  await seedDemo();
  await sql.close();
  console.log(`Seed [DEMO]: ${DEMO_SETTINGS.length} ajustes`);
}
