// Cotización → textos del PDF (BR-14, AC-27). Puro: solo formatea los montos congelados, nunca recalcula.
import { z } from "zod";
import { dateEs } from "../domain/quotes";
// Encabezado público de la empresa (decisión de Jorge, 2026-12-12; ADR-0003): único archivo
// con sus datos de contacto, exceptuado del job datos-privados del CI.
import publicCompany from "./company.json";

// Re-exportado: el PDF y la web muestran las fechas igual (auditoría UX P1-7).
export { dateEs };

const field = z.string().trim().min(1).max(200);
/** settings.company_header (BR-14): el público por defecto; $PRIVATE_DATA_DIR/company.json lo sobrescribe. */
export const companyHeaderSchema = z.strictObject({
  name: field,
  phones: field,
  email: field,
  taxId: field,
  // Texto exacto de los términos de sus cotizaciones (privado); si falta, TERMS.
  terms: z.array(z.string().trim().min(1).max(2000)).min(1).max(30).optional(),
  // Archivo del logo en $PRIVATE_DATA_DIR o public/assets (P-08): solo el nombre, para no leer fuera.
  logo: z
    .string()
    .regex(/^\w[\w.-]*\.(png|jpe?g)$/i)
    .optional(),
});
export type CompanyHeader = z.infer<typeof companyHeaderSchema>;

/** company.json: el encabezado más la vendedora (`seller`, guardada aparte en settings.seller_name). */
export const companyFileSchema = companyHeaderSchema.extend({ seller: field.optional() });

export const DEMO_SELLER = "Vendedor DEMO";

const { seller: publicSeller = "", ...publicHeader } = companyFileSchema.parse(publicCompany);
export const PUBLIC_HEADER: CompanyHeader = publicHeader;
/** Vendedora pública (P-22, confirmada por Jorge el 2026-12-13). */
export const PUBLIC_SELLER = publicSeller;

/** La BD de Render quedó con el [DEMO] del seed: vacía, ausente o «Vendedor DEMO» → la pública. */
export function sellerOrPublic(stored: unknown): string {
  const seller = typeof stored === "string" ? stored.trim() : "";
  return seller && seller !== DEMO_SELLER ? seller : PUBLIC_SELLER;
}

/** El seed anterior al PR 5 guardó un encabezado [DEMO] (también en Render): se sustituye por el público. */
export function headerOrPublic(stored: unknown): CompanyHeader {
  const parsed = companyHeaderSchema.safeParse(stored);
  if (stored !== undefined && !parsed.success)
    console.warn("settings.company_header inválido: el PDF usa el encabezado público");
  return parsed.success && parsed.data.name !== "Negocio DEMO" ? parsed.data : PUBLIC_HEADER;
}

export interface QuoteForPdf {
  number: number;
  issuedAt: string;
  validUntil: string;
  customer: { name: string; address: string | null; phone: string | null; taxId: string | null };
  lines: readonly {
    description: string;
    room: string | null;
    fabric: string | null;
    unit: "piece" | "m2";
    quantity: number;
    areaCm2: number | null;
    motorized: boolean;
    valance: boolean;
    twoWay: boolean;
    unitPriceCents: number;
    extraDiscountCents: number;
    lineTotalCents: number;
  }[];
  zoneSurchargeCents: number;
  visitsCents: number;
  subtotalCents: number;
  itbmsCents: number;
  totalCents: number;
}

// Todos los puntos de D-13 (CONTEXTO_PROYECTO.md); el texto exacto puede venir de company_header.terms.
export const TERMS = [
  "1. Abono: se cancela el 60% por adelantado para iniciar la confección del producto o separar el material; se usa para comprar la materia prima, por lo que no es reembolsable.",
  "2. Cancelación del saldo: el 40% restante se cancela el día de la instalación, bajo conformidad del cliente con el trabajo realizado.",
  "3. Instalación: la empresa no se hace responsable por daños estructurales, desniveles, falta de refuerzos o filtraciones en el área de trabajo. Es responsabilidad del cliente que el área sea apta para perforar con taladro y que existan las salidas eléctricas para conectar los sistemas motorizados.",
  "4. Garantía: 1 año sobre los componentes o por defectos de fábrica. No aplica por mal uso o manipulación de los productos; si se comprueba mal uso, la visita de inspección cuesta $25 más el costo de la reparación.",
  "5. Tiempo de entrega: los pedidos de rollers se entregan en 7 días hábiles y los pedidos de cortinas en 15 días hábiles.",
];

/** Entero con dos decimales fijos a la española: 123456 → "1.234,56". */
const decimal = (hundredths: number) =>
  `${Math.floor(hundredths / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${String(hundredths % 100).padStart(2, "0")}`;

/** 30300 → "303,00 $" (formato de sus cotizaciones). */
export const money = (cents: number) => `${decimal(cents)} $`;

/** Helvetica estándar solo codifica WinAnsi: lo demás se vuelve "?" en vez de basura. */
export const pdfSafe = (text: string) =>
  text.normalize("NFC").replace(/[^\n\x20-\x7E -ÿ—–‘’“”•…€]/gu, "?");

export function quoteDocument(
  quote: QuoteForPdf,
  ctx: { header: CompanyHeader; seller: string; itbmsBp: number },
) {
  const showDiscount = quote.lines.some((l) => l.extraDiscountCents > 0);
  const rows = quote.lines.map((l) => {
    const [title = "", measures] = l.description.split(" — ");
    const detail = [
      l.room,
      measures,
      l.fabric && `Tela: ${l.fabric}`,
      l.motorized && "Motorizado",
      l.valance && "Con cenefa",
      l.twoWay && "Dos vías",
    ].filter(Boolean);
    return {
      title: pdfSafe(title),
      detail: pdfSafe(detail.join(" · ")),
      // areaCm2 / 100 = centésimas de m²
      quantity:
        l.unit === "m2" ? `${decimal(Math.round((l.areaCm2 ?? 0) / 100))} m²` : `${l.quantity}`,
      price: money(l.unitPriceCents),
      discount: !showDiscount ? "" : l.extraDiscountCents ? money(l.extraDiscountCents) : "—",
      amount: money(l.lineTotalCents),
    };
  });
  // shortcut: tasa vigente, no congelada (el monto sí lo está); congelarla en quotes si la tasa cambia.
  const rate = decimal(ctx.itbmsBp).replace(/,?0+$/, "");
  const totals: [string, string][] = [
    ...(quote.zoneSurchargeCents
      ? [["Recargo por zona", money(quote.zoneSurchargeCents)] as [string, string]]
      : []),
    ...(quote.visitsCents
      ? [["Visitas adicionales", money(quote.visitsCents)] as [string, string]]
      : []),
    ["Total parcial", money(quote.subtotalCents)],
    [`ITBMS (${rate}%)`, money(quote.itbmsCents)],
  ];
  const { customer } = quote;
  return {
    header: {
      name: pdfSafe(ctx.header.name),
      phones: pdfSafe(ctx.header.phones),
      email: pdfSafe(ctx.header.email),
      taxId: pdfSafe(ctx.header.taxId),
      seller: pdfSafe(ctx.seller.trim()),
    },
    customer: [customer.name, customer.address, customer.phone, customer.taxId]
      .filter((v): v is string => !!v)
      .map(pdfSafe),
    number: String(quote.number),
    issuedAt: dateEs(quote.issuedAt),
    validUntil: dateEs(quote.validUntil),
    showDiscount,
    rows,
    totals,
    grandTotal: money(quote.totalCents),
    terms: (ctx.header.terms ?? TERMS).map(pdfSafe),
  };
}

export type PdfDocumentModel = ReturnType<typeof quoteDocument>;
