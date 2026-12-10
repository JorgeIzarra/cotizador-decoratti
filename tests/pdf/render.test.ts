import { describe, expect, test } from "bun:test";
import { type PdfDocumentModel, quoteDocument } from "../../src/pdf/document";
import { renderPdf } from "../../src/pdf/render";

// [DEMO]
const line = {
  description: "Suministro e instalación de Roller DEMO — 127 × 152 cm",
  room: "Sala" as string | null,
  fabric: null as string | null,
  unit: "piece" as const,
  quantity: 1,
  areaCm2: null,
  motorized: false,
  valance: false,
  twoWay: false,
  unitPriceCents: 5820,
  extraDiscountCents: 291,
  lineTotalCents: 5529,
};
const model = (lines: number, overrides: Partial<typeof line> = {}): PdfDocumentModel =>
  quoteDocument(
    {
      number: 3056,
      issuedAt: "2026-11-23",
      validUntil: "2026-12-08",
      customer: { name: "Cliente DEMO", address: "PH Demo", phone: null, taxId: null },
      lines: Array.from({ length: lines }, () => ({ ...line, ...overrides })),
      zoneSurchargeCents: 0,
      visitsCents: 0,
      subtotalCents: 5529 * lines,
      itbmsCents: 387 * lines,
      totalCents: 5916 * lines,
    },
    {
      header: {
        name: "Negocio DEMO",
        phones: "0000-0000",
        email: "demo@example.com",
        taxId: "RUC DEMO",
      },
      seller: "Vendedor DEMO",
      itbmsBp: 700,
    },
  );
const pages = (pdf: Uint8Array) =>
  (
    Buffer.from(pdf)
      .toString("latin1")
      .match(/\/Type \/Page\b/g) ?? []
  ).length;

describe("AC-27: render del PDF", () => {
  test("AC-27: produce un PDF válido de una página para una cotización corta", async () => {
    const pdf = await renderPdf(model(2));
    const text = Buffer.from(pdf).toString("latin1");
    expect(text.startsWith("%PDF-")).toBe(true);
    expect(text.trimEnd().endsWith("%%EOF")).toBe(true);
    expect(pages(pdf)).toBe(1);
  });

  test("AC-27: los términos no dejan una página casi vacía (9 líneas simples = 1 página)", async () => {
    // Revisión del PR #59: la altura de los términos se medía sin lineGap ni títulos.
    for (const n of [1, 5, 8, 9])
      expect(pages(await renderPdf(model(n, { room: null, extraDiscountCents: 0 })))).toBe(1);
  });

  test("AC-27: una cotización larga sigue en páginas nuevas", async () => {
    expect(pages(await renderPdf(model(50)))).toBeGreaterThan(1);
  });
});
