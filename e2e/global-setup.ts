import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { e2eDatabaseUrl } from "./config";
import { ensureCredentials } from "./credentials";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

/** Crea la BD aislada, el admin [DEMO] y carga el catálogo DEMO antes de las pruebas. */
export default function globalSetup() {
  const { email } = ensureCredentials();
  const databaseUrl = e2eDatabaseUrl();
  const result = spawnSync("bun", ["e2e/seed.ts"], {
    cwd: ROOT,
    env: { ...process.env, DATABASE_URL: databaseUrl, E2E_DATABASE_URL: databaseUrl },
    stdio: "inherit",
  });
  if (result.error || result.status !== 0) {
    const detail = result.error?.message ?? `salió con código ${result.status}`;
    throw new Error(`No se pudo preparar la BD E2E (admin ${email}): ${detail}`);
  }
}
