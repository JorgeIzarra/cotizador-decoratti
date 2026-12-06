import { migrate } from "drizzle-orm/bun-sql/migrator";
import { db, sql } from "./client";

export const runMigrations = (database = db) => migrate(database, { migrationsFolder: "drizzle" });

if (import.meta.main) {
  await runMigrations();
  await sql.close();
  console.log("Migraciones aplicadas");
}
