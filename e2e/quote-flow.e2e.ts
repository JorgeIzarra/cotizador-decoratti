import { writeFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { loadCredentials } from "./credentials";
import { capture, evidencePath } from "./evidence";

// La CSP (script-src/style-src 'self', sin eval) no debe bloquear nada del flujo.
let cspViolations: string[] = [];
test.beforeEach(({ page }) => {
  cspViolations = [];
  // Cualquier error de consola: también htmx:evalDisallowedError (un filtro que necesita eval).
  page.on("console", (m) => {
    if (m.type() === "error" || /Content Security Policy|Refused to/i.test(m.text()))
      cspViolations.push(m.text());
  });
});
test.afterEach(() => {
  expect(cspViolations).toEqual([]);
});

test("AC-33: sin sesión, /quotes/new redirige a /login y los assets se sirven", async ({
  page,
}) => {
  await page.goto("/quotes/new");
  await expect(page).toHaveURL(/\/login$/);
  const asset = await page.request.get("/assets/app.css");
  expect(asset.status()).toBe(200);
});

test("AC-28: texto → revisar → aprobar → PDF en el viewport del proyecto", async ({
  page,
}, testInfo) => {
  const { email, password } = loadCredentials();
  const customer = `Cliente E2E ${testInfo.project.name} ${Date.now()}`;

  // 1. Login con el usuario [DEMO] que crea e2e/seed.ts.
  await page.goto("/login");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Cotizaciones", level: 1 })).toBeVisible();

  // 2. Nueva cotización desde texto; la IA corre en modo fake (nunca llama a OpenRouter).
  await page
    .getByRole("link", { name: "Nueva", exact: true })
    .filter({ visible: true })
    .first()
    .click();
  await expect(page.getByRole("heading", { name: "Nueva cotización", level: 1 })).toBeVisible();
  await page.getByLabel("Pedido").fill("1 roller demo de 1.27 x 1.52 para la sala");
  await capture(page, testInfo, "3-nueva-cotizacion");
  await page.getByRole("button", { name: "Interpretar pedido" }).click();

  // 3. Revisar las líneas propuestas: medidas en cm y producto resuelto del catálogo DEMO.
  await expect(page.getByRole("heading", { name: "Líneas propuestas" })).toBeVisible();
  await expect(page.getByLabel("Producto")).toHaveValue("Roller Línea Demo");
  await expect(page.getByLabel("Cantidad", { exact: true })).toHaveValue("1");
  await expect(page.getByLabel("Ancho (cm)")).toHaveValue("127");
  await expect(page.getByLabel("Alto (cm)")).toHaveValue("152");
  // Al elegir «Motorizado» la tarjeta se actualiza sola: el motor aparece sin aprobar.
  await page.getByLabel("Accionamiento").selectOption({ label: "Motorizado" });
  await expect(page.getByLabel("Motor", { exact: true })).toBeVisible();
  await page.getByLabel("Accionamiento").selectOption({ label: "Manual" });
  await expect(page.getByLabel("Motor", { exact: true })).toBeHidden();
  await page.getByLabel("Ambiente").fill("Sala E2E");
  await capture(page, testInfo, "4-revision-lineas");

  // 4. Aprobar las líneas y guardar el borrador.
  await page.getByRole("button", { name: "Aprobar líneas" }).click();
  await expect(page.getByRole("heading", { name: "1 línea aprobada" })).toBeVisible();
  await page.getByLabel("Cliente").fill(customer);
  await page.getByRole("button", { name: "Guardar borrador" }).click();

  await page.waitForURL(/\/quotes\/[0-9a-f-]{36}$/);
  await expect(page.getByText(customer)).toBeVisible();
  await expect(page.getByText("Borrador", { exact: true })).toBeVisible();
  const quoteId = page.url().split("/").pop() ?? "";
  const quoteNumber = (await page.getByRole("heading", { level: 1 }).textContent())?.match(
    /\d+/,
  )?.[0];
  expect(quoteNumber).toBeTruthy();

  // 5. Detalle: el máximo de descuento adicional por línea sale del grupo del catálogo DEMO.
  // El catálogo [DEMO] es fijo: el total con ITBMS es determinista antes y después del 5 %.
  await expect(page.getByText(/^Máximo \d+(\.\d+)? %$/)).toBeVisible();
  await expect(page.getByText("$62.27", { exact: true })).toBeVisible();
  // UX P1-3: sobre el máximo, el error sale junto al campo y lo escrito se conserva.
  const discount = page.getByLabel("Descuento adicional (%)");
  await discount.fill("90");
  await page.getByRole("button", { name: "Recalcular y guardar" }).click();
  await expect(page.getByText(/escribiste 90 %/)).toBeVisible();
  await expect(discount).toHaveValue("90");
  await expect(discount).toHaveAttribute("aria-invalid", "true");
  await discount.fill("5");
  await page.getByRole("button", { name: "Recalcular y guardar" }).click();
  await expect(page.getByText("Cotización recalculada y guardada.")).toBeVisible();
  await expect(page.getByLabel("Descuento adicional (%)")).toHaveValue("5");
  await expect(page.getByText("$59.96", { exact: true })).toBeVisible();
  await expect(page.getByText("$62.27", { exact: true })).toHaveCount(0);
  await capture(page, testInfo, "5-detalle");

  // 6. Cambio de estado: borrador → enviada → aceptada (BR-12).
  await page.getByRole("button", { name: "Marcar como enviada" }).click();
  await expect(page.getByText("Enviada", { exact: true })).toBeVisible();
  await expect(page.getByText("Cotización marcada como enviada.")).toBeVisible();
  await expect(page.getByText(/Descuento 5 %:/)).toBeVisible();
  await page.getByRole("button", { name: "Marcar como aceptada" }).click();
  await expect(page.getByText("Aceptada", { exact: true })).toBeVisible();

  // 7. Historial filtrable por estado (AC-22).
  await page.goto("/");
  // En local la lista acumula las cotizaciones de corridas anteriores: solo lo visible.
  await capture(page, testInfo, "2-lista", false);
  await page.getByRole("link", { name: "Aceptadas" }).click();
  await expect(page).toHaveURL(/status=accepted/);
  const row = page.getByRole("listitem").filter({ hasText: customer });
  await expect(row).toBeVisible();
  await expect(row.getByText("Aceptada", { exact: true })).toBeVisible();

  // 8. PDF: 200 application/pdf y descarga con el número de la cotización.
  const pdf = await page.request.get(`/quotes/${quoteId}/pdf`);
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()["content-type"]).toContain("application/pdf");
  expect((await pdf.body()).subarray(0, 4).toString()).toBe("%PDF");
  writeFileSync(evidencePath(testInfo, "7-cotizacion.pdf"), await pdf.body());

  await page.goto(`/quotes/${quoteId}`);
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Descargar PDF" }).click();
  expect((await download).suggestedFilename()).toBe(`cotizacion-${quoteNumber}.pdf`);
});

test("AC-34: producto ambiguo → la dueña elige el modelo del catálogo y se guarda (#53)", async ({
  page,
}, testInfo) => {
  const { email, password } = loadCredentials();
  const customer = `Cliente E2E velo ${testInfo.project.name} ${Date.now()}`;
  await page.goto("/login");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Cotizaciones", level: 1 })).toBeVisible();

  // El LLM falso devuelve un velo que coincide con los dos velos del catálogo DEMO.
  await page.goto("/quotes/new");
  await page.getByLabel("Pedido").fill("1 velo demo de 1.52 x 2.44 para el cuarto");
  await page.getByRole("button", { name: "Interpretar pedido" }).click();
  await expect(page.getByText("Varios productos coinciden.")).toBeVisible();
  const choice = page.getByLabel("Modelo del catálogo");
  // P1-2: la marca de la ambigüedad está en el modelo, no en el producto ya escrito.
  await expect(choice).toHaveAccessibleDescription(/Varios productos coinciden/);
  await expect(page.getByLabel("Producto")).not.toHaveAttribute("aria-describedby");
  await expect(choice.getByRole("option")).toHaveText([
    "Elige uno",
    "Velo Demo – Hotelero",
    "Velo Demo – Ripple Fold",
  ]);
  // Sin modelo no se sabe qué opciones lleva; al elegirlo la tarjeta trae las de cortinas.
  await expect(page.getByLabel("Riel de dos vías")).toHaveCount(0);
  await choice.selectOption({ label: "Velo Demo – Ripple Fold" });
  // Lo escrito mientras la tarjeta se actualiza no se pierde (hx-preserve).
  await page.getByLabel("Ambiente").fill("Cuarto E2E");
  await expect(page.getByLabel("Riel de dos vías")).toBeVisible();
  await expect(page.getByLabel("Ambiente")).toHaveValue("Cuarto E2E");

  await page.getByRole("button", { name: "Aprobar líneas" }).click();
  await expect(page.getByRole("heading", { name: "1 línea aprobada" })).toBeVisible();
  await page.getByLabel("Cliente").fill(customer);
  await page.getByRole("button", { name: "Guardar borrador" }).click();

  // El servidor verificó el producto elegido: el borrador lo lleva en su descripción.
  await page.waitForURL(/\/quotes\/[0-9a-f-]{36}$/);
  await expect(page.getByText(customer)).toBeVisible();
  await expect(page.getByText(/Ripple Fold/).first()).toBeVisible();
});

test("varias líneas: en PC un riel muestra una a la vez; en el teléfono van apiladas", async ({
  page,
}, testInfo) => {
  const { email, password } = loadCredentials();
  await page.goto("/login");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Cotizaciones", level: 1 })).toBeVisible();

  await page.goto("/quotes/new");
  await page.getByLabel("Pedido").fill("1 roller demo de 1.27 x 1.52 para la sala");
  await page.getByRole("button", { name: "Interpretar pedido" }).click();
  await page.getByRole("button", { name: "Agregar línea" }).click();

  const rail = page.getByRole("navigation", { name: "Líneas de la cotización" });
  const first = page.getByRole("group", { name: "Línea 1" });
  const second = page.getByRole("group", { name: "Línea 2" });
  if (testInfo.project.name !== "pc") {
    await expect(rail).toBeHidden();
    await expect(first).toBeVisible();
    await expect(second).toBeVisible();
    return;
  }
  // La línea agregada queda a la vista; la otra, a un clic en su pestaña.
  await expect(rail.getByRole("button")).toHaveText(["Línea 1 · Roller Línea Demo", "Línea 2"]);
  await expect(second).toBeVisible();
  await expect(first).toBeHidden();
  await rail.getByRole("button", { name: /Línea 1/ }).click();
  await expect(first).toBeVisible();
  await expect(second).toBeHidden();

  await expect(rail.getByRole("button", { name: /Línea 2/ })).not.toHaveAttribute("aria-current");

  // Una cantidad inválida en una línea oculta no frena «Aprobar» en silencio: se muestra esa línea.
  await first.getByLabel("Cantidad", { exact: true }).fill("0");
  await rail.getByRole("button", { name: /Línea 2/ }).click();
  await expect(first).toBeHidden();
  await page.getByRole("button", { name: "Aprobar líneas" }).click();
  await expect(first).toBeVisible();
  await first.getByLabel("Cantidad", { exact: true }).fill("1");

  // Aprobar con la línea 2 vacía: el riel lleva a ella y la marca con «Falta».
  await page.getByRole("button", { name: "Aprobar líneas" }).click();
  await expect(rail.getByRole("button", { name: /Línea 2/ })).toContainText("Falta");
  await expect(page.getByRole("group", { name: "Línea 2" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Línea 1" })).toBeHidden();
  // Quitarla deja una sola línea: sin riel.
  await page.getByRole("button", { name: "Quitar línea 2" }).click();
  await expect(rail).toBeHidden();
  await expect(page.getByRole("group", { name: "Línea 1" })).toBeVisible();
});

test("medida fuera de la tabla: avisa al escribirla, no deja aprobar y se puede volver a editar", async ({
  page,
}) => {
  const { email, password } = loadCredentials();
  await page.goto("/login");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Cotizaciones", level: 1 })).toBeVisible();

  await page.goto("/quotes/new");
  await page.getByLabel("Pedido").fill("1 roller demo de 1.27 x 1.52 para la sala");
  await page.getByRole("button", { name: "Interpretar pedido" }).click();
  const width = page.getByLabel("Ancho (cm)");
  await width.fill("900");
  await width.blur();
  await expect(
    page.getByText("Fuera de la tabla de precios de este modelo.").first(),
  ).toBeVisible();
  // El input se conserva (hx-preserve) pero el lector de pantalla también se entera.
  await expect(width).toHaveAttribute("aria-invalid", "true");

  await page.getByRole("button", { name: "Aprobar líneas" }).click();
  await expect(page.getByText("Completa los datos marcados.")).toBeVisible();
  await expect(page.getByLabel("Ancho (cm)")).toHaveAttribute("aria-invalid", "true");

  await page.getByLabel("Ancho (cm)").fill("127");
  await page.getByRole("button", { name: "Aprobar líneas" }).click();
  await expect(page.getByRole("heading", { name: "1 línea aprobada" })).toBeVisible();
  await page.getByRole("button", { name: "Editar líneas" }).click();
  await expect(page.getByRole("heading", { name: "Líneas propuestas" })).toBeVisible();
  await expect(page.getByLabel("Ancho (cm)")).toHaveValue("127");
});

test("tarjeta de línea: solo los campos de precio la refrescan (sin eval en el filtro)", async ({
  page,
}) => {
  const { email, password } = loadCredentials();
  await page.goto("/login");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Cotizaciones", level: 1 })).toBeVisible();

  await page.goto("/quotes/new");
  await page.getByLabel("Pedido").fill("1 roller demo de 1.27 x 1.52 para la sala");
  await page.getByRole("button", { name: "Interpretar pedido" }).click();
  const refreshes: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/quotes/new/line/refresh")) refreshes.push(r.url());
  });
  const notes = page.getByLabel("Notas");
  await notes.fill("Instalar el lunes");
  await notes.blur();
  await page.getByLabel("Ambiente").fill("Sala principal");
  await page.getByLabel("Ambiente").blur();
  await page.waitForTimeout(300);
  expect(refreshes).toHaveLength(0);

  const width = page.getByLabel("Ancho (cm)");
  await width.fill("130");
  await width.blur();
  await expect.poll(() => refreshes.length).toBe(1);
});
