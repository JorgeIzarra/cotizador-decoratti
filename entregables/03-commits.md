# 3. Commits identificables (humano vs. agente)

Cada commit de un agente lleva los trailers `Agent: <herramienta>/<rol>` y `Co-Authored-By:` (regla en [`git-agent-workflow`](../.claude/skills/git-agent-workflow/SKILL.md)). Lo humano son los *merges de PR*: Jorge (director) decide cada uno. Los commits del coordinador sin línea `Agent:` y los de OpenCode con el trailer separado por líneas en blanco se identifican por su cuerpo (`Agent:` / `Co-Authored-By:`).

Exportado de `origin/main` el 2026-12-16: **198 commits sin merge, todos identificados por agente** (178 de claude-code, 16 de opencode, 4 de dependabot) y **100 merges**: 59 de PR (decisión de Jorge) y 41 de sincronización de ramas con `main`.

## Commits (más recientes primero)

| Commit | Fecha | Agente (trailer `Agent:`) | Mensaje |
|---|---|---|---|
| [`4bc96e9`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/4bc96e9) | 2026-12-16 | claude-code/frontend | feat(ux): el catálogo oculta los productos inactivos (DEMO) y «← Catálogo» vuelve a su categoría |
| [`5153e74`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/5153e74) | 2026-12-16 | claude-code/frontend | feat(ux): catálogo por categorías con botones y descuentos en su propia sección |
| [`e7e8e1b`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/e7e8e1b) | 2026-12-16 | claude-code/frontend | fix(ux): login y «Sin permiso» centrados en una columna angosta |
| [`ac4eccd`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/ac4eccd) | 2026-12-16 | claude-code/frontend | test: regex de la barra lateral sin clase vacía (lint noEmptyCharacterClassInRegex) |
| [`f3665f4`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/f3665f4) | 2026-12-16 | claude-code/frontend | fix(ux): la cuadrícula con barra lateral solo con sesión (login y «Sin permiso» en una columna) |
| [`ceb1463`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/ceb1463) | 2026-12-16 | claude-code/frontend | feat(ux): navegación de PC con barra lateral, logo centrado y «← Cotizaciones» |
| [`33d7742`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/33d7742) | 2026-12-13 | claude-code/docs | docs: estado tras v1.0.0 y pruebas manuales en Render para retomar |
| [`4f25e07`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/4f25e07) | 2026-12-13 | claude-code/frontend | fix(ux): revisión de #92 — accesorios sin repetir y máx. 9 + motor (cabe en el tope de 10 al guardar) |
| [`9aff4f0`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/9aff4f0) | 2026-12-13 | claude-code/frontend | feat(ux): elegir motor, cenefa, dos vías y accesorios al revisar cada línea |
| [`98e1a35`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/98e1a35) | 2026-12-13 | claude-code/frontend | fix(ux): revisión de #91 — .review-actions de quotes.css solo dentro de .quote-summary |
| [`e7a5413`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/e7a5413) | 2026-12-13 | claude-code/frontend | fix(ux): cargar todas las hojas de estilo en el head para evitar el parpadeo al navegar |
| [`d49c237`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/d49c237) | 2026-12-13 | claude-code/backend | fix(ai): revisión de #90 — aviso de sugerencias en buscar_producto y mensaje con una candidata |
| [`2e4470f`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/2e4470f) | 2026-12-13 | claude-code/backend | fix(ai): sugerir productos de la categoría cuando no hay coincidencia exacta |
| [`05f1540`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/05f1540) | 2026-12-13 | claude-code/coordinator (sin línea Agent:) | feat(web): botón «Cerrar sesión» en el encabezado |
| [`2443c31`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/2443c31) | 2026-12-13 | claude-code/coordinator | docs: fila 1 de entregables con el total de ramas y enlaces de versión del CHANGELOG |
| [`98086df`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/98086df) | 2026-12-13 | claude-code/coordinator | chore(release): v1.0.0 |
| [`9ab6fb4`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/9ab6fb4) | 2026-12-13 | claude-code/docs | docs(agentes): revisores de terceros y de relevo sin entorno local (#30) |
| [`b57d9fd`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/b57d9fd) | 2026-12-13 | claude-code/docs | docs: correcciones de la revisión del PR #85 |
| [`0419499`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/0419499) | 2026-12-13 | claude-code/docs | docs: métricas del AI log al día y checklist de entregables (#30) |
| [`0129c0b`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/0129c0b) | 2026-12-13 | claude-code/docs | docs: diagrama de arquitectura final en draw.io y comparación con el original |
| [`dbb1a6b`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/dbb1a6b) | 2026-12-13 | claude-code/coordinator (sin línea Agent:) | docs: .env.example al día (SESSION_SECRET 32+, Telegram pendiente) |
| [`76c24c6`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/76c24c6) | 2026-12-13 | claude-code/docs | docs(specs): arista API→IA, /catalog solo admin y modelo en render.yaml (#30) |
| [`b0df019`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/b0df019) | 2026-12-13 | claude-code/docs | docs(readme): API → IA en el diagrama, SESSION_SECRET de 32+, catálogo DEMO y comandos de BD (#30) |
| [`fbbd38e`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/fbbd38e) | 2026-12-13 | claude-code/docs | docs(specs): alinear los specs con el código de main (#30) |
| [`6c965ca`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/6c965ca) | 2026-12-13 | claude-code/docs | docs(readme): README final con capturas, arquitectura y cómo se construyó (#30) |
| [`df090b0`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/df090b0) | 2026-12-13 | claude-code/backend | feat(pdf): vendedora pública en el PDF (P-22) |
| [`6bd50e2`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/6bd50e2) | 2026-12-13 | claude-code/backend | fix(db): la guardia de db:demo-quotes rechaza ?host=/?hostaddr= y admite ::1 |
| [`18d3a15`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/18d3a15) | 2026-12-13 | claude-code/backend | feat(db): comando db:demo-quotes con cotizaciones de ejemplo para la BD local |
| [`98d157b`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/98d157b) | 2026-12-13 | claude-code/frontend | fix(pdf): menores de la revisión de #77 (aviso, claves públicas, logo una vez) |
| [`dac6425`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/dac6425) | 2026-12-12 | claude-code/frontend | fix(pdf): no imprimir la vendedora [DEMO] ni vacía (P-22 pendiente) |
| [`20bb001`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/20bb001) | 2026-12-12 | claude-code/frontend | fix(web): al fallar el guardado se conservan todos los datos escritos del cliente |
| [`c025e16`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/c025e16) | 2026-12-12 | claude-code/frontend | docs: CHANGELOG y AI log del seguimiento de #76 |
| [`1d1edc8`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/1d1edc8) | 2026-12-12 | claude-code/frontend | fix(web): menores de la revisión de #76 (estado anunciado, botón en una línea, foco, flecha, medidas) |
| [`80277e8`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/80277e8) | 2026-12-12 | claude-code/frontend | test(web): región de estado al interpretar y foco al grupo guardado (revisión #76) |
| [`8100ebf`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/8100ebf) | 2026-12-12 | claude-code/frontend | fix(pdf): logo público si el configurado no existe; pase de polish |
| [`4580093`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/4580093) | 2026-12-12 | claude-code/frontend | feat(ux): identidad Decoratti — paleta del logo, logo en el encabezado y en el PDF |
| [`47e480b`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/47e480b) | 2026-12-12 | claude-code/frontend | fix(web): solo los errores de descuento se marcan en el campo de descuento |
| [`9450e38`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/9450e38) | 2026-12-11 | claude-code/frontend | docs(ux): capturas antes/después, CHANGELOG y AI log del PR 4 de la auditoría |
| [`e777723`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/e777723) | 2026-12-11 | claude-code/frontend | feat(web): revisión de líneas y descuentos compactos (auditoría UX PR 4) |
| [`1b33958`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/1b33958) | 2026-12-11 | claude-code/frontend | test(web): marca del modelo ambiguo, extras con nombre y descuentos en <details> (auditoría UX PR 4) |
| [`e6f8b7d`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/e6f8b7d) | 2026-12-11 | claude-code/frontend | docs(ux): capturas antes/después del PR 3, tokens en DESIGN.md, CHANGELOG y AI log |
| [`6782cb5`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/6782cb5) | 2026-12-11 | claude-code/frontend | fix(web): <details> cerrado sin hueco; capturas despues |
| [`f0f3cdb`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/f0f3cdb) | 2026-12-11 | claude-code/frontend | feat(web): detalle con el total arriba, error de descuento en su campo y fechas legibles |
| [`88fcc98`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/88fcc98) | 2026-12-11 | claude-code/frontend | fix(web): glifo de avisos oculto al lector y tokens nuevos en DESIGN.md (#74) |
| [`c0b0e50`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/c0b0e50) | 2026-12-11 | claude-code/frontend | fix(pdf): un PNG corrupto ya no cuelga el PDF; lectura del logo sin 500 (P0-2) |
| [`1060af3`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/1060af3) | 2026-12-11 | claude-code/frontend | fix(web): formularios y avisos compartidos en app.css (auditoría UX, PR 1) |
| [`0d18b7b`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/0d18b7b) | 2026-12-11 | claude-code/frontend | fix(pdf): sin marcador «LOGO»; logo opcional desde PRIVATE_DATA_DIR (P0-2) |
| [`2ee526d`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/2ee526d) | 2026-12-11 | claude-code/frontend | docs(ux): registra la auditoría UX en el AI log y el CHANGELOG |
| [`0f55aa3`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/0f55aa3) | 2026-12-11 | claude-code/frontend | docs(ux): auditoría visual y de UX previa a la demo |
| [`850b92b`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/850b92b) | 2026-12-11 | claude-code/coordinator | chore(env): modelo elegido en las evals en .env.example (#23) |
| [`48c8f59`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/48c8f59) | 2026-12-11 | opencode/docs | docs: corregir lección 5 y actualizar métricas tras #67 (#30) |
| [`0afc131`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/0afc131) | 2026-12-11 | claude-code/qa | fix(evals): texto exige que el obtenido contenga al esperado y --model sin OPENROUTER_MODEL (#23) |
| [`70b9fc4`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/70b9fc4) | 2026-12-11 | claude-code/qa | test(evals): texto vacío o más corto que el esperado no debe pasar, en rojo (#23) |
| [`627f877`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/627f877) | 2026-12-11 | claude-code/ui | fix(ui): re-verificar todo productId, categoría obligatoria al guardar y aria-invalid (#53) |
| [`747fa56`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/747fa56) | 2026-12-11 | claude-code/backend | feat(mcp): obtener_pdf, solo POST /mcp y errores INTERNAL genéricos (#28) |
| [`776e9c5`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/776e9c5) | 2026-12-11 | claude-code/backend | test(mcp): obtener_pdf, 405 en GET/DELETE, INTERNAL y 401 por HTTP, en rojo (#28) |
| [`5d6adf5`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/5d6adf5) | 2026-12-11 | claude-code/ui | test(ui): revisión: productId sin flag, categoría obligatoria, inactivo y aria-invalid, en rojo (#53) |
| [`ba2f710`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/ba2f710) | 2026-12-11 | opencode/docs | docs: resumen del AI log con métricas del desarrollo (#30) |
| [`414ef10`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/414ef10) | 2026-12-11 | claude-code/qa | docs(evals): comparación de 4 modelos y recomendación de OPENROUTER_MODEL (#23) |
| [`835ef7f`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/835ef7f) | 2026-12-11 | claude-code/ui | fix(ui): exigir el modelo del catálogo al aprobar una línea ambigua (#53) |
| [`2258db8`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/2258db8) | 2026-12-11 | claude-code/backend | docs(ai-log): corregir la causa anotada del fallo AC-16 (#28) |
| [`3008bfc`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/3008bfc) | 2026-12-11 | claude-code/ui | test(ui): aprobar una línea ambigua sin elegir modelo, en rojo (#53) |
| [`1cd6f13`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/1cd6f13) | 2026-12-11 | claude-code/backend | feat(mcp): servidor MCP en /mcp y resolver de catálogo en BD (#28) |
| [`031aa5c`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/031aa5c) | 2026-12-11 | claude-code/ui | feat(ui): selector de producto ambiguo y verificación al guardar (#53) |
| [`0a205f9`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/0a205f9) | 2026-12-11 | claude-code/backend | test(mcp): herramientas MCP y resolver de catálogo en BD, en rojo (#28) |
| [`6ac3f57`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/6ac3f57) | 2026-12-11 | claude-code/ui | test(ui): selector de producto ambiguo y verificación al guardar, en rojo (#53) |
| [`d0c18ca`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/d0c18ca) | 2026-12-09 | claude-code/qa | fix(evals): modelos en serie y motivo HTTP de OpenRouter en el reporte (#23) |
| [`386bc6f`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/386bc6f) | 2026-12-09 | claude-code/qa | feat(evals): puntuador por campo y runner de evals contra OpenRouter (#23) |
| [`5137a44`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/5137a44) | 2026-12-09 | claude-code/qa | test: casos de evals de IA y puntuador por campo, en rojo (#23) |
| [`2afa75d`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/2afa75d) | 2026-12-09 | claude-code/backend | test(catalog): exigir MEASURE_NOT_AVAILABLE y precios en la muestra AC-14 (#9) |
| [`f4f88bb`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/f4f88bb) | 2026-12-09 | claude-code/backend | test(catalog): muestra AC-14 del catálogo real contra el PDF (#9) |
| [`a585e31`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/a585e31) | 2026-12-09 | claude-code/backend | feat(quotes): guardar la tela de cada línea y mostrarla en el detalle y el PDF (#60) |
| [`693ea73`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/693ea73) | 2026-12-09 | claude-code/backend | test: tela por línea en repositorio, vistas y PDF, en rojo (#60) |
| [`e4258ce`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/e4258ce) | 2026-12-09 | claude-code/planner | docs: primera carga en Render y registro de la tanda #20/#24/#25/#26 (#63) |
| [`3c4ffad`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/3c4ffad) | 2026-12-09 | opencode/qa | docs: registrar la revisión del PR #62 (#26) |
| [`ab534a0`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/ab534a0) | 2026-12-09 | opencode/qa | test(e2e): aislar la BD y reforzar las aserciones (#26) |
| [`b3679f7`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/b3679f7) | 2026-12-09 | opencode/qa | fix(ai): fallar al arrancar con LLM_MODE=fake en producción (#26) |
| [`5300b6f`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/5300b6f) | 2026-12-09 | opencode/qa | test(ai): cubrir LLM_MODE=fake y el resolver DEMO (#26) |
| [`972dc35`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/972dc35) | 2026-12-07 | opencode/qa | docs(ac): marcar AC-28 en verde con las E2E (#26) |
| [`26051f6`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/26051f6) | 2026-12-07 | opencode/qa | docs(changelog): registrar las pruebas E2E del flujo (#26) |
| [`dbc5ea8`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/dbc5ea8) | 2026-12-07 | opencode/qa | test(e2e): flujo completo de cotización en teléfono y PC (#26) |
| [`7e16ae9`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/7e16ae9) | 2026-12-07 | opencode/devops | feat(deploy): Dockerfile y configuración de Render (#25) |
| [`f6cd4a8`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/f6cd4a8) | 2026-12-07 | claude-code/backend | fix(pdf): medir los términos como se dibujan, D-13 completo y terms privados (#24) |
| [`e7964fe`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/e7964fe) | 2026-12-07 | claude-code/backend | test(pdf): página límite de los términos, puntos de D-13 y terms privados (rojo) (#24) |
| [`82f079a`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/82f079a) | 2026-12-07 | claude-code/backend | docs: CHANGELOG del PDF de cotización (#24) |
| [`a02f6bd`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/a02f6bd) | 2026-12-07 | claude-code/backend | feat(pdf): vendedora desde company.json y restricción de imagen en ADR-0004 (#24) |
| [`d6c7629`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/d6c7629) | 2026-12-07 | claude-code/frontend | docs: CHANGELOG de vistas de cotización (#20) |
| [`2669c2c`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/2669c2c) | 2026-12-07 | claude-code/frontend | fix(web): historial con tope de 200 y aviso; cobertura AC-33 de / (#20) |
| [`444d984`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/444d984) | 2026-12-07 | claude-code/frontend | feat(web): historial filtrable, detalle y edición del borrador con tope de descuento (#20) |
| [`42efdfd`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/42efdfd) | 2026-12-07 | claude-code/backend | feat(pdf): ruta GET /quotes/:id/pdf y company_header en el seed (#24) |
| [`e5cd77e`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/e5cd77e) | 2026-12-07 | claude-code/backend | test(pdf): AC-27 ruta GET /quotes/:id/pdf y company_header del seed (rojo) (#24) |
| [`05aa630`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/05aa630) | 2026-12-07 | claude-code/backend | feat(pdf): modelo y render del PDF de cotización con PDFKit (#24) |
| [`2292ed4`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/2292ed4) | 2026-12-07 | claude-code/frontend | test(web): pruebas de vistas de cotización e historial en rojo (#20) |
| [`7b31c25`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/7b31c25) | 2026-12-07 | claude-code/backend | test(pdf): AC-27 modelo del documento (rojo) (#24) |
| [`8de2068`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/8de2068) | 2026-12-07 | claude-code/backend | docs(spec): ADR-0004 PDF con PDFKit y detalle de BR-14 (#24) |
| [`c706c95`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/c706c95) | 2026-12-06 | claude-code/qa | docs(agents): la regla 3c precisa que el máximo limita el descuento adicional (#13) |
| [`d0564ec`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/d0564ec) | 2026-12-06 | claude-code/backend | fix(quotes): desbordes de int4 → 422 AMOUNT_OUT_OF_RANGE y PATCH calculado con la fila bloqueada (#19) |
| [`abca47e`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/abca47e) | 2026-12-06 | claude-code/backend | test(quotes): desbordes de int4 → 422 y PATCH simultáneos con totales consistentes; staff y AC-22 (rojo) (#19) |
| [`2db2e65`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/2db2e65) | 2026-12-06 | claude-code/frontend | fix(catalog): correcciones de la revisión del PR #56 (#18) |
| [`3c6cd73`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/3c6cd73) | 2026-12-06 | claude-code/backend | fix(quotes): PATCH conserva el cliente, historial con límite e índice parcial, vigencia desde hoy (#19) |
| [`584929f`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/584929f) | 2026-12-06 | claude-code/backend | test(quotes): PATCH conserva campos del cliente, historial con límite e índice, vigencia desde hoy (rojo) (#19) |
| [`167e53e`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/167e53e) | 2026-12-06 | claude-code/frontend | test(catalog): pruebas rojas de las correcciones de la revisión del PR #56 (#18) |
| [`11e9d82`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/11e9d82) | 2026-12-06 | claude-code/backend | docs(quotes): CHANGELOG y AI log de cotizaciones (#19) |
| [`36214c4`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/36214c4) | 2026-12-06 | claude-code/backend | feat(quotes): totales con zona, visitas extra e ITBMS desde la BD con quoteTotals (#19) |
| [`c00984e`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/c00984e) | 2026-12-06 | claude-code/qa | test(pricing): propiedades con fast-check y cota per_m2 corregida (#13) |
| [`e00b918`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/e00b918) | 2026-12-06 | claude-code/backend | test(quotes): totales con zona, visitas extra e ITBMS leídos de la BD (rojo) (#19) |
| [`c071c01`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/c071c01) | 2026-12-06 | claude-code/frontend | docs(catalog): crítica de Impeccable, AC, CHANGELOG y AI log (#18) |
| [`8324e3f`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/8324e3f) | 2026-12-06 | claude-code/backend | fix(quotes): re-cotizar copia el cliente en vez de compartir su fila (#19) |
| [`1d19924`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/1d19924) | 2026-12-06 | claude-code/backend | test(quotes): re-cotizar no comparte el cliente con la cotización final (rojo) (#19) |
| [`df58455`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/df58455) | 2026-12-06 | claude-code/frontend | feat(catalog): administración del catálogo: celdas, precios, ajuste masivo y descuentos (#18) |
| [`89ad886`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/89ad886) | 2026-12-06 | claude-code/backend | feat(quotes): borrador con número correlativo, congelado de precios, estados y vigencia (#19) |
| [`020e86e`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/020e86e) | 2026-12-06 | claude-code/backend | fix(pricing): QuoteAmounts, topes int4 e ITBMS ≤ 100 % en totales (#12) |
| [`af32057`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/af32057) | 2026-12-06 | claude-code/backend | test(pricing): topes int4, ITBMS ≤ 100 % y errores no PricingError en totales (#12) |
| [`1602bc5`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/1602bc5) | 2026-12-06 | claude-code/frontend | test(catalog): pruebas rojas de la administración del catálogo (#18) |
| [`40113bc`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/40113bc) | 2026-12-06 | claude-code/backend | test(quotes): borrador, congelado, estados, vigencia y numeración concurrente (rojo) (#19) |
| [`04f5d55`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/04f5d55) | 2026-12-06 | claude-code/qa | test(pricing): pruebas de propiedades de priceLine con semilla fija (#13) |
| [`c98fbf6`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/c98fbf6) | 2026-12-06 | claude-code/backend | feat(pricing): totales de la cotización con zona, visitas e ITBMS (#12) |
| [`03a5f05`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/03a5f05) | 2026-12-06 | claude-code/backend | test(pricing): totales de la cotización con zona, visitas e ITBMS (#12) |
| [`6c8225d`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/6c8225d) | 2026-12-06 | claude-code/backend | test(catalog): loadCatalog alimenta priceLine con el DEMO (motor e instalación) (#15) |
| [`bf37aab`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/bf37aab) | 2026-12-06 | claude-code/backend | feat(catalog): loadCatalog con servicios de instalación; spec, CHANGELOG y nota de valores ficticios (#15) |
| [`b95d895`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/b95d895) | 2026-12-06 | claude-code/backend | test(catalog): loadCatalog con servicios de instalación y códigos del producto; tipos de #51 (rojo) (#15) |
| [`0df9efa`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/0df9efa) | 2026-12-06 | claude-code/backend | fix(catalog): rechazar catálogo sin productos, área mínima de papel y mallas, seed sin DEMO en producción (#15) |
| [`f2b1fd7`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/f2b1fd7) | 2026-12-06 | claude-code/backend | test(catalog): catálogo vacío, área mínima, seed en producción y menores de la revisión (rojo) (#15) |
| [`0ea8b2d`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/0ea8b2d) | 2026-12-06 | claude-code/backend | fix(pricing): instalación sin descuento adicional, accesorios por categoría y piso del máximo (#11) |
| [`a05961c`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/a05961c) | 2026-12-06 | claude-code/backend | test(pricing): correcciones de revisión: servicios sin descuento adicional, accesorios por categoría, per_m2 y doble redondeo (rojo) (#11) |
| [`00f14d0`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/00f14d0) | 2026-12-06 | claude-code/frontend | fix(web): conservar flags de la IA, topes en la revisión, error genérico y accesibilidad (#22) |
| [`db6ff03`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/db6ff03) | 2026-12-06 | claude-code/frontend | test(web): flags conservados, límites, error inesperado y accesibilidad en la revisión (rojo) (#22) |
| [`ff6a9e5`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/ff6a9e5) | 2026-12-06 | claude-code/frontend | fix(web): swap de 403/404 con hx-boost, anuncio persistente y foco al volver atrás (#48) |
| [`b1b7358`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/b1b7358) | 2026-12-06 | claude-code/frontend | test(web): AC-33 swap de 403/404 con hx-boost, anuncio persistente, atrás, traversal real y 404 de /mcp (rojo) (#48) |
| [`288530b`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/288530b) | 2026-12-06 | claude-code/backend | docs(catalog): conteos del AI log, loadCatalog en el spec y orden en producción (#15) |
| [`f1500e4`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/f1500e4) | 2026-12-06 | claude-code/backend | feat(catalog): validación Zod, importador idempotente y loadCatalog (#15) |
| [`22044bd`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/22044bd) | 2026-12-06 | claude-code/backend | feat(pricing): neto por componente, accesorios, instalación y descuento adicional con tope (#11) |
| [`4036c68`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/4036c68) | 2026-12-06 | claude-code/frontend | feat(web): UI de extracción con flags, carga manual y aprobación (#22) |
| [`30a2959`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/30a2959) | 2026-12-06 | claude-code/frontend | feat(web): 404 en el shell, htmx local, foco al navegar y login con estilos (#48) |
| [`d842403`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/d842403) | 2026-12-06 | claude-code/backend | test(catalog): validación e importador del catálogo JSON con el DEMO (rojo) (#15) |
| [`38bbf7b`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/38bbf7b) | 2026-12-06 | claude-code/backend | test(pricing): descuento estándar, adicional con tope, accesorios e instalación (rojo) (#11) |
| [`19661e7`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/19661e7) | 2026-12-06 | claude-code/frontend | test(web): AC-34 UI de extracción con flags, carga manual y aprobación (rojo) (#22) |
| [`6354e25`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/6354e25) | 2026-12-06 | claude-code/frontend | test(web): AC-33 404 en el shell, htmx local con integrity, foco al navegar y login con estilos (rojo) (#48) |
| [`4dd2011`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/4dd2011) | 2026-12-06 | claude-code/frontend | fix(auth): /assets/* públicos para el layout y el login; pruebas de auth con las rutas web (#17) |
| [`a6bc671`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/a6bc671) | 2026-12-06 | claude-code/frontend | test(web): AC-33 con sesión, redirección sin sesión y /assets públicos (rojo) (#17) |
| [`f7e894a`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/f7e894a) | 2026-12-06 | claude-code/frontend | feat(web): capturas 390×844, theme-color en hex y crítica de Impeccable (#17) |
| [`7e16800`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/7e16800) | 2026-12-06 | claude-code/planner | docs(git): relevo de revisores y tabla fuera de la lista (#45) |
| [`5826d78`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/5826d78) | 2026-12-06 | opencode/frontend | feat(web): layout base y dirección de diseño (trabajo de OpenCode, sin terminar) (#17) |
| [`7535c74`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/7535c74) | 2026-12-05 | claude-code/planner | docs(git): regla de merge y revisiones única en la skill (#45) |
| [`046e144`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/046e144) | 2026-12-05 | claude-code/planner | docs(git): el coordinador ejecuta merges con aprobación explícita de Jorge (#45) |
| [`2b84b80`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/2b84b80) | 2026-12-05 | claude-code/backend | fix(ai): montos en reason y campos libres, menos falsos positivos y negativos (#43) |
| [`8a3dcf7`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/8a3dcf7) | 2026-12-05 | claude-code/backend | test(ai): falsos positivos/negativos de montos, reason de flags y campos libres (#43) |
| [`c6f9a78`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/c6f9a78) | 2026-12-05 | claude-code/backend | docs: ExtractedLine (notes y flag de producto), CHANGELOG y AI log (#43) |
| [`25ac190`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/25ac190) | 2026-12-05 | claude-code/backend | fix(ai): descartar montos en notes, no suponer cantidad y flag de producto en productId (#43) |
| [`6969a98`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/6969a98) | 2026-12-05 | claude-code/backend | test(ai): montos en notes, cantidad sin suponer y flag de producto único (#43) |
| [`fbcec16`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/fbcec16) | 2026-12-05 | claude-code/backend | chore(env): APP_ORIGIN y nota de SESSION_SECRET en .env.example (#16) |
| [`3e241d3`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/3e241d3) | 2026-12-05 | claude-code/backend | fix(auth): CSRF tras proxy, límite de intentos, 403 en HTML y secreto de 32 (#16) |
| [`194f4d9`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/194f4d9) | 2026-12-05 | claude-code/backend | test(auth): pruebas en rojo de la revisión: CSRF tras proxy, límite de intentos, 403 y secreto (#16) |
| [`cb0cc15`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/cb0cc15) | 2026-12-05 | claude-code/backend | docs: AI log con la verificación final (#16) |
| [`81734c5`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/81734c5) | 2026-12-06 | dependabot | chore(deps): Bump gitleaks/gitleaks-action from 2 to 3 |
| [`80b64f4`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/80b64f4) | 2026-12-06 | dependabot | chore(deps): Bump github/codeql-action from 3 to 4 |
| [`9983b7d`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/9983b7d) | 2026-12-05 | claude-code/backend | docs: corregir conteo de pruebas en el AI log (#21) |
| [`36e6a20`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/36e6a20) | 2026-12-05 | claude-code/backend | docs(spec): observaciones de la revisión de OpenCode (#10) |
| [`a452e65`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/a452e65) | 2026-12-05 | claude-code/backend | docs: spec de /api/extract, AC-23..26 en 🟨, CHANGELOG y AI log (#21) |
| [`a3e67e8`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/a3e67e8) | 2026-12-05 | claude-code/backend | chore(env): variables del admin inicial en .env.example (#16) |
| [`515f531`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/515f531) | 2026-12-05 | claude-code/backend | feat(ai): texto libre → líneas validadas con Zod y POST /api/extract (#21) |
| [`e144815`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/e144815) | 2026-12-05 | claude-code/backend | docs: CHANGELOG, AC y AI log de autenticación (#16) |
| [`b209009`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/b209009) | 2026-12-05 | claude-code/backend | feat(auth): sesión en cookie firmada, roles admin/staff y admin inicial (#16) |
| [`89bd43a`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/89bd43a) | 2026-12-05 | claude-code/backend | test(ai): pruebas AC-23 a AC-26 de extracción con cliente LLM falso (#21) |
| [`a89415b`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/a89415b) | 2026-12-05 | claude-code/backend | test(auth): pruebas AC-17 y AC-22 de sesión y roles, en rojo (#16) |
| [`98511c5`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/98511c5) | 2026-12-05 | claude-code/backend | docs(spec): reglas de sesión y roles en api.md (#16) |
| [`bff26ec`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/bff26ec) | 2026-12-05 | claude-code/backend | feat(db): list_price_cents en productos y tablas con unit inch\|cm (migración 0002) (#10) |
| [`ea77436`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/ea77436) | 2026-12-05 | claude-code/backend | test(db): pruebas en rojo de list_price_cents en productos fixed y unit inch\|cm (#10) |
| [`1be936d`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/1be936d) | 2026-12-05 | claude-code/backend | feat(pricing): precio de productos fijos y tablas de toldos en cm enteros (#10) |
| [`96eca14`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/96eca14) | 2026-12-05 | claude-code/backend | test(pricing): pruebas en rojo de productos fijos y tablas de toldos en cm (#10) |
| [`172eac9`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/172eac9) | 2026-12-05 | claude-code/backend | docs(spec): precio de productos fijos y tablas de toldos en cm enteros (#10) |
| [`a5819b5`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/a5819b5) | 2026-12-05 | claude-code/backend | docs: data-model, CHANGELOG y AI log de la ronda de revisión (#6) |
| [`04cdecf`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/04cdecf) | 2026-12-05 | claude-code/backend | fix(db): CHECK >= 0 en todos los montos, jsonb sin doble codificación y /health inyectable (#6) |
| [`a43b87d`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/a43b87d) | 2026-12-05 | claude-code/backend | test(db): BD de prueba única, montos negativos, /health down, seed y jsonb (#6) |
| [`4d40bd4`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/4d40bd4) | 2026-12-05 | claude-code/backend | feat(pricing): piezas que suman área, mínimo sobre la línea y toldos en metros (#10) |
| [`5a52714`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/5a52714) | 2026-12-05 | claude-code/backend | test(pricing): pruebas en rojo de mínimo de mallas, piezas sumadas y toldos en metros (#10) |
| [`fa38f1d`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/fa38f1d) | 2026-12-05 | claude-code/backend | docs(spec): mínimo de mallas 4 m², piezas que suman área y toldos en cm (#10) |
| [`afeb5c4`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/afeb5c4) | 2026-12-05 | claude-code/backend | fix(pricing): rechazar medidas inválidas con INVALID_MEASURE (#10) |
| [`ed157ed`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/ed157ed) | 2026-12-05 | claude-code/backend | test(pricing): pruebas en rojo de medidas inválidas (#10) |
| [`ed90095`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/ed90095) | 2026-12-05 | claude-code/backend | docs: comandos de BD, AC-32, api.md, data-model, CHANGELOG y AI log (#6) |
| [`032de0f`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/032de0f) | 2026-12-05 | claude-code/backend | feat(db): PostgreSQL local, Drizzle con Bun.SQL y migración inicial (#6) |
| [`e346295`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/e346295) | 2026-12-05 | claude-code/backend | test(db): prueba de integración de la migración y /health con BD (#6) |
| [`5671864`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/5671864) | 2026-12-05 | claude-code/backend | docs(pricing): AC en 🟨, AI log y CHANGELOG del motor base (#10) |
| [`e580eda`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/e580eda) | 2026-12-05 | claude-code/backend | feat(pricing): motor puro con modelos grid, per_m2 y fixed (#10) |
| [`205d741`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/205d741) | 2026-12-05 | claude-code/backend | test(pricing): pruebas en rojo de tablas, m² y fijos con catálogo DEMO (#10) |
| [`e6e7bb0`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/e6e7bb0) | 2026-12-05 | claude-code/planner | docs(git): merge commits en lugar de squash merge (#37) |
| [`20be1f0`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/20be1f0) | 2026-12-05 | claude-code/devops | ci(orca): copiar .env a cada worktree nuevo de Orca (#35) |
| [`3d20073`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/3d20073) | 2026-12-05 | opencode/devops | chore(devops): cubrir vistas TSX en Biome y aclarar AI log (#5) |
| [`e9ffae7`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/e9ffae7) | 2026-12-05 | claude-code/planner | docs(agentes): aplicar revisión de Copilot (#32) |
| [`915d740`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/915d740) | 2026-12-05 | opencode/devops | docs(spec): marcar AC-32 en verde tras el CI (#5) |
| [`30f66d2`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/30f66d2) | 2026-12-05 | opencode/devops | docs: confirmar comandos del scaffolding y registrar en AI log (#5) |
| [`9ce4184`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/9ce4184) | 2026-12-05 | opencode/devops | docs(spec): aclarar el contrato de GET /health y agregar AC-32 (#5) |
| [`0981bc6`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/0981bc6) | 2026-12-05 | opencode/devops | chore(devops): scaffolding de Bun + Hono + TypeScript estricto (#5) |
| [`5fca858`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/5fca858) | 2026-12-05 | claude-code/planner | docs(agentes): incorporar GitHub Copilot CLI como revisor 2 y QA de apoyo (#32) |
| [`88e51cf`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/88e51cf) | 2026-12-05 | claude-code/planner | docs(spec): reemplazar montos de cotizaciones reales por valores [DEMO] |
| [`17a41d8`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/17a41d8) | 2026-12-06 | dependabot | chore(deps): Bump actions/upload-artifact from 4 to 7 |
| [`4467c2e`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/4467c2e) | 2026-12-06 | dependabot | chore(deps): Bump actions/checkout from 4 to 7 |
| [`1ea8176`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/1ea8176) | 2026-12-05 | claude-code/planner | chore: planificación inicial, specs, reglas de agentes y CI |

## Merges

| Commit | Fecha | Tipo | Autor | Mensaje |
|---|---|---|---|---|
| [`4f27da0`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/4f27da0) | 2026-12-16 | PR (decisión de Jorge) | Jorge | Merge pull request #96 from JorgeIzarra/feat/catalogo-categorias |
| [`92a9df3`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/92a9df3) | 2026-12-16 | sincronización | Jorge | Merge branch 'main' into feat/catalogo-categorias |
| [`a6f248b`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/a6f248b) | 2026-12-16 | PR (decisión de Jorge) | Jorge | Merge pull request #95 from JorgeIzarra/feat/login-centrado-catalogo |
| [`6e85379`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/6e85379) | 2026-12-16 | PR (decisión de Jorge) | Jorge | Merge pull request #94 from JorgeIzarra/feat/navegacion-lateral |
| [`8929255`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/8929255) | 2026-12-13 | PR (decisión de Jorge) | Jorge | Merge pull request #93 from JorgeIzarra/docs/contexto-pruebas-manuales |
| [`804a7c1`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/804a7c1) | 2026-12-13 | PR (decisión de Jorge) | Jorge | Merge pull request #92 from JorgeIzarra/feat/motor-y-accesorios |
| [`7027448`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/7027448) | 2026-12-13 | PR (decisión de Jorge) | Jorge | Merge pull request #91 from JorgeIzarra/fix/estilos-sin-parpadeo |
| [`959d001`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/959d001) | 2026-12-13 | PR (decisión de Jorge) | Jorge | Merge pull request #90 from JorgeIzarra/fix/sugerir-productos-sin-coincidencia |
| [`a84211b`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/a84211b) | 2026-12-13 | PR (decisión de Jorge) | Jorge | Merge pull request #88 from JorgeIzarra/feat/boton-cerrar-sesion |
| [`6ecec16`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/6ecec16) | 2026-12-13 | PR (decisión de Jorge) | Jorge | Merge pull request #87 from JorgeIzarra/agent/claude/docs/release-1.0.0 |
| [`7807bdd`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/7807bdd) | 2026-12-13 | PR (decisión de Jorge) | Jorge | Merge pull request #86 from JorgeIzarra/agent/claude/docs/metricas-entregables |
| [`bd610a0`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/bd610a0) | 2026-12-13 | sincronización | Jorge | Merge remote-tracking branch 'origin/main' into agent/claude/docs/metricas-entregables |
| [`196b348`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/196b348) | 2026-12-13 | PR (decisión de Jorge) | Jorge | Merge pull request #85 from JorgeIzarra/agent/claude/docs/diagrama-final |
| [`4dec459`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/4dec459) | 2026-12-13 | PR (decisión de Jorge) | Jorge | Merge pull request #84 from JorgeIzarra/agent/claude/docs/env-example |
| [`67436dd`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/67436dd) | 2026-12-13 | PR (decisión de Jorge) | Jorge | Merge pull request #83 from JorgeIzarra/agent/claude/docs/specs-al-dia |
| [`b2f30b9`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/b2f30b9) | 2026-12-13 | sincronización | Jorge | Merge remote-tracking branch 'origin/main' into agent/claude/docs/specs-al-dia |
| [`b350661`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/b350661) | 2026-12-13 | PR (decisión de Jorge) | Jorge | Merge pull request #82 from JorgeIzarra/agent/claude/docs/readme |
| [`947ac53`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/947ac53) | 2026-12-13 | sincronización | Jorge | Merge origin/main en agent/claude/docs/readme (#81) |
| [`0d0a060`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/0d0a060) | 2026-12-13 | PR (decisión de Jorge) | Jorge | Merge pull request #81 from JorgeIzarra/agent/claude/backend/vendedora |
| [`af2f608`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/af2f608) | 2026-12-13 | PR (decisión de Jorge) | Jorge | Merge pull request #80 from JorgeIzarra/agent/claude/backend/demo-quotes |
| [`3e3aa1c`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/3e3aa1c) | 2026-12-13 | sincronización | Jorge | Merge origin/main en agent/claude/backend/demo-quotes |
| [`f18e52b`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/f18e52b) | 2026-12-13 | PR (decisión de Jorge) | Jorge | Merge pull request #79 from JorgeIzarra/agent/claude/frontend/ux-5b-seguimiento |
| [`f234ab1`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/f234ab1) | 2026-12-13 | PR (decisión de Jorge) | Jorge | Merge pull request #77 from JorgeIzarra/agent/claude/frontend/ux-5-marca |
| [`1675a55`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/1675a55) | 2026-12-13 | sincronización | Jorge | Merge branch 'main' into agent/claude/frontend/ux-5-marca |
| [`c1c65ae`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/c1c65ae) | 2026-12-12 | PR (decisión de Jorge) | Jorge | Merge pull request #78 from JorgeIzarra/agent/claude/frontend/ux-4b-seguimiento |
| [`0ebcdc5`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/0ebcdc5) | 2026-12-12 | sincronización | Jorge | Merge branch 'main' into agent/claude/frontend/ux-4b-seguimiento |
| [`a06237f`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/a06237f) | 2026-12-12 | sincronización | Jorge | Merge origin/main en ux-5-marca (#75, #76) y re-tinte de --ok y --sun-wash |
| [`2199bf5`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/2199bf5) | 2026-12-12 | PR (decisión de Jorge) | Jorge | Merge pull request #75 from JorgeIzarra/agent/claude/frontend/ux-3-detalle |
| [`523a14d`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/523a14d) | 2026-12-12 | sincronización | Jorge | Merge remote-tracking branch 'origin/main' into agent/claude/frontend/ux-3-detalle |
| [`4a8f192`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/4a8f192) | 2026-12-12 | PR (decisión de Jorge) | Jorge | Merge pull request #76 from JorgeIzarra/agent/claude/frontend/ux-4-lineas |
| [`dbb86ea`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/dbb86ea) | 2026-12-11 | PR (decisión de Jorge) | Jorge | Merge pull request #74 from JorgeIzarra/agent/claude/frontend/ux-1-formularios |
| [`a084c3e`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/a084c3e) | 2026-12-11 | sincronización | Jorge | Merge remote-tracking branch 'origin/main' into agent/claude/frontend/ux-1-formularios |
| [`aedb66a`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/aedb66a) | 2026-12-11 | PR (decisión de Jorge) | Jorge | Merge pull request #73 from JorgeIzarra/agent/claude/frontend/ux-2-pdf |
| [`f46a284`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/f46a284) | 2026-12-11 | sincronización | Jorge | Merge remote-tracking branch 'origin/main' into agent/claude/frontend/ux-2-pdf |
| [`0154ba9`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/0154ba9) | 2026-12-11 | sincronización | Jorge | Merge remote-tracking branch 'origin/main' into agent/claude/frontend/ux-1-formularios |
| [`9537fc6`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/9537fc6) | 2026-12-11 | PR (decisión de Jorge) | Jorge | Merge pull request #72 from JorgeIzarra/agent/claude/frontend/ux-auditoria |
| [`acd85ee`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/acd85ee) | 2026-12-11 | PR (decisión de Jorge) | Jorge | Merge pull request #71 from JorgeIzarra/agent/claude/devops/23-env-modelo |
| [`e7f131e`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/e7f131e) | 2026-12-11 | PR (decisión de Jorge) | Jorge | Merge pull request #69 from JorgeIzarra/agent/claude/qa/23-evals-ia |
| [`19c306a`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/19c306a) | 2026-12-11 | sincronización | Jorge | Merge remote-tracking branch 'origin/main' into agent/claude/qa/23-evals-ia |
| [`4e2c217`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/4e2c217) | 2026-12-11 | PR (decisión de Jorge) | Jorge | Merge pull request #68 from JorgeIzarra/agent/claude/backend/28-mcp |
| [`3aec6bf`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/3aec6bf) | 2026-12-11 | sincronización | Jorge | Merge origin/main (#70) en agent/claude/backend/28-mcp (#28) |
| [`7d073ba`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/7d073ba) | 2026-12-11 | PR (decisión de Jorge) | Jorge | Merge pull request #70 from JorgeIzarra/agent/opencode/docs/30-resumen-ai-log |
| [`9931bb7`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/9931bb7) | 2026-12-11 | sincronización | Jorge | Merge remote-tracking branch 'origin/main' into agent/opencode/docs/30-resumen-ai-log |
| [`ab2d966`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/ab2d966) | 2026-12-11 | sincronización | Jorge | Merge origin/main (#67) en agent/claude/backend/28-mcp (#28) |
| [`783352e`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/783352e) | 2026-12-11 | PR (decisión de Jorge) | Jorge | Merge pull request #67 from JorgeIzarra/agent/claude/ui/53-selector-producto |
| [`2d39e2b`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/2d39e2b) | 2026-12-11 | sincronización | Jorge | Merge remote-tracking branch 'origin/main' into agent/claude/qa/23-evals-ia |
| [`943a47e`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/943a47e) | 2026-12-09 | PR (decisión de Jorge) | Jorge | Merge pull request #66 from JorgeIzarra/agent/claude/backend/9-catalogo-real |
| [`396c255`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/396c255) | 2026-12-09 | sincronización | Jorge | Merge origin/main (#65) en agent/claude/backend/9-catalogo-real (#9) |
| [`2b72851`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/2b72851) | 2026-12-09 | PR (decisión de Jorge) | Jorge | Merge pull request #65 from JorgeIzarra/agent/claude/backend/60-tela-por-linea |
| [`74d242e`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/74d242e) | 2026-12-09 | PR (decisión de Jorge) | Jorge | Merge pull request #64 from JorgeIzarra/agent/claude/planner/63-docs-despliegue-render |
| [`536d153`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/536d153) | 2026-12-09 | PR (decisión de Jorge) | Jorge | Merge pull request #62 from JorgeIzarra/agent/opencode/qa/26-e2e-playwright |
| [`06a9f90`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/06a9f90) | 2026-12-07 | sincronización | Jorge | Merge origin/main (#61) en agent/opencode/qa/26-e2e-playwright (#26) |
| [`dd27566`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/dd27566) | 2026-12-07 | PR (decisión de Jorge) | Jorge | Merge pull request #61 from JorgeIzarra/agent/opencode/devops/25-docker-render |
| [`e84f2a6`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/e84f2a6) | 2026-12-07 | PR (decisión de Jorge) | Jorge | Merge pull request #59 from JorgeIzarra/agent/claude/backend/24-pdf |
| [`155c8b5`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/155c8b5) | 2026-12-07 | sincronización | Jorge | Merge origin/main (#58) en agent/claude/backend/24-pdf (#24) |
| [`c6dfab4`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/c6dfab4) | 2026-12-07 | PR (decisión de Jorge) | Jorge | Merge pull request #58 from JorgeIzarra/agent/claude/frontend/20-vistas-cotizacion |
| [`88e916e`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/88e916e) | 2026-12-07 | PR (decisión de Jorge) | Jorge | Merge pull request #55 from JorgeIzarra/agent/claude/qa/13-propiedades |
| [`f91b033`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/f91b033) | 2026-12-07 | sincronización | Jorge | Merge remote-tracking branch 'origin/main' into agent/claude/qa/13-propiedades |
| [`4501330`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/4501330) | 2026-12-06 | PR (decisión de Jorge) | Jorge | Merge pull request #57 from JorgeIzarra/agent/claude/backend/19-cotizaciones |
| [`5adba14`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/5adba14) | 2026-12-06 | sincronización | Jorge | Merge remote-tracking branch 'origin/main' into agent/claude/qa/13-propiedades |
| [`e88659e`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/e88659e) | 2026-12-06 | sincronización | Jorge | Merge remote-tracking branch 'origin/main' into agent/claude/backend/19-cotizaciones |
| [`b42cb09`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/b42cb09) | 2026-12-06 | PR (decisión de Jorge) | Jorge | Merge pull request #56 from JorgeIzarra/agent/claude/frontend/18-admin-catalogo |
| [`68a56ea`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/68a56ea) | 2026-12-06 | sincronización | Jorge | Merge remote-tracking branch 'origin/main' into agent/claude/qa/13-propiedades |
| [`1d4a720`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/1d4a720) | 2026-12-06 | sincronización | Jorge | Merge remote-tracking branch 'origin/main' into agent/claude/frontend/18-admin-catalogo |
| [`d533ac3`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/d533ac3) | 2026-12-06 | sincronización | Jorge | Merge remote-tracking branch 'origin/main' into agent/claude/backend/19-cotizaciones |
| [`c72e18e`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/c72e18e) | 2026-12-06 | PR (decisión de Jorge) | Jorge | Merge pull request #54 from JorgeIzarra/agent/claude/backend/12-totales |
| [`e395d08`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/e395d08) | 2026-12-06 | PR (decisión de Jorge) | Jorge | Merge pull request #52 from JorgeIzarra/agent/claude/backend/15-catalogo |
| [`645a875`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/645a875) | 2026-12-06 | sincronización | Jorge | Merge remote-tracking branch 'origin/main' into agent/claude/backend/15-catalogo |
| [`5d30db3`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/5d30db3) | 2026-12-06 | PR (decisión de Jorge) | Jorge | Merge pull request #51 from JorgeIzarra/agent/claude/backend/11-descuentos |
| [`8c76c17`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/8c76c17) | 2026-12-06 | sincronización | Jorge | Merge remote-tracking branch 'origin/main' into agent/claude/backend/11-descuentos |
| [`619a1fe`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/619a1fe) | 2026-12-06 | PR (decisión de Jorge) | Jorge | Merge pull request #49 from JorgeIzarra/agent/claude/frontend/48-pulir-layout |
| [`7962c1d`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/7962c1d) | 2026-12-06 | sincronización | Jorge | Merge remote-tracking branch 'origin/main' into agent/claude/backend/15-catalogo |
| [`aa5e9a9`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/aa5e9a9) | 2026-12-06 | sincronización | Jorge | Merge remote-tracking branch 'origin/main' into agent/claude/frontend/48-pulir-layout |
| [`e66d062`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/e66d062) | 2026-12-06 | PR (decisión de Jorge) | Jorge | Merge pull request #50 from JorgeIzarra/agent/claude/frontend/22-ui-extraccion |
| [`742610b`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/742610b) | 2026-12-06 | PR (decisión de Jorge) | Jorge | Merge pull request #47 from JorgeIzarra/agent/opencode/frontend/17-layout-base |
| [`0fa32f0`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/0fa32f0) | 2026-12-06 | sincronización | Jorge | Merge remote-tracking branch 'origin/main' into agent/opencode/frontend/17-layout-base |
| [`725cd6c`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/725cd6c) | 2026-12-06 | PR (decisión de Jorge) | Jorge | Merge pull request #4 from JorgeIzarra/dependabot/github_actions/actions/upload-artifact-7 |
| [`72d9213`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/72d9213) | 2026-12-06 | PR (decisión de Jorge) | Jorge | Merge pull request #3 from JorgeIzarra/dependabot/github_actions/gitleaks/gitleaks-action-3 |
| [`4e43bf7`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/4e43bf7) | 2026-12-06 | PR (decisión de Jorge) | Jorge | Merge pull request #46 from JorgeIzarra/agent/claude/planner/45-merge-por-coordinador |
| [`6f320fa`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/6f320fa) | 2026-12-06 | sincronización | Jorge | chore: resolver conflicto con main en el AI log (#45) |
| [`2eeefa0`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/2eeefa0) | 2026-12-06 | PR (decisión de Jorge) | Jorge | Merge pull request #44 from JorgeIzarra/agent/claude/backend/43-ia-ac25-ac24 |
| [`544fd52`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/544fd52) | 2026-12-06 | sincronización | Jorge | chore: resolver conflicto con main en el AI log (#43) |
| [`b34abfd`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/b34abfd) | 2026-12-06 | PR (decisión de Jorge) | Jorge | Merge pull request #41 from JorgeIzarra/agent/claude/backend/16-auth |
| [`ddcaeed`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/ddcaeed) | 2026-12-06 | sincronización | Jorge | Merge remote-tracking branch 'origin/main' into agent/opencode/frontend/17-layout-base |
| [`d9eedd6`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/d9eedd6) | 2026-12-05 | sincronización | Jorge | chore: merge de origin/main (#42) y sesión obligatoria en /api/extract (#16) |
| [`0aaae7c`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/0aaae7c) | 2026-12-05 | PR (decisión de Jorge) | Jorge | Merge pull request #42 from JorgeIzarra/agent/claude/backend/21-modulo-ia |
| [`b00f69c`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/b00f69c) | 2026-12-05 | sincronización | Jorge | chore: merge de origin/main (#39) en la rama del #16 |
| [`85460aa`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/85460aa) | 2026-12-05 | sincronización | Jorge | chore: resolver conflicto con main en el CHANGELOG (#21) |
| [`67badfc`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/67badfc) | 2026-12-05 | PR (decisión de Jorge) | Jorge | Merge pull request #39 from JorgeIzarra/agent/claude/backend/10-motor-precios-base |
| [`00e181b`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/00e181b) | 2026-12-05 | PR (decisión de Jorge) | Jorge | Merge pull request #2 from JorgeIzarra/dependabot/github_actions/github/codeql-action-4 |
| [`d6b8b7f`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/d6b8b7f) | 2026-12-05 | PR (decisión de Jorge) | Jorge | Merge pull request #1 from JorgeIzarra/dependabot/github_actions/actions/checkout-7 |
| [`b62aef7`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/b62aef7) | 2026-12-05 | sincronización | Jorge | Merge origin/main (PR #40, Postgres + Drizzle) en la rama del #10 |
| [`b0611b2`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/b0611b2) | 2026-12-05 | PR (decisión de Jorge) | Jorge | Merge pull request #40 from JorgeIzarra/agent/claude/backend/6-postgres-drizzle |
| [`43e052f`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/43e052f) | 2026-12-05 | sincronización | Jorge | chore: resolver conflicto con main en el AI log (#6) |
| [`a123b81`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/a123b81) | 2026-12-05 | PR (decisión de Jorge) | Jorge | Merge pull request #38 from JorgeIzarra/agent/claude/planner/37-merge-commits |
| [`25f7ee1`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/25f7ee1) | 2026-12-05 | PR (decisión de Jorge) | Jorge | Merge pull request #36 from JorgeIzarra/agent/claude/devops/35-orca-setup-env |
| [`382a051`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/382a051) | 2026-12-05 | sincronización | Jorge | chore: resolver conflicto con main; LF en el repo y scripts/ en lint y tipos (#35) |
| [`84dfe8f`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/84dfe8f) | 2026-12-05 | PR (decisión de Jorge) | Jorge | Merge pull request #33 from JorgeIzarra/agent/claude/planner/32-copilot-agente |
| [`cab5126`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/cab5126) | 2026-12-05 | sincronización | Jorge | chore: resolver conflicto con main en el AI log (#32) |
| [`1b52bca`](https://github.com/JorgeIzarra/cotizador-decoratti/commit/1b52bca) | 2026-12-05 | PR (decisión de Jorge) | Jorge | Merge pull request #34 from JorgeIzarra/agent/opencode/devops/5-scaffolding |
