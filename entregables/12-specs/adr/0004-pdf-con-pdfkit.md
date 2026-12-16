# ADR-0004: PDF de cotización con PDFKit (librería JS) en lugar de Typst CLI

- **Estado:** Aceptado — propuesto el 2026-12-07 (issue #24); implementado en #24 y en `main` (`src/pdf/`).
- **Decide:** Jorge Izarra (propuesta de claude-code/backend)

## Contexto
AC-27 / BR-14 piden un PDF con el formato de sus cotizaciones: encabezado, cliente, número, fecha, vigencia, tabla con columna de descuento si aplica, totales y términos (D-13). Opciones:

1. **Typst CLI**: plantilla declarativa (`.typ`) con buena tipografía; el servidor la invoca con `Bun.spawn` pasando la cotización como JSON.
2. **Librería JS**: PDFKit (mantenida, ajuste de línea y medidas de texto incluidos) o pdf-lib (sin ajuste de línea y sin releases desde 2021).

Restricciones: la prueba "PDF válido con su formato" corre con `bun test` en cada PR (CI en `ubuntu-latest`, sin Typst), y el despliegue es un Dockerfile en Render (#25).

## Decisión
**PDFKit** (`pdfkit` + `@types/pdfkit` en dev), con las fuentes estándar del PDF (Helvetica), en `src/pdf/`:
- `document.ts`: función pura cotización → modelo del documento (textos ya formateados, columnas visibles). Aquí van casi todas las pruebas.
- `render.ts`: dibuja el modelo con PDFKit.
- `route.ts`: `GET /quotes/:id/pdf`.

## Consecuencias
- (+) **Docker (#25) sin binario**: basta `bun install` (ver la restricción abajo); no hay binario ni fuentes que instalar en la imagen. Con Typst habría que bajar el binario (~40 MB) en el Dockerfile, fijar versión y copiar una fuente TTF.
- (+) **CI sin cambios**: las pruebas del PDF corren en todo PR; con Typst habría que instalarlo en `ci.yml` o las pruebas se saltarían.
- (!) **Restricción para la imagen de #25:** PDFKit y sus dependencias leen archivos de datos en tiempo de ejecución (p. ej. `node_modules/unicode-properties/data.trie`, perfil ICC de `pdfkit/js/data/`). Un bundle de un solo archivo (`bun build`, `--compile`) falla con `ENOENT` al generar el PDF (comprobado el 2026-12-07). La imagen debe correr desde el código con `node_modules` instalado (`bun install --production` + `bun src/index.ts`), sin bundle.
- (+) Sin proceso hijo ni archivos temporales por petición.
- (−) Dependencia nueva con ~40 paquetes transitivos (fontkit, etc.); el diseño se escribe con coordenadas en vez de una plantilla declarativa.
- (−) Las fuentes estándar solo codifican WinAnsi (español completo, `×`, `—`, `²`); otros caracteres (emoji, otros alfabetos) se reemplazan por `?` antes de dibujar (`pdfSafe`). Si hiciera falta Unicode completo, se incrusta una TTF y se revisa esta decisión.
