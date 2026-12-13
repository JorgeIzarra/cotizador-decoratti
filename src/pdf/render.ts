// Dibuja el modelo del documento con PDFKit (ADR-0004), imitando el formato de sus cotizaciones.
import PDFDocument from "pdfkit";
import type { PdfDocumentModel } from "./document";

const M = 40; // margen
const W = 595.28 - 2 * M; // ancho útil en A4
const BOTTOM = 841.89 - M;
// Paleta de la app (public/assets/app.css, PR 5) en hex: PDFKit no lee OKLCH.
const GREY = "#676358"; // --ink-muted
const PRIMARY = "#115f70"; // --primary, celeste del logo oscurecido
const LINE = "#dddbd3"; // --line
const SURFACE = "#f6f5f1"; // --surface
const SURFACE_STRONG = "#edebe5"; // --surface-strong

/** `logo`: bytes PNG/JPEG del encabezado (P-08); sin logo, el nombre del negocio ocupa su lugar. */
export function renderPdf(
  model: PdfDocumentModel,
  logo?: Uint8Array,
): Promise<Uint8Array<ArrayBuffer>> {
  const doc = new PDFDocument({
    size: "A4",
    margin: M,
    info: { Title: `Cotización ${model.number}`, Author: model.header.name },
  });
  const chunks: Buffer[] = [];
  doc.on("data", (c: Buffer) => chunks.push(c));
  const done = new Promise<Uint8Array<ArrayBuffer>>((resolve, reject) => {
    doc.on("end", () => resolve(new Uint8Array(Buffer.concat(chunks))));
    doc.on("error", reject);
  });

  // Encabezado: a la izquierda el logo (P-08) o, sin él, el nombre del negocio; a la derecha sus datos.
  const { header } = model;
  if (logo)
    try {
      doc.image(Buffer.from(logo), M, M, { fit: [150, 50] });
    } catch {
      console.warn("El logo no es un PNG/JPEG válido: el PDF sale sin logo");
      // PDFKit ya reservó el objeto de la imagen y este documento no terminaría: se rehace sin logo.
      return renderPdf(model);
    }
  if (!logo)
    doc
      .font("Helvetica-Bold")
      .fontSize(18)
      .text(header.name, M, M + 4, { width: 260 });
  const leftBottom = logo ? M + 50 : doc.y;
  doc.font("Helvetica").fontSize(24).text("Cotización", M, M, { width: W, align: "right" });
  doc.fontSize(9);
  if (logo) doc.font("Helvetica-Bold").text(header.name, { width: W, align: "right" });
  doc.font("Helvetica");
  for (const value of [header.phones, header.email, header.taxId, header.seller].filter(Boolean))
    doc.text(value, { width: W, align: "right" });
  let y = Math.max(doc.y, leftBottom) + 10;
  doc
    .moveTo(M, y)
    .lineTo(M + W, y)
    .lineWidth(1.5)
    .stroke(LINE);

  // Cliente a la izquierda; número, fecha y vigencia a la derecha.
  y += 12;
  doc.font("Helvetica-Bold").text("Para", M + 10, y);
  doc.font("Helvetica");
  for (const value of model.customer) doc.text(value, M + 10, doc.y, { width: 260 });
  const leftEnd = doc.y;
  [
    ["Cotización #", model.number],
    ["Fecha", model.issuedAt],
    ["Vigencia", `hasta ${model.validUntil}`],
  ].forEach(([label, value], i) => {
    const rowY = y + i * 15;
    doc.font("Helvetica-Bold").text(label as string, M + 330, rowY);
    doc.font("Helvetica").text(value as string, M + 400, rowY, { width: W - 410, align: "right" });
  });
  y = Math.max(leftEnd, y + 45) + 10;

  // Tabla: [título, x, ancho, alineación]; Descuento solo si alguna línea lo tiene.
  const cols: [string, number, number, "left" | "center" | "right"][] = model.showDiscount
    ? [
        ["Artículo", 0, 215, "left"],
        ["Cantidad", 215, 60, "center"],
        ["Precio", 275, 75, "right"],
        ["Descuento", 350, 80, "right"],
        ["Importe", 430, W - 430, "right"],
      ]
    : [
        ["Artículo", 0, 255, "left"],
        ["Cantidad", 255, 70, "center"],
        ["Precio", 325, 90, "right"],
        ["Importe", 415, W - 415, "right"],
      ];
  const cell = (text: string, [, x, w, align]: (typeof cols)[number], top: number) =>
    doc.text(text, M + x + 8, top, { width: w - 16, align });
  const tableHeader = () => {
    doc.rect(M, y, W, 22).fill(PRIMARY);
    doc.fillColor("white").font("Helvetica").fontSize(9);
    for (const c of cols) cell(c[0], c, y + 7);
    doc.fillColor("black");
    y += 22;
  };
  tableHeader();
  model.rows.forEach((row, i) => {
    const [article] = cols as [(typeof cols)[number]];
    const textW = article[2] - 16;
    doc.font("Helvetica-Bold").fontSize(9);
    const titleH = doc.heightOfString(row.title, { width: textW });
    doc.font("Helvetica").fontSize(8);
    const detailH = row.detail ? doc.heightOfString(row.detail, { width: textW }) + 4 : 0;
    const h = titleH + detailH + 16;
    if (y + h > BOTTOM) {
      doc.addPage();
      y = M;
      tableHeader();
    }
    if (i % 2) doc.rect(M, y, W, h).fill(SURFACE).fillColor("black");
    doc.font("Helvetica-Bold").fontSize(9);
    cell(row.title, article, y + 8);
    if (row.detail)
      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor(GREY)
        .text(row.detail, M + 8, y + 12 + titleH, { width: textW })
        .fillColor("black");
    doc.font("Helvetica").fontSize(9);
    const values = [
      row.quantity,
      row.price,
      ...(model.showDiscount ? [row.discount] : []),
      row.amount,
    ];
    values.forEach((v, j) => {
      cell(v, cols[j + 1] as (typeof cols)[number], y + 8);
    });
    y += h;
  });
  doc
    .moveTo(M, y)
    .lineTo(M + W, y)
    .lineWidth(1.5)
    .stroke(LINE);

  // Totales alineados a la derecha.
  if (y + (model.totals.length + 1) * 18 + 30 > BOTTOM) {
    doc.addPage();
    y = M;
  }
  y += 10;
  doc.font("Helvetica").fontSize(9);
  for (const [label, value] of model.totals) {
    doc.text(label, M + 280, y, { width: 150, align: "right" });
    doc.text(value, M + 440, y, { width: W - 448, align: "right" });
    y += 18;
  }
  doc
    .rect(M + 270, y - 4, W - 270, 22)
    .fill(SURFACE_STRONG)
    .fillColor("black");
  doc.font("Helvetica-Bold").text("Total General", M + 280, y + 3, { width: 150, align: "right" });
  doc
    .fillColor(PRIMARY)
    .text(model.grandTotal, M + 440, y + 3, { width: W - 448, align: "right" })
    .fillColor("black");
  y += 28; // la caja del total termina en y + 18

  // Términos y condiciones (D-13): se mide lo que se dibuja (títulos, fuente y lineGap).
  const TERM = { width: W, lineGap: 1.5 };
  doc.font("Helvetica-Bold").fontSize(9);
  let termsH = doc.heightOfString("Nota", { width: W });
  doc.font("Helvetica");
  termsH += doc.heightOfString("Términos y Condiciones", { width: W });
  for (const term of model.terms) termsH += doc.heightOfString(term, TERM);
  if (y + termsH > BOTTOM) {
    doc.addPage();
    y = M;
  }
  doc.font("Helvetica-Bold").fontSize(9).text("Nota", M, y);
  doc.font("Helvetica").text("Términos y Condiciones", M, doc.y);
  for (const term of model.terms) doc.text(term, M, doc.y, TERM);

  doc.end();
  return done;
}
