// Seed mínimo [DEMO]: ajustes generales, catálogo DEMO (si no hay catálogo) y admin inicial.
import { join } from "node:path";
import { z } from "zod";
import { normalizeEmail } from "../api/auth";
import { companyHeaderSchema } from "../pdf/document";
import { DEMO_CATALOG_DIR, importCatalog, readCatalogDir } from "./catalog";
import { db, sql } from "./client";
import { products, settings, users } from "./schema";

const DEMO_SETTINGS = [
  { key: "itbms_bp", value: 700 },
  { key: "validity_days", value: 15 },
  { key: "visit_price_cents", value: 1500 }, // BR-09 [DEMO] hasta P-06
  { key: "next_quote_number", value: 3056 }, // correlativo de data-model.md / AC-21
  { key: "seller_name", value: "Vendedor DEMO" },
  {
    key: "company_header", // BR-14; el real viene de $PRIVATE_DATA_DIR/company.json
    value: {
      name: "Negocio DEMO",
      phones: "0000-0000",
      email: "demo@example.com",
      taxId: "RUC DEMO",
    },
  },
];

const companyFileSchema = companyHeaderSchema.extend({
  seller: z.string().trim().min(1).max(200).optional(),
});

/** Encabezado real del PDF (y vendedora) desde la carpeta privada, si existe; siempre lo actualiza. */
async function seedCompanyHeader(database: typeof db, dir: string) {
  const file = Bun.file(join(dir, "company.json"));
  if (!(await file.exists())) return false;
  const { seller, ...header } = companyFileSchema.parse(await file.json());
  const rows = [
    { key: "company_header", value: header },
    ...(seller ? [{ key: "seller_name", value: seller }] : []),
  ];
  for (const row of rows)
    await database
      .insert(settings)
      .values(row)
      .onConflictDoUpdate({ target: settings.key, set: { value: row.value } });
  return true;
}

/**
 * Idempotente: no pisa ajustes ya existentes. El catálogo DEMO solo entra si no hay productos
 * y no es producción (NODE_ENV=production o PRIVATE_DATA_DIR definido): ahí va `catalog:import`.
 */
export async function seedDemo(database = db, env: Record<string, string | undefined> = Bun.env) {
  await database.insert(settings).values(DEMO_SETTINGS).onConflictDoNothing();
  const company = env.PRIVATE_DATA_DIR && (await seedCompanyHeader(database, env.PRIVATE_DATA_DIR));
  if (!company && env.NODE_ENV === "production")
    console.warn("Sin $PRIVATE_DATA_DIR/company.json: los PDF salen con el encabezado [DEMO]");
  if (env.NODE_ENV === "production" || env.PRIVATE_DATA_DIR) {
    console.warn(
      "Producción o PRIVATE_DATA_DIR definido: no se carga el catálogo DEMO (usa catalog:import)",
    );
    return;
  }
  const [anyProduct] = await database.select({ id: products.id }).from(products).limit(1);
  if (!anyProduct) await importCatalog(database, await readCatalogDir(DEMO_CATALOG_DIR));
}

const adminEnv = z.object({
  ADMIN_EMAIL: normalizeEmail,
  ADMIN_PASSWORD: z.string().min(12).max(200),
  ADMIN_NAME: z.string().trim().optional(),
});

/** Crea el admin inicial desde el entorno. Si el correo ya existe no lo toca. */
export async function seedAdmin(database = db, env: Record<string, string | undefined> = Bun.env) {
  if (!env.ADMIN_EMAIL && !env.ADMIN_PASSWORD) return false;
  const parsed = adminEnv.safeParse(env);
  if (!parsed.success) {
    // Solo los nombres de las variables: nunca sus valores.
    const fields = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Variables inválidas para el admin inicial: ${fields}`);
  }
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password, ADMIN_NAME: name } = parsed.data;
  await database
    .insert(users)
    .values({
      email,
      name: name || "Administradora",
      passwordHash: await Bun.password.hash(password),
      role: "admin",
    })
    .onConflictDoNothing({ target: users.email });
  return true;
}

if (import.meta.main) {
  await seedDemo();
  const admin = await seedAdmin();
  await sql.close();
  if (!admin) console.warn("Sin ADMIN_EMAIL/ADMIN_PASSWORD: no se creó el admin inicial");
  console.log(`Seed [DEMO]: ${DEMO_SETTINGS.length} ajustes`);
}
