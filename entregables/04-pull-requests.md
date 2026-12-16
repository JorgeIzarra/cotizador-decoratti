# 4. Pull requests

61 PRs (59 mergeados). Los PRs de agentes llevan revisión con veredicto de otro agente (revisión cruzada Claude ↔ OpenCode, o un subagente revisor sin entorno local) y CI en verde antes del merge; los que nacen de un issue lo cierran con `Closes #N`. Los de Dependabot (#1–#4) son actualizaciones automáticas de dependencias. En GitHub: <https://github.com/JorgeIzarra/cotizador-decoratti/pulls?q=is%3Apr>.

| # | Título | Estado | Rama | Agente |
|---|---|---|---|---|
| [#1](https://github.com/JorgeIzarra/cotizador-decoratti/pull/1) | chore(deps): Bump actions/checkout from 4 to 7 | mergeado | `dependabot/github_actions/actions/checkout-7` | dependabot |
| [#2](https://github.com/JorgeIzarra/cotizador-decoratti/pull/2) | chore(deps): Bump github/codeql-action from 3 to 4 | mergeado | `dependabot/github_actions/github/codeql-action-4` | dependabot |
| [#3](https://github.com/JorgeIzarra/cotizador-decoratti/pull/3) | chore(deps): Bump gitleaks/gitleaks-action from 2 to 3 | mergeado | `dependabot/github_actions/gitleaks/gitleaks-action-3` | dependabot |
| [#4](https://github.com/JorgeIzarra/cotizador-decoratti/pull/4) | chore(deps): Bump actions/upload-artifact from 4 to 7 | mergeado | `dependabot/github_actions/actions/upload-artifact-7` | dependabot |
| [#33](https://github.com/JorgeIzarra/cotizador-decoratti/pull/33) | [claude/planner] Incorporar GitHub Copilot CLI como revisor 2 y QA de apoyo (#32) | mergeado | `agent/claude/planner/32-copilot-agente` | claude |
| [#34](https://github.com/JorgeIzarra/cotizador-decoratti/pull/34) | [opencode/devops] Scaffolding Bun + Hono + TS estricto (#5) | mergeado | `agent/opencode/devops/5-scaffolding` | opencode |
| [#36](https://github.com/JorgeIzarra/cotizador-decoratti/pull/36) | [claude/devops] Copiar .env a cada worktree de Orca (#35) | mergeado | `agent/claude/devops/35-orca-setup-env` | claude |
| [#38](https://github.com/JorgeIzarra/cotizador-decoratti/pull/38) | [claude/planner] Merge commits en lugar de squash merge (#37) | mergeado | `agent/claude/planner/37-merge-commits` | claude |
| [#39](https://github.com/JorgeIzarra/cotizador-decoratti/pull/39) | [claude/backend] Motor de precios: tablas, m² y fijos (#10) | mergeado | `agent/claude/backend/10-motor-precios-base` | claude |
| [#40](https://github.com/JorgeIzarra/cotizador-decoratti/pull/40) | [claude/backend] PostgreSQL local + Drizzle + migración inicial (#6) | mergeado | `agent/claude/backend/6-postgres-drizzle` | claude |
| [#41](https://github.com/JorgeIzarra/cotizador-decoratti/pull/41) | [claude/backend] Autenticación con sesión y roles (#16) | mergeado | `agent/claude/backend/16-auth` | claude |
| [#42](https://github.com/JorgeIzarra/cotizador-decoratti/pull/42) | [claude/backend] Módulo IA: texto → líneas validadas (#21) | mergeado | `agent/claude/backend/21-modulo-ia` | claude |
| [#44](https://github.com/JorgeIzarra/cotizador-decoratti/pull/44) | [claude/backend] Módulo IA: montos en notes, cantidad y flag de producto (#43) | mergeado | `agent/claude/backend/43-ia-ac25-ac24` | claude |
| [#46](https://github.com/JorgeIzarra/cotizador-decoratti/pull/46) | [claude/planner] Merges ejecutados por el coordinador con aprobación de Jorge (#45) | mergeado | `agent/claude/planner/45-merge-por-coordinador` | claude |
| [#47](https://github.com/JorgeIzarra/cotizador-decoratti/pull/47) | [opencode+claude/frontend] Layout base responsivo (#17) | mergeado | `agent/opencode/frontend/17-layout-base` | opencode |
| [#49](https://github.com/JorgeIzarra/cotizador-decoratti/pull/49) | Pulir layout base: 404 en el shell, htmx local, foco al navegar y login con estilos (#48) | mergeado | `agent/claude/frontend/48-pulir-layout` | claude |
| [#50](https://github.com/JorgeIzarra/cotizador-decoratti/pull/50) | [claude/frontend] UI de extracción: texto → líneas con datos faltantes marcados (#22) | mergeado | `agent/claude/frontend/22-ui-extraccion` | claude |
| [#51](https://github.com/JorgeIzarra/cotizador-decoratti/pull/51) | [claude/backend] Descuento estándar, adicional con tope, accesorios e instalación (#11) | mergeado | `agent/claude/backend/11-descuentos` | claude |
| [#52](https://github.com/JorgeIzarra/cotizador-decoratti/pull/52) | [claude/backend] Catálogo: validación, importador y lectura (#15) | mergeado | `agent/claude/backend/15-catalogo` | claude |
| [#54](https://github.com/JorgeIzarra/cotizador-decoratti/pull/54) | [claude/backend] Totales de la cotización: zona, visitas e ITBMS (#12) | mergeado | `agent/claude/backend/12-totales` | claude |
| [#55](https://github.com/JorgeIzarra/cotizador-decoratti/pull/55) | [claude/qa] Pruebas de propiedades del motor de precios (#13) | mergeado | `agent/claude/qa/13-propiedades` | claude |
| [#56](https://github.com/JorgeIzarra/cotizador-decoratti/pull/56) | [claude/frontend] Administración del catálogo: celdas, precios, ajuste masivo ±X % y descuentos (#18) | mergeado | `agent/claude/frontend/18-admin-catalogo` | claude |
| [#57](https://github.com/JorgeIzarra/cotizador-decoratti/pull/57) | [claude/backend] Cotizaciones: borrador, congelado de precios, estados, vigencia y numeración (#19) | mergeado | `agent/claude/backend/19-cotizaciones` | claude |
| [#58](https://github.com/JorgeIzarra/cotizador-decoratti/pull/58) | [claude/frontend] Vistas de cotización e historial (#20) | mergeado | `agent/claude/frontend/20-vistas-cotizacion` | claude |
| [#59](https://github.com/JorgeIzarra/cotizador-decoratti/pull/59) | [claude/backend] Generador de PDF con el formato de sus cotizaciones (#24) | mergeado | `agent/claude/backend/24-pdf` | claude |
| [#61](https://github.com/JorgeIzarra/cotizador-decoratti/pull/61) | [opencode/devops] Dockerfile y despliegue en Render (#25) | mergeado | `agent/opencode/devops/25-docker-render` | opencode |
| [#62](https://github.com/JorgeIzarra/cotizador-decoratti/pull/62) | [opencode/qa] Pruebas E2E del flujo completo en teléfono y PC (#26) | mergeado | `agent/opencode/qa/26-e2e-playwright` | opencode |
| [#64](https://github.com/JorgeIzarra/cotizador-decoratti/pull/64) | docs: primera carga en Render y registro de la tanda (#63) | mergeado | `agent/claude/planner/63-docs-despliegue-render` | claude |
| [#65](https://github.com/JorgeIzarra/cotizador-decoratti/pull/65) | [claude/backend] Tela por línea en el detalle y el PDF (#60) | mergeado | `agent/claude/backend/60-tela-por-linea` | claude |
| [#66](https://github.com/JorgeIzarra/cotizador-decoratti/pull/66) | [claude/backend] Digitalizar la lista de precios real (#9) | mergeado | `agent/claude/backend/9-catalogo-real` | claude |
| [#67](https://github.com/JorgeIzarra/cotizador-decoratti/pull/67) | [claude/ui] Selector de producto ambiguo en la UI de extracción (#53) | mergeado | `agent/claude/ui/53-selector-producto` | claude |
| [#68](https://github.com/JorgeIzarra/cotizador-decoratti/pull/68) | [claude/backend] Servidor MCP del núcleo y resolver de catálogo (#28) | mergeado | `agent/claude/backend/28-mcp` | claude |
| [#69](https://github.com/JorgeIzarra/cotizador-decoratti/pull/69) | [claude/qa] Evals de IA: 20 casos y comparación de modelos (#23) | mergeado | `agent/claude/qa/23-evals-ia` | claude |
| [#70](https://github.com/JorgeIzarra/cotizador-decoratti/pull/70) | [opencode/docs] Resumen y métricas del AI log (#30) | mergeado | `agent/opencode/docs/30-resumen-ai-log` | opencode |
| [#71](https://github.com/JorgeIzarra/cotizador-decoratti/pull/71) | chore(env): modelo de las evals en .env.example (#23) | mergeado | `agent/claude/devops/23-env-modelo` | claude |
| [#72](https://github.com/JorgeIzarra/cotizador-decoratti/pull/72) | [claude/frontend] Auditoría UX previa a la demo | mergeado | `agent/claude/frontend/ux-auditoria` | claude |
| [#73](https://github.com/JorgeIzarra/cotizador-decoratti/pull/73) | fix(pdf): el PDF sin marcador «LOGO» (auditoría UX P0-2) | mergeado | `agent/claude/frontend/ux-2-pdf` | claude |
| [#74](https://github.com/JorgeIzarra/cotizador-decoratti/pull/74) | fix(web): formularios y avisos compartidos (auditoría UX, PR 1) | mergeado | `agent/claude/frontend/ux-1-formularios` | claude |
| [#75](https://github.com/JorgeIzarra/cotizador-decoratti/pull/75) | Detalle de cotización: el total manda (auditoría UX, PR 3) | mergeado | `agent/claude/frontend/ux-3-detalle` | claude |
| [#76](https://github.com/JorgeIzarra/cotizador-decoratti/pull/76) | [claude/frontend] Auditoría UX PR 4: revisión de líneas | mergeado | `agent/claude/frontend/ux-4-lineas` | claude |
| [#77](https://github.com/JorgeIzarra/cotizador-decoratti/pull/77) | UX PR 5 · Identidad Decoratti: paleta del logo, logo en encabezado y PDF | mergeado | `agent/claude/frontend/ux-5-marca` | claude |
| [#78](https://github.com/JorgeIzarra/cotizador-decoratti/pull/78) | [claude/frontend] Seguimiento de la revisión de #76: menores de accesibilidad y CSS | mergeado | `agent/claude/frontend/ux-4b-seguimiento` | claude |
| [#79](https://github.com/JorgeIzarra/cotizador-decoratti/pull/79) | fix(pdf): menores de la revisión de #77 (PR 5b) | mergeado | `agent/claude/frontend/ux-5b-seguimiento` | claude |
| [#80](https://github.com/JorgeIzarra/cotizador-decoratti/pull/80) | feat(db): cotizaciones de ejemplo para la BD local (db:demo-quotes) | mergeado | `agent/claude/backend/demo-quotes` | claude |
| [#81](https://github.com/JorgeIzarra/cotizador-decoratti/pull/81) | feat(pdf): vendedora pública en el PDF (P-22) | mergeado | `agent/claude/backend/vendedora` | claude |
| [#82](https://github.com/JorgeIzarra/cotizador-decoratti/pull/82) | [claude/docs] README final del proyecto (#30) | mergeado | `agent/claude/docs/readme` | claude |
| [#83](https://github.com/JorgeIzarra/cotizador-decoratti/pull/83) | [claude/docs] Specs al día con el código (#30) | mergeado | `agent/claude/docs/specs-al-dia` | claude |
| [#84](https://github.com/JorgeIzarra/cotizador-decoratti/pull/84) | [claude/docs] .env.example al día | mergeado | `agent/claude/docs/env-example` | claude |
| [#85](https://github.com/JorgeIzarra/cotizador-decoratti/pull/85) | docs: diagrama de arquitectura final y comparación con el original (#30) | mergeado | `agent/claude/docs/diagrama-final` | claude |
| [#86](https://github.com/JorgeIzarra/cotizador-decoratti/pull/86) | [claude/docs] Métricas del AI log al día y checklist de entregables (#30) | mergeado | `agent/claude/docs/metricas-entregables` | claude |
| [#87](https://github.com/JorgeIzarra/cotizador-decoratti/pull/87) | [claude/coordinator] Versión 1.0.0 | mergeado | `agent/claude/docs/release-1.0.0` | claude |
| [#88](https://github.com/JorgeIzarra/cotizador-decoratti/pull/88) | feat(web): botón «Cerrar sesión» en el encabezado | mergeado | `feat/boton-cerrar-sesion` | claude (coordinador) |
| [#89](https://github.com/JorgeIzarra/cotizador-decoratti/pull/89) | feat(db): cotizaciones de ejemplo en Render con permiso explícito y --borrar | cerrado | `feat/demo-quotes-produccion` | claude (coordinador) |
| [#90](https://github.com/JorgeIzarra/cotizador-decoratti/pull/90) | fix(ai): sugerir productos cuando no hay coincidencia exacta en el catálogo | mergeado | `fix/sugerir-productos-sin-coincidencia` | claude (coordinador) |
| [#91](https://github.com/JorgeIzarra/cotizador-decoratti/pull/91) | fix(ux): sin parpadeo de estilos al cambiar de sección | mergeado | `fix/estilos-sin-parpadeo` | claude (coordinador) |
| [#92](https://github.com/JorgeIzarra/cotizador-decoratti/pull/92) | feat(ux): elegir motor, cenefa, dos vías y accesorios en la revisión de líneas | mergeado | `feat/motor-y-accesorios` | claude (coordinador) |
| [#93](https://github.com/JorgeIzarra/cotizador-decoratti/pull/93) | docs: estado tras v1.0.0 y pruebas manuales para retomar | mergeado | `docs/contexto-pruebas-manuales` | claude (coordinador) |
| [#94](https://github.com/JorgeIzarra/cotizador-decoratti/pull/94) | feat(ux): barra lateral en PC, logo centrado y «← Cotizaciones» | mergeado | `feat/navegacion-lateral` | claude (coordinador) |
| [#95](https://github.com/JorgeIzarra/cotizador-decoratti/pull/95) | fix(ux): login centrado | mergeado | `feat/login-centrado-catalogo` | claude (coordinador) |
| [#96](https://github.com/JorgeIzarra/cotizador-decoratti/pull/96) | feat(ux): catálogo por categorías y descuentos aparte | mergeado | `feat/catalogo-categorias` | claude (coordinador) |
| [#97](https://github.com/JorgeIzarra/cotizador-decoratti/pull/97) | feat(ux): pestañas del catálogo, botón de volver y CSS sin caché vieja | abierto | `feat/pestanas-volver` | claude (coordinador) |
