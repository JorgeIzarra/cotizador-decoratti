/**
 * URL de la BD aislada de las E2E. Si existe `E2E_DATABASE_URL` se usa esa; si no,
 * se deriva de `DATABASE_URL` cambiando el nombre a `decoratti_e2e` (mismo host y credenciales).
 * El nombre debe contener "e2e" para que las pruebas nunca escriban en la BD de desarrollo.
 */
export function e2eDatabaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  const base = env.E2E_DATABASE_URL ?? env.DATABASE_URL;
  if (!base)
    throw new Error(
      "Falta DATABASE_URL o E2E_DATABASE_URL: las E2E necesitan PostgreSQL (docker compose up -d db).",
    );
  const url = new URL(base);
  if (!env.E2E_DATABASE_URL) url.pathname = "/decoratti_e2e";
  const name = url.pathname.replace(/^\//, "");
  if (!/e2e/i.test(name))
    throw new Error(
      `La base E2E debe tener "e2e" en el nombre para no tocar datos de desarrollo: "${name}".`,
    );
  return url.toString();
}
