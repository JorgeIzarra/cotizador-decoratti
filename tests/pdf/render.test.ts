import { describe, expect, test } from "bun:test";
import { inflateSync } from "node:zlib";
import { type PdfDocumentModel, quoteDocument } from "../../src/pdf/document";
import { renderPdf } from "../../src/pdf/render";
import { PNG_1PX, PNG_CORRUPT } from "./png";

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

/** Texto dibujado: descomprime los streams y une los <hex> de cada TJ (PDFKit parte por kerning). */
const drawnText = (pdf: Uint8Array) =>
  [
    ...Buffer.from(pdf)
      .toString("latin1")
      .matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g),
  ]
    .flatMap(([, data]) => {
      try {
        return [inflateSync(Buffer.from(data ?? "", "latin1")).toString("latin1")];
      } catch {
        return []; // stream que no es de contenido (fuentes, imagen)
      }
    })
    .flatMap((content) => [...content.matchAll(/\[(.*?)\] TJ/g)])
    .map(([, parts]) =>
      [...(parts ?? "").matchAll(/<([0-9a-f]*)>/gi)]
        .map(([, hex]) => Buffer.from(hex ?? "", "hex").toString("latin1"))
        .join(""),
    );
const hasImage = (pdf: Uint8Array) =>
  Buffer.from(pdf).toString("latin1").includes("/Subtype /Image");

describe("AC-27: render del PDF", () => {
  test("AC-27: sin logo configurado no hay marcador «LOGO»; el nombre del negocio encabeza", async () => {
    const pdf = await renderPdf(model(2));
    const text = drawnText(pdf);
    expect(text).toContain("Negocio DEMO");
    expect(text).toContain("Cotización");
    expect(text.join(" ")).not.toContain("LOGO");
    expect(hasImage(pdf)).toBe(false);
  });

  test("AC-27: con logo configurado se dibuja la imagen y no el marcador", async () => {
    const pdf = await renderPdf(model(2), PNG_1PX);
    expect(hasImage(pdf)).toBe(true);
    expect(drawnText(pdf).join(" ")).not.toContain("LOGO");
    expect(drawnText(pdf)).toContain("Negocio DEMO");
  });

  test("AC-27: un logo que no es imagen no tumba el PDF: sale como sin logo", async () => {
    const pdf = await renderPdf(model(2), new Uint8Array([1, 2, 3]));
    expect(hasImage(pdf)).toBe(false);
    expect(drawnText(pdf)).toContain("Negocio DEMO");
  });

  // Revisión del PR #73: PDFKit reservaba el objeto de la imagen antes de decodificar y el PDF no terminaba.
  test("AC-27: un PNG con cabecera válida y datos corruptos no cuelga el PDF", async () => {
    const pdf = await renderPdf(model(2), PNG_CORRUPT);
    expect(hasImage(pdf)).toBe(false);
    expect(drawnText(pdf)).toContain("Negocio DEMO");
  }, 3000);

  test("AC-27: la vendedora [DEMO] del seed no se imprime", async () => {
    const text = drawnText(await renderPdf(model(1)));
    expect(text).toContain("RUC DEMO");
    expect(text.join(" ")).not.toContain("Vendedor");
  });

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
