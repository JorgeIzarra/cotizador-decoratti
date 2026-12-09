import { loadEnvFile } from "node:process";
import { defineConfig, devices } from "@playwright/test";
import { e2eDatabaseUrl } from "./e2e/config";

// Playwright corre con Node y no lee .env: lo cargamos para `bun run test:e2e`.
// En CI las variables vienen del workflow y `loadEnvFile` no las pisa.
try {
  loadEnvFile();
} catch {
  // .env es opcional.
}

const PORT = Number(process.env.E2E_PORT ?? 3100);
const DATABASE_URL = e2eDatabaseUrl();

/**
 * E2E de AC-28: el mismo flujo en teléfono (390 × 844) y PC.
 * El servidor arranca con `LLM_MODE=fake` (sin OpenRouter) y una BD E2E aislada
 * (`E2E_DATABASE_URL` o `decoratti_e2e`, nunca la de desarrollo).
 */
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.e2e.ts",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "telefono",
      // AC-28: viewport de teléfono 390 × 844 con Chromium (el único navegador del CI).
      use: {
        ...devices["iPhone 13"],
        browserName: "chromium",
        viewport: { width: 390, height: 844 },
      },
    },
    { name: "pc", use: { ...devices["Desktop Chrome"] } },
  ],
  globalSetup: "./e2e/global-setup.ts",
  webServer: {
    command: "bun src/index.ts",
    url: `http://localhost:${PORT}/health`,
    // Nunca reutilizar un servidor que pueda estar apuntando a la BD de desarrollo.
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      ...(process.env as Record<string, string>),
      PORT: String(PORT),
      LLM_MODE: "fake",
      DATABASE_URL,
      E2E_DATABASE_URL: DATABASE_URL,
      // Solo para el servidor E2E local; en CI lo define el workflow. Nunca es un secreto real.
      SESSION_SECRET: process.env.SESSION_SECRET || "e2e-only-session-secret-0123456789abcdef",
    },
  },
});
