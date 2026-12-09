// Prepara la BD aislada de las E2E: la crea si falta, migra, siembra el catálogo DEMO
// y el admin [DEMO] con las credenciales de e2e/.auth/. Nunca usa la BD de desarrollo.
import { SQL } from "bun";
import { eq } from "drizzle-orm";
import { normalizeEmail } from "../src/api/auth";
import { createClient } from "../src/db/client";
import { runMigrations } from "../src/db/migrate";
import { users } from "../src/db/schema";
import { seedDemo } from "../src/db/seed";
import { e2eDatabaseUrl } from "./config";
import { ensureCredentials } from "./credentials";

const url = e2eDatabaseUrl();
const name = new URL(url).pathname.slice(1);

// 1. Crear la base si no existe, desde la base de mantenimiento del mismo servidor.
const maintenance = new URL(url);
maintenance.pathname = "/postgres";
const maintenanceSql = new SQL({ url: maintenance.toString(), connectionTimeout: 2 });
try {
  const [existing] = await maintenanceSql`SELECT 1 FROM pg_database WHERE datname = ${name}`;
  if (!existing) await maintenanceSql.unsafe(`CREATE DATABASE "${name.replaceAll('"', '""')}"`);
} finally {
  await maintenanceSql.close();
}

// 2. Migrar y sembrar solo la BD aislada.
const { db, sql } = createClient(url);
try {
  await runMigrations(db);
  await seedDemo(db, {});
  const { email, password } = ensureCredentials();
  const normalized = normalizeEmail.parse(email);
  const passwordHash = await Bun.password.hash(password);
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, normalized));
  if (existing) {
    await db.update(users).set({ passwordHash }).where(eq(users.id, existing.id));
  } else {
    await db.insert(users).values({
      email: normalized,
      name: "Admin E2E [DEMO]",
      passwordHash,
      role: "admin",
    });
  }
  console.log(`E2E: BD aislada ${name} lista; admin ${normalized}`);
} finally {
  await sql.close();
}
