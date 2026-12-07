import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ensureCredentials } from "./credentials";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

/** Crea el admin [DEMO] y carga el catálogo DEMO antes de las pruebas. */
export default function globalSetup() {
  const { email } = ensureCredentials();
  const result = spawnSync("bun", ["e2e/seed.ts"], {
    cwd: ROOT,
    env: process.env,
    stdio: "inherit",
  });
  if (result.error || result.status !== 0) {
    const detail = result.error?.message ?? `salió con código ${result.status}`;
    throw new Error(`No se pudo preparar la BD E2E (admin ${email}): ${detail}`);
  }
}
