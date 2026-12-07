// Prepara la BD de las E2E: catálogo DEMO y admin [DEMO] con las credenciales de e2e/.auth/.
// Solo usa datos [DEMO]: `seedDemo` con entorno vacío ignora PRIVATE_DATA_DIR y NODE_ENV.
import { eq } from "drizzle-orm";
import { normalizeEmail } from "../src/api/auth";
import { db, sql } from "../src/db/client";
import { users } from "../src/db/schema";
import { seedDemo } from "../src/db/seed";
import { ensureCredentials } from "./credentials";

const { email, password } = ensureCredentials();
await seedDemo(db, {});

const normalized = normalizeEmail.parse(email);
const passwordHash = await Bun.password.hash(password);
const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, normalized));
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
await sql.close();
console.log(`E2E: BD lista; admin ${normalized}`);
