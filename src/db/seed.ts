// Seed mínimo [DEMO]: solo ajustes generales. El catálogo DEMO llega con su propio issue (fase 2).

import { db, sql } from "./client";
import { settings } from "./schema";

const DEMO_SETTINGS = [
  { key: "itbms_bp", value: 700 },
  { key: "validity_days", value: 15 },
  { key: "next_quote_number", value: 1 },
  { key: "seller_name", value: "Vendedor DEMO" },
];

await db.insert(settings).values(DEMO_SETTINGS).onConflictDoNothing();
await sql.close();
console.log(`Seed [DEMO]: ${DEMO_SETTINGS.length} ajustes`);
