import type { Page, TestInfo } from "@playwright/test";

/** Carpeta que `e2e.yml` sube como `evidencia-visual` (docs/qa.md, capa 4). Solo datos [DEMO]. */
export const evidencePath = (testInfo: TestInfo, file: string) =>
  `evidencia/${testInfo.project.name}-${file}`;

/** Página completa. La ventana crece hasta su alto: así las barras fijas no tapan el contenido. */
export const capture = async (page: Page, testInfo: TestInfo, name: string, fullPage = true) => {
  const size = page.viewportSize();
  if (fullPage && size) {
    const height = await page.evaluate<number>("document.documentElement.scrollHeight");
    await page.setViewportSize({ width: size.width, height });
  }
  await page.screenshot({ path: evidencePath(testInfo, `${name}.png`) });
  if (fullPage && size) await page.setViewportSize(size);
};
