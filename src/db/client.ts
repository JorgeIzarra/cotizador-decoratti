import { SQL } from "bun";
import { drizzle } from "drizzle-orm/bun-sql";
import * as schema from "./schema";

/** Cliente Bun.SQL (nativo, sin dependencia extra) + Drizzle. La conexión es perezosa. */
export function createClient(url = process.env.DATABASE_URL) {
  const sql = new SQL({ url, connectionTimeout: 2 });
  return { sql, db: drizzle({ client: sql, schema }) };
}

export const { sql, db } = createClient();

/** Sin cliente explícito usa el de DATABASE_URL (y devuelve false si no está definida). */
export async function dbReachable(client?: SQL): Promise<boolean> {
  if (!client && !process.env.DATABASE_URL) return false;
  try {
    await (client ?? sql)`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}
