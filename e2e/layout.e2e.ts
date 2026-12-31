import { expect, type Page, type TestInfo, test } from "@playwright/test";
import { loadCredentials } from "./credentials";
import { capture } from "./evidence";

// Auditoría UX (PR 1): nada se desborda a lo ancho y los campos en pareja no se montan.
// clientWidth y no innerWidth: en emulación móvil innerWidth crece con el desborde.
const noHorizontalOverflow = async (page: Page) => {
  // Como texto: el tsconfig no incluye la lib DOM.
  const [scroll, width] = await page.evaluate<[number, number]>(
    "[document.documentElement.scrollWidth, document.documentElement.clientWidth]",
  );
  expect(scroll).toBeLessThanOrEqual(width);
};

const login = async (page: Page, testInfo: TestInfo) => {
  const { email, password } = loadCredentials();
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Iniciar sesión", level: 1 })).toBeVisible();
  await noHorizontalOverflow(page);
  await capture(page, testInfo, "1-inicio-sesion");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Cotizaciones", level: 1 })).toBeVisible();
};

test("login, catálogo y detalle sin desborde; «Vigente hasta» y «Visitas extra» lado a lado sin montarse", async ({
  page,
}, testInfo) => {
  await login(page, testInfo);

  await page.goto("/catalog");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await noHorizontalOverflow(page);
  await capture(page, testInfo, "6-catalogo");

  await page.goto("/quotes/new");
  await page.getByLabel("Pedido").fill("1 roller demo de 1.27 x 1.52 para la sala");
  await page.getByRole("button", { name: "Interpretar pedido" }).click();
  await page.getByRole("button", { name: "Aprobar líneas" }).click();
  await page.getByLabel("Cliente").fill(`Cliente layout ${testInfo.project.name} ${Date.now()}`);
  await page.getByRole("button", { name: "Guardar borrador" }).click();
  await page.waitForURL(/\/quotes\/[0-9a-f-]{36}$/);
  await noHorizontalOverflow(page);

  // UX P1-4: los datos del cliente van plegados; se abren para medir los campos.
  await expect(page.getByLabel("Vigente hasta")).toBeHidden();
  await page.getByText("Datos del cliente").click();
  await expect(page.getByLabel("Vigente hasta")).toBeVisible();
  await noHorizontalOverflow(page);
  const date = await page.getByLabel("Vigente hasta").boundingBox();
  const visits = await page.getByLabel("Visitas extra").boundingBox();
  expect(date && visits).toBeTruthy();
  if (!date || !visits) return;
  // Misma fila y sin solaparse: la fecha termina antes de que empiecen las visitas.
  expect(Math.abs(date.y - visits.y)).toBeLessThan(2);
  expect(date.x + date.width).toBeLessThanOrEqual(visits.x);
});
