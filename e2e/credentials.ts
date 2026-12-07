// Credenciales [DEMO] de la sesión E2E. Se generan una vez en e2e/.auth/ (ignorado por Git);
// nunca son credenciales reales. E2E_ADMIN_EMAIL/E2E_ADMIN_PASSWORD las pueden fijar.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const AUTH_DIR = fileURLToPath(new URL(".auth/", import.meta.url));
export const CREDENTIALS_FILE = join(AUTH_DIR, "credentials.json");

export type Credentials = { email: string; password: string };

/** Devuelve las credenciales del entorno o del archivo; si no existen, las genera. */
export function ensureCredentials(): Credentials {
  const email = process.env.E2E_ADMIN_EMAIL;
  const password = process.env.E2E_ADMIN_PASSWORD;
  if (email && password) return { email, password };
  try {
    return JSON.parse(readFileSync(CREDENTIALS_FILE, "utf8")) as Credentials;
  } catch {
    const generated = { email: "e2e-admin@demo.test", password: crypto.randomUUID() };
    mkdirSync(dirname(CREDENTIALS_FILE), { recursive: true });
    writeFileSync(CREDENTIALS_FILE, JSON.stringify(generated, null, 2));
    return generated;
  }
}

/** Para las pruebas: el archivo ya existe porque lo creó globalSetup. */
export function loadCredentials(): Credentials {
  try {
    return JSON.parse(readFileSync(CREDENTIALS_FILE, "utf8")) as Credentials;
  } catch {
    throw new Error(
      "Faltan las credenciales E2E: ejecuta Playwright para que globalSetup cree e2e/.auth/.",
    );
  }
}
