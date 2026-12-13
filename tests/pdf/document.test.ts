import { describe, expect, spyOn, test } from "bun:test";
import publicCompany from "../../src/pdf/company.json";
import {
  companyHeaderSchema,
  dateEs,
  headerOrPublic,
  money,
  PUBLIC_HEADER,
  PUBLIC_SELLER,
  pdfSafe,
  type QuoteForPdf,
  quoteDocument,
  sellerOrPublic,
} from "../../src/pdf/document";

// Todo [DEMO]: ningún dato real del negocio ni de clientes (ADR-0003).
const header = {
  name: "Negocio DEMO",
  phones: "0000-0000",
  email: "demo@example.com",
  taxId: "RUC DEMO",
};
const line = {
  description: "Suministro e instalación de Roller DEMO — 127 × 152 cm",
  room: null as string | null,
  fabric: null as string | null,
  unit: "piece" as "piece" | "m2",
  quantity: 2,
  areaCm2: null as number | null,
  motorized: false,
  valance: false,
  twoWay: false,
  unitPriceCents: 5820,
  extraDiscountCents: 0,
  lineTotalCents: 11640,
};
const quote: QuoteForPdf = {
  number: 3056,
  issuedAt: "2026-11-23",
  validUntil: "2026-12-08",
  customer: { name: "Cliente DEMO", address: "PH Demo", phone: null, taxId: null },
  lines: [line],
  zoneSurchargeCents: 0,
  visitsCents: 0,
  subtotalCents: 11640,
  itbmsCents: 815,
  totalCents: 12455,
};
const ctx = { header, seller: "Ana DEMO", itbmsBp: 700 };

describe("formatos del PDF", () => {
  test("money: centavos → '1.234,56 $'", () => {
    expect(money(30300)).toBe("303,00 $");
    expect(money(5)).toBe("0,05 $");
    expect(money(123456789)).toBe("1.234.567,89 $");
  });
  test("dateEs: fecha ISO → '23 nov. 2026' sin correrse por zona horaria", () => {
    expect(dateEs("2026-11-23")).toBe("23 nov. 2026");
    expect(dateEs("2026-01-01")).toBe("1 ene. 2026");
    expect(dateEs("2026-09-30")).toBe("30 sept. 2026");
  });
  test("pdfSafe: conserva el español y reemplaza lo que Helvetica no codifica", () => {
    expect(pdfSafe("Cotización ñ × — m² “x”")).toBe("Cotización ñ × — m² “x”");
    expect(pdfSafe("Ana 😀 李")).toBe("Ana ? ?");
  });
});

describe("AC-27: modelo del documento", () => {
  test("AC-27: encabezado, cliente, número, fecha y vigencia", () => {
    const doc = quoteDocument(quote, ctx);
    expect(doc.header).toEqual({ ...header, seller: "Ana DEMO" });
    expect(doc.customer).toEqual(["Cliente DEMO", "PH Demo"]);
    expect(doc.number).toBe("3056");
    expect(doc.issuedAt).toBe("23 nov. 2026");
    expect(doc.validUntil).toBe("8 dic. 2026");
  });

  test("AC-27: línea con descripción, medidas y montos congelados; sin columna de descuento", () => {
    const doc = quoteDocument(quote, ctx);
    expect(doc.showDiscount).toBe(false);
    expect(doc.rows).toEqual([
      {
        title: "Suministro e instalación de Roller DEMO",
        detail: "127 × 152 cm",
        quantity: "2",
        price: "58,20 $",
        discount: "",
        amount: "116,40 $",
      },
    ]);
  });

  test("AC-27: columna de descuento solo si alguna línea lo tiene", () => {
    const discounted = { ...line, extraDiscountCents: 582, lineTotalCents: 11058 };
    const doc = quoteDocument({ ...quote, lines: [discounted, line] }, ctx);
    expect(doc.showDiscount).toBe(true);
    expect(doc.rows.map((r) => r.discount)).toEqual(["5,82 $", "—"]);
  });

  test("AC-27: ambiente y opciones en el detalle; cantidad en m² para unidad m2", () => {
    const film = {
      ...line,
      description: "Suministro e instalación de Papel DEMO — 100 × 125 cm, 100 × 125 cm",
      room: "Sala",
      unit: "m2" as const,
      quantity: 2,
      areaCm2: 25_000,
      motorized: true,
      valance: true,
      twoWay: true,
      unitPriceCents: 2000,
      lineTotalCents: 5000,
    };
    const [row] = quoteDocument({ ...quote, lines: [film] }, ctx).rows;
    expect(row?.detail).toBe(
      "Sala · 100 × 125 cm, 100 × 125 cm · Motorizado · Con cenefa · Dos vías",
    );
    expect(row?.quantity).toBe("2,50 m²");
    expect(row?.price).toBe("20,00 $");
  });

  test("BR-14: la tela va en el detalle del artículo, después de las medidas", () => {
    const [row] = quoteDocument(
      { ...quote, lines: [{ ...line, room: "Sala", fabric: "Blackout DEMO" }] },
      ctx,
    ).rows;
    expect(row?.detail).toBe("Sala · 127 × 152 cm · Tela: Blackout DEMO");
  });

  test("AC-27: totales parcial, ITBMS y general; recargo y visitas solo si hay", () => {
    expect(quoteDocument(quote, ctx).totals).toEqual([
      ["Total parcial", "116,40 $"],
      ["ITBMS (7%)", "8,15 $"],
    ]);
    const withExtras = {
      ...quote,
      zoneSurchargeCents: 1000,
      visitsCents: 1500,
      subtotalCents: 14140,
    };
    const doc = quoteDocument(withExtras, { ...ctx, itbmsBp: 750 });
    expect(doc.totals).toEqual([
      ["Recargo por zona", "10,00 $"],
      ["Visitas adicionales", "15,00 $"],
      ["Total parcial", "141,40 $"],
      ["ITBMS (7,5%)", "8,15 $"],
    ]);
    expect(doc.grandTotal).toBe("124,55 $");
  });

  test("AC-27: términos y condiciones con todos los puntos de D-13", () => {
    const terms = quoteDocument(quote, ctx).terms.join("\n");
    for (const fragment of [
      "60%",
      "no es reembolsable",
      "40%",
      "día de la instalación",
      "conformidad",
      "daños estructurales",
      "desniveles",
      "refuerzos",
      "filtraciones",
      "salidas eléctricas",
      "1 año",
      "mal uso",
      "$25 más el costo de la reparación",
      "rollers se entregan en 7 días hábiles",
      "cortinas en 15 días hábiles",
    ])
      expect(terms).toContain(fragment);
  });

  test("AC-27: el texto exacto de los términos puede venir de company_header.terms", () => {
    const terms = ["1. Término DEMO uno.", "2. Término DEMO dos ✓."];
    const doc = quoteDocument(quote, { ...ctx, header: { ...header, terms } });
    expect(doc.terms).toEqual(["1. Término DEMO uno.", "2. Término DEMO dos ?."]);
    expect(doc.header).not.toHaveProperty("terms");
  });

  test("company_header: terms opcional, lista no vacía de párrafos acotados", () => {
    expect(companyHeaderSchema.safeParse(header).success).toBe(true);
    expect(companyHeaderSchema.safeParse({ ...header, terms: ["1. DEMO"] }).success).toBe(true);
    for (const terms of [[], [""], ["x".repeat(2001)], "texto", Array(31).fill("x")])
      expect(companyHeaderSchema.safeParse({ ...header, terms }).success).toBe(false);
  });

  test("company_header: logo opcional, solo un nombre de archivo PNG o JPEG (sin rutas)", () => {
    for (const logo of ["logo.png", "Logo-DEMO_2.JPG", "marca.jpeg"])
      expect(companyHeaderSchema.safeParse({ ...header, logo }).success).toBe(true);
    for (const logo of ["", "../logo.png", "sub/logo.png", "C:\\logo.png", "logo.gif", "logo"])
      expect(companyHeaderSchema.safeParse({ ...header, logo }).success).toBe(false);
  });

  test("AC-27: encabezado público de Decoratti (PR 5) válido y con el logo de public/assets", () => {
    expect(companyHeaderSchema.parse(PUBLIC_HEADER)).toEqual(PUBLIC_HEADER);
    expect(PUBLIC_HEADER.name).toBe("Decoratti");
    expect(PUBLIC_HEADER.logo).toBe("logo-decoratti.png");
  });

  test("AC-27: company.json solo trae las claves públicas (el CI no escanea ese archivo)", () => {
    expect(Object.keys(publicCompany).sort()).toEqual([
      "email",
      "logo",
      "name",
      "phones",
      "seller",
      "taxId",
    ]);
  });

  test("AC-27: un encabezado guardado inválido avisa por consola antes de caer al público", () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {});
    try {
      expect(headerOrPublic({ nombre: "x" })).toEqual(PUBLIC_HEADER);
      expect(warn).toHaveBeenCalledTimes(1);
      headerOrPublic(undefined);
      headerOrPublic({ ...header, name: "Negocio DEMO" });
      expect(warn).toHaveBeenCalledTimes(1);
    } finally {
      warn.mockRestore();
    }
  });

  test("AC-27: sin encabezado o con el [DEMO] del seed anterior → el público; otro se respeta", () => {
    const legacyDemo = { ...header, name: "Negocio DEMO" };
    expect(headerOrPublic(undefined)).toEqual(PUBLIC_HEADER);
    expect(headerOrPublic({ nombre: "x" })).toEqual(PUBLIC_HEADER);
    expect(headerOrPublic(legacyDemo)).toEqual(PUBLIC_HEADER);
    expect(headerOrPublic({ ...header, name: "Otro DEMO" })).toEqual({
      ...header,
      name: "Otro DEMO",
    });
  });

  test("AC-27: vendedora guardada vacía, ausente o el [DEMO] del seed → la pública (P-22)", () => {
    // El nombre vive solo en company.json (el CI exceptúa ese archivo del escaneo de datos privados).
    expect(PUBLIC_SELLER).toBe(publicCompany.seller);
    expect(PUBLIC_SELLER).not.toBe("");
    for (const stored of [undefined, 42, "", "  ", "Vendedor DEMO"])
      expect(sellerOrPublic(stored)).toBe(PUBLIC_SELLER);
    expect(sellerOrPublic(" Ana DEMO ")).toBe("Ana DEMO");
  });

  test("AC-27: vendedora vacía → sin línea de vendedora", () => {
    expect(quoteDocument(quote, { ...ctx, seller: "  " }).header.seller).toBe("");
  });

  test("AC-27: el texto del cliente pasa por pdfSafe", () => {
    const doc = quoteDocument({ ...quote, customer: { ...quote.customer, name: "Ana 😀" } }, ctx);
    expect(doc.customer[0]).toBe("Ana ?");
  });
});
