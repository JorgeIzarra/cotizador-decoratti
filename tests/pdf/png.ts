/** PNG de 1 × 1 px [DEMO] para probar el logo del PDF. */
export const PNG_1PX = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

/** Cabecera PNG válida (RGBA) con IDAT basura: zlib falla al decodificar dentro de PDFKit. */
export const PNG_CORRUPT = (() => {
  const png = Buffer.from(PNG_1PX);
  png.fill(0xff, png.indexOf("IDAT") + 4, png.indexOf("IDAT") + 4 + 13);
  return png;
})();
