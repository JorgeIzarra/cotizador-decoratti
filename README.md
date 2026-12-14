<p align="center">
  <img src="public/assets/logo-decoratti.png" alt="Decoratti" width="260">
</p>

<h1 align="center">Cotizador inteligente DECORATTI</h1>

<p align="center">
  <strong>La IA interpreta, el código calcula, la dueña aprueba.</strong><br>
  <a href="https://cotizador-decoratti.onrender.com">App en Render</a> ·
  <a href="#empezar-en-local">Empezar en local</a> ·
  <a href="#cómo-se-construyó">Cómo se construyó</a>
</p>

<p align="center">
  <a href="https://github.com/JorgeIzarra/cotizador-decoratti/actions/workflows/ci.yml"><img src="https://github.com/JorgeIzarra/cotizador-decoratti/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/JorgeIzarra/cotizador-decoratti/actions/workflows/security.yml"><img src="https://github.com/JorgeIzarra/cotizador-decoratti/actions/workflows/security.yml/badge.svg" alt="Seguridad"></a>
</p>

La dueña de DECORATTI (persianas, cortinas, papel de protección solar y toldos) hoy mide en la visita y entrega la cotización **al día siguiente**. Con esta app la arma **durante la misma visita, desde el teléfono, en menos de 10 minutos**: dicta el pedido, la IA lo convierte en líneas, el sistema calcula los precios con el catálogo y ella revisa, guarda y envía el PDF por WhatsApp.

Proyecto final de **Tópicos Especiales II** (UTP · FISC · 1GS-241 · II-2026), Jorge Izarra. Desarrollado con varios agentes de IA orquestados con Orca ([cómo](#cómo-se-construyó)).

> [!NOTE]
> El repositorio es **público**: los precios, descuentos y datos de clientes que se ven aquí son **[DEMO]**. La lista de precios real vive fuera del repo ([ADR-0003](specs/adr/0003-repositorio-publico-datos-privados-fuera.md)).

## Capturas
Teléfono a 390 px, catálogo [DEMO] y cotizaciones de `bun run db:demo-quotes`.

| 1. Dictar el pedido | 2. Revisar las líneas | 3. Detalle con el total | 4. PDF |
|:---:|:---:|:---:|:---:|
| <img src="docs/readme/01-dictado.png" alt="Nueva cotización: el pedido escrito y el botón Interpretar pedido" width="200"> | <img src="docs/readme/02-revision.png" alt="Líneas propuestas por la IA, editables: producto, categoría, ambiente, medidas en cm" width="200"> | <img src="docs/readme/03-detalle.png" alt="Detalle de una cotización aceptada con total, ITBMS, vigencia y botón Descargar PDF" width="200"> | <img src="docs/readme/04-pdf.png" alt="PDF de la cotización con logo, cliente, líneas, totales y términos" width="300"> |

## Cómo funciona
1. **Dictar.** La dueña escribe o dicta (con el dictado del teclado del teléfono) el pedido tal como lo diría: «sala: 2 roller blackout de 180 × 210 motorizados con cenefa».
2. **La IA extrae.** Un LLM vía OpenRouter devuelve líneas en JSON validadas con Zod: ambiente, producto, medidas en cm, tela, motor, cenefa… Marca lo que falta (`missing`) o lo dudoso (`uncertain`), y **si devuelve precios o descuentos se descartan**.
3. **Catálogo.** Cada línea se resuelve contra el catálogo; si varios productos coinciden, la dueña elige el modelo.
4. **Revisar y aprobar.** Ella corrige lo marcado y aprueba las líneas.
5. **El motor calcula.** Al guardar el borrador, el motor de precios (funciones puras, todo en enteros) calcula cada línea y los totales, y la cotización guarda una copia de precios y desglose (`price_snapshot`). Mientras es borrador se puede editar (cliente, vigencia, visitas, descuento adicional) y se recalcula con el catálogo vigente; desde que se envía, sus montos ya no cambian aunque cambie el catálogo.
6. **PDF.** Descarga el PDF con los montos congelados y lo envía al cliente; luego marca la cotización como enviada, aceptada o rechazada.

### Arquitectura
```mermaid
flowchart LR
  D["Dueña<br/>teléfono / PC"] -->|HTTPS| WEB
  D -->|HTTPS| API
  MC["Cliente MCP<br/>(otro agente)"] -->|"POST /mcp<br/>con sesión"| MCP
  D -.->|PDF por WhatsApp| C[Cliente final]

  subgraph APP["App Bun + Hono · Docker en Render"]
    WEB["Vistas JSX + htmx"] --> EXT["Módulo IA<br/>texto → líneas (Zod)"]
    WEB --> Q["Cotizaciones<br/>estados, vigencia, snapshot"]
    API["API REST /api/*"] --> Q
    API --> EXT
    MCP["Servidor MCP<br/>5 herramientas"] --> Q
    MCP --> CAT
    EXT --> CAT["Catálogo<br/>resolver de productos"]
    Q --> PRICE["Motor de precios<br/>puro, sin E/S"]
    Q --> PDF["PDF<br/>PDFKit"]
  end

  EXT -->|prompt / JSON| LLM["LLM vía OpenRouter"]
  Q -->|Drizzle| DB[("PostgreSQL 16")]
  CAT -->|Drizzle| DB
```
- **Servidor MCP** (`POST /mcp`, HTTP streamable sin estado, detrás de la misma sesión): `buscar_producto`, `calcular_cotizacion`, `crear_borrador`, `listar_cotizaciones` y `obtener_pdf`. Llaman al mismo dominio que la web y rechazan precios y descuentos en la entrada (AC-30).
- La extracción de la web usa el mismo resolver de catálogo que `buscar_producto`, directamente, sin pasar por MCP.
- Detalle en [specs/architecture.md](specs/architecture.md) y [specs/api.md](specs/api.md).
- Diagrama final en draw.io y comparación con la arquitectura original: [docs/arquitectura-comparacion.md](docs/arquitectura-comparacion.md).

## Funcionalidades
- **Pedido en lenguaje natural → líneas estructuradas**, con campos faltantes o dudosos marcados y selector cuando el producto es ambiguo.
- **Motor de precios** con los modelos reales de la lista: tabla ancho × alto (`grid`), precio por m² (`per_m2`) y precio fijo (`fixed`); accesorios (motor, cenefa, dos vías), instalación, recargo por zona, visitas adicionales e ITBMS.
- **Cotizaciones** con número correlativo sin huecos, vigencia, estados (borrador → enviada → aceptada/rechazada; vencida por fecha) y re-cotización de una vencida con precios vigentes.
- **Historial** filtrable por estado y **detalle** con el total, el desglose y el descuento máximo permitido por línea.
- **PDF** con logo, cliente, líneas, totales y términos y condiciones.
- **Catálogo para el admin**: ver las tablas de precios, editar una celda o un precio y ajuste masivo ±X % con vista previa. Dos roles: `admin` y `staff`.
- **Servidor MCP** con las 5 herramientas del núcleo.

### Reglas de negocio que el código hace cumplir
Completas en [specs/business-rules.md](specs/business-rules.md).
- **La IA nunca pone precios ni descuentos**: todo monto sale del motor a partir del catálogo (BR-15).
- **Enteros siempre**: dinero en centavos, porcentajes en puntos básicos, áreas en cm², medidas en cm. Redondeo al centavo half-up (BR-10).
- **Descuento con tope**: cada grupo tiene un descuento estándar y un máximo; con el descuento adicional por línea, el descuento total sobre la lista nunca supera el máximo del grupo (`DISCOUNT_ABOVE_MAX`, BR-06).
- **Precios congelados**: cambiar el catálogo no altera cotizaciones ya creadas; solo editar un borrador lo recalcula (BR-11).
- **Solo el borrador es editable**; aceptada, rechazada y vencida son estados finales (BR-12).

## Stack
Bun · TypeScript `strict` · Hono (vistas JSX) · htmx · PostgreSQL 16 · Drizzle ORM · Zod · SDK MCP de TypeScript · PDFKit · OpenRouter · Biome · `bun test` + fast-check · Playwright · GitHub Actions · Docker en Render.
Por qué TypeScript y no Rust: [ADR-0001](specs/adr/0001-typescript-en-lugar-de-rust.md).

## Empezar en local
**Requisitos:** [Bun](https://bun.sh), Docker (para PostgreSQL) y, para la IA real, una key de [OpenRouter](https://openrouter.ai).

```bash
bun install
cp .env.example .env          # completa los valores (nunca subas .env)
docker compose up -d db       # PostgreSQL 16 (DB_PORT=5433 si 5432 está ocupado; ajusta DATABASE_URL)
bun run db:migrate            # aplica las migraciones de drizzle/
bun run db:seed               # ajustes, admin inicial y catálogo [DEMO] (si PRIVATE_DATA_DIR está vacío)
bun run db:demo-quotes        # opcional: 8 cotizaciones de ejemplo (no duplica; `-- --borrar` las quita)
bun run dev                   # http://localhost:3000
```
`db:demo-quotes` solo corre contra una BD local. Para cargar los ejemplos en una BD remota (Render) define `DEMO_QUOTES_REMOTE=si` y el `DATABASE_URL` externo en la terminal; consumen números correlativos reales, así que bórralos con `-- --borrar` antes del uso real.

Otros comandos de BD: `bun run db:generate` genera una migración tras cambiar `src/db/schema.ts`, y `bun run catalog:import [carpeta]` importa un catálogo JSON (por defecto `$PRIVATE_DATA_DIR/catalog/`) y desactiva los productos que ya no vienen.

Variables que lee la app (`.env`):
| Variable | Para qué |
|---|---|
| `DATABASE_URL` | PostgreSQL local (credenciales en `docker-compose.yml`) |
| `SESSION_SECRET` | firma de la cookie de sesión: 32+ caracteres; obligatoria en producción |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | admin que crea `db:seed` (contraseña de 12+ caracteres); sin ellas no hay con quién entrar |
| `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` | la extracción con IA; recomendado `deepseek/deepseek-v4.1-flash` ([evals](docs/evals/2026-12-11.md)) |
| `PRIVATE_DATA_DIR` | opcional: carpeta **fuera del repo** con el catálogo real; si está definida, `db:seed` no carga el catálogo DEMO. Las pruebas que la usan se saltan si no existe |
| `LLM_MODE=fake` | solo para pruebas E2E: IA simulada sin OpenRouter; la app no arranca con ella en producción |

### Pruebas
| Comando | Qué corre |
|---|---|
| `bun run check` | Biome (lint y formato) + `tsc --noEmit` + `bun test` (unitarias, propiedades con fast-check e integración con PostgreSQL; las de BD se saltan si no responde) |
| `bun run test:e2e` | Playwright: texto → revisar → aprobar → PDF en teléfono (390 × 844) y PC, con `LLM_MODE=fake` y una BD aislada `decoratti_e2e`. Antes: `bunx playwright install chromium` |
| `bun run scripts/evals/run.ts` | Evals de la IA: 20 pedidos realistas contra OpenRouter (cuesta centavos; necesita la key). Resultado: [docs/evals/2026-12-11.md](docs/evals/2026-12-11.md) |

El CI ([`.github/workflows/`](.github/workflows/)) corre lint, tipos, migraciones y pruebas con cobertura en cada PR y en cada push a `main`, las E2E en un job aparte y un job de seguridad que bloquea archivos o datos privados. Las evals se lanzan a mano (`ai-evals.yml`).

## Despliegue en Render
`render.yaml` (Blueprint) crea un web service Docker y un PostgreSQL 16 gratis. `main` se despliega solo si el CI está en verde; el healthcheck es `GET /health` y las migraciones se aplican al arrancar.

| Variable | Cómo se configura |
|---|---|
| `DATABASE_URL` | automática desde el Blueprint (`fromDatabase`) |
| `SESSION_SECRET` | generada por Render (`generateValue`), 256 bits |
| `OPENROUTER_API_KEY` | secreto; se pega en el dashboard (`sync: false`), nunca en el repo |
| `OPENROUTER_MODEL` | se pega en el dashboard (`sync: false`); `deepseek/deepseek-v4.1-flash` según las evals de #23 |
| `NODE_ENV` · `PORT` | `production` · `3000` (Blueprint) |
| `APP_ORIGIN` | opcional; vacía usa `RENDER_EXTERNAL_URL` |
| `PRIVATE_DATA_DIR` | **no se define en Render**: los datos reales no salen de la PC de Jorge (ADR-0003) |

Primera carga del catálogo real, comandos para PowerShell y prueba de la imagen en local: [docs/despliegue.md](docs/despliegue.md).

## Cómo se construyó
Jorge dirigió; el código lo escribieron agentes de IA, cada uno en su rama y su worktree, orquestados con **Orca**, un IDE multiagente.

- **Agentes y roles** ([AGENTS.md](AGENTS.md)): **Claude Code** como coordinador y en lo complejo (motor de precios, IA, MCP, integración), con workers en Orca; **OpenCode** (DeepSeek) en frontend, DevOps y documentación; **GitHub Copilot CLI** como segundo revisor; **Codex** como revisión automática en GitHub.
- **Revisión cruzada**: cada PR lleva dos revisiones con veredicto de agentes distintos del autor (Claude ↔ OpenCode, más Copilot o un subagente revisor), CI obligatorio y merge solo con la aprobación de Jorge. Ramas `agent/<agente>/<rol>/<issue>-<slug>` y commits con trailers `Agent:`/`Model:` ([git-agent-workflow](.claude/skills/git-agent-workflow/SKILL.md)).
- **Spec-driven**: primero el spec ([specs/](specs/)), luego la prueba en rojo, luego el código. Los criterios de aceptación tienen IDs (`AC-xx`) que aparecen en el nombre de cada prueba.
- **Skills del proyecto** ([.claude/skills/](.claude/skills/)): `decoratti-pricing`, `git-agent-workflow`, `ai-dev-log`, `spec-first`, `llm-extraction` y `mcp-tool`; además Superpowers (planes, TDD, revisión), Impeccable (UX) y Ponytail (código mínimo).
- **AI Development Log**: cada tarea queda registrada en [specs/ai-log.md](specs/ai-log.md) (qué se pidió, qué produjo, problemas de la IA, revisiones).

Algunas cifras al 2026-12-11 (corte `783352e`; detalle y cómo reproducirlas en [docs/ai-log-resumen.md](docs/ai-log-resumen.md)):
| | |
|---|---|
| PRs mergeados | 31 (23 de Claude, 4 de OpenCode, 4 de Dependabot) |
| PRs con revisión de un agente | 30 de 31; 13 pidieron correcciones antes del merge |
| Commits de prueba (`test(...)`) | 46, 29 de ellos marcados «rojo» antes del código |
| Cobertura del motor de precios | 100 % (se exige ≥ 95 %) |

Decisiones de arquitectura (ADR):
[0001 TypeScript en lugar de Rust](specs/adr/0001-typescript-en-lugar-de-rust.md) ·
[0002 Modelo de precios por tabla](specs/adr/0002-modelo-de-precios-por-tabla.md) ·
[0003 Repo público, datos privados fuera](specs/adr/0003-repositorio-publico-datos-privados-fuera.md) ·
[0004 PDF con PDFKit](specs/adr/0004-pdf-con-pdfkit.md)

## Estructura del repo
```
src/
  domain/      motor de precios (puro) y reglas de cotización
  ai/          extracción con IA: prompt, esquema Zod, cliente OpenRouter
  api/         auth, /api/extract, /api/quotes, /health
  db/          esquema Drizzle, migraciones, seed, importación del catálogo
  mcp/         servidor MCP y sus 5 herramientas
  pdf/         generación del PDF (PDFKit)
  web/         vistas JSX + htmx
drizzle/       migraciones SQL
data/          catálogo [DEMO]
e2e/           pruebas Playwright
tests/evals/   casos de las evals de IA
scripts/       evals y utilidades
specs/         spec del proyecto, ADRs y AI log
docs/          resúmenes, evals, auditoría UX, capturas y material original del curso
```

## Documentación
| Documento | Contenido |
|---|---|
| [CONTEXTO_PROYECTO.md](CONTEXTO_PROYECTO.md) | Decisiones, pendientes y plan (fuente de verdad) |
| [specs/outcome.md](specs/outcome.md) | Problema, resultado e indicadores |
| [specs/architecture.md](specs/architecture.md) | Arquitectura original vs. final |
| [specs/business-rules.md](specs/business-rules.md) | Reglas del motor de precios |
| [specs/api.md](specs/api.md) | Rutas y herramientas MCP |
| [specs/data-model.md](specs/data-model.md) | Modelo de datos |
| [specs/acceptance-criteria.md](specs/acceptance-criteria.md) | Criterios de aceptación con IDs |
| [specs/ai-log.md](specs/ai-log.md) · [docs/ai-log-resumen.md](docs/ai-log-resumen.md) | AI Development Log y sus métricas |
| [docs/evals/2026-12-11.md](docs/evals/2026-12-11.md) | Comparación de modelos para la extracción |
| [docs/ux/auditoria-front.md](docs/ux/auditoria-front.md) | Auditoría de UX previa a la demo |
| [docs/despliegue.md](docs/despliegue.md) | Despliegue en Render y carga de datos |
| [CHANGELOG.md](CHANGELOG.md) | Historial de cambios |
| [AGENTS.md](AGENTS.md) | Reglas y roles de los agentes |
| [docs/original/](docs/original/) | Guía del curso, propuesta y arquitectura original |
