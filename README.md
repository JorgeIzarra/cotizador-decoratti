# Cotizador inteligente DECORATTI

> **La IA interpreta, el código calcula, la dueña aprueba.**

Aplicación web para que DECORATTI (persianas, cortinas, papel de protección solar y toldos) entregue la cotización **durante la misma visita**, desde el teléfono, en lugar de un día después.

> **Nota:** los precios, descuentos y datos del negocio en este repo son **[DEMO]**. Los valores reales de DECORATTI no se publican (ADR-0003).

Proyecto final de **Tópicos Especiales II** (UTP · FISC · 1GS-241 · II-2026) — Jorge Izarra. Desarrollado con multiagentes (Claude Code + OpenCode + GitHub Copilot CLI orquestados con Orca).

## Qué hace
- Texto libre (o dictado del teclado) → **líneas de cotización estructuradas** con IA, marcando datos faltantes.
- **Precios calculados por el sistema** desde la lista de precios real: tablas ancho × alto, precio por m², accesorios, instalación y política de descuentos con tope (la IA nunca pone precios ni descuentos).
- Cotizaciones con **precios congelados**, vigencia de 15 días y estados.
- **PDF** listo para enviar por WhatsApp.
- Servidor **MCP** del núcleo y bot de **Telegram** [[si se completa la fase 7]].

## Stack
Bun · TypeScript · Hono · htmx · PostgreSQL · Drizzle · Zod · MCP SDK · grammY · Playwright · GitHub Actions · Render

## Empezar
```bash
cp .env.example .env          # completa los valores (nunca subas .env)
bun install
docker compose up -d db       # PostgreSQL 16 (DB_PORT=5433 si 5432 está ocupado; ajusta DATABASE_URL)
bun run db:migrate            # aplica las migraciones de drizzle/
bun run db:seed               # ajustes y catálogo [DEMO] (data/catalog-demo/)
bun run db:demo-quotes        # opcional: 8 cotizaciones de ejemplo (solo BD local; no duplica)
bun run dev                   # http://localhost:3000
bun run check                 # lint + tipos + pruebas
```
La prueba de integración de la BD crea y borra su propia base `decoratti_itest` (nunca toca la de `DATABASE_URL`) y se salta si PostgreSQL no responde.

## Despliegue en Render
El repo trae `Dockerfile`, `.dockerignore` y `render.yaml` (Blueprint). El plan gratuito (D-25) crea:
- `cotizador-decoratti`: web service Docker. `autoDeployTrigger: checksPass` despliega `main` solo si el CI de GitHub está en verde; el healthcheck es `GET /health`.
- `cotizador-decoratti-db`: PostgreSQL 16 gratis (1 GB). La instancia gratuita **vence a los 30 días**: créala cerca del día de la demo.

Las migraciones se aplican al arrancar (`docker-entrypoint.sh` ejecuta `bun src/db/migrate.ts`): el plan gratuito no tiene pre-deploy command. La app corre con `bun src/index.ts` y `node_modules` de producción, sin bundle (ADR-0004: PDFKit lee datos de sus dependencias en ejecución).

### Variables de entorno en Render
| Variable | Cómo se configura |
|---|---|
| `DATABASE_URL` | automática desde el Blueprint (`fromDatabase`) |
| `SESSION_SECRET` | generada por Render (`generateValue`), 256 bits |
| `OPENROUTER_API_KEY` | secreto; se pega en el dashboard (`sync: false`), nunca en el repo |
| `OPENROUTER_MODEL` | se pega en el dashboard (`sync: false`); `deepseek/deepseek-v4.1-flash` según las evals de #23 (`docs/evals/2026-12-11.md`) |
| `NODE_ENV` | `production` (Blueprint) |
| `PORT` | `3000` (Blueprint) |
| `APP_ORIGIN` | opcional; vacía usa `RENDER_EXTERNAL_URL` |
| `PRIVATE_DATA_DIR` | **no se define en Render**: los datos reales no salen de la PC de Jorge (ADR-0003) |
| `TELEGRAM_BOT_TOKEN` | solo cuando se despliegue el bot (fase 7) |

### Primera carga de datos (una vez, desde la PC de Jorge)
El catálogo real y el encabezado del negocio no se suben al repo ni a la imagen. Se usa la **External Database URL** de la base en Render (no la URL de la app) **con `?sslmode=require` al final**: sin eso Render cierra la conexión (`ERR_POSTGRES_CONNECTION_CLOSED`). Antes, `bun install` para tener las dependencias al día.
```bash
# Ajustes, encabezado real desde $PRIVATE_DATA_DIR/company.json y admin inicial
DATABASE_URL="<External Database URL>?sslmode=require" PRIVATE_DATA_DIR="<ruta privada>" \
  ADMIN_EMAIL="<correo>" ADMIN_PASSWORD="<contraseña de 12+ caracteres>" bun run db:seed
# Catálogo real digitalizado en $PRIVATE_DATA_DIR/catalog/ (#9): sobrescribe grupos y servicios con las mismas keys
# del DEMO y desactiva los productos DEMO cargados antes
DATABASE_URL="<External Database URL>?sslmode=require" PRIVATE_DATA_DIR="<ruta privada>" bun run catalog:import
```
En Windows PowerShell 5.1 (sin `-MaskInput`, que mostraría la contraseña en pantalla):
```powershell
$env:DATABASE_URL = "<External Database URL>?sslmode=require"
$env:PRIVATE_DATA_DIR = "<ruta privada>"
$env:ADMIN_EMAIL = "<correo>"
$p = Read-Host "Contraseña del admin (12+ caracteres)" -AsSecureString
$env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new("", $p).Password
bun run db:seed
Remove-Item Env:DATABASE_URL, Env:ADMIN_PASSWORD, Env:ADMIN_EMAIL, Env:PRIVATE_DATA_DIR; Remove-Variable p
```
Con `PRIVATE_DATA_DIR` definido, `db:seed` no carga el catálogo DEMO; si el correo del admin ya existe, no cambia su contraseña.

### Probar la imagen en local
```bash
docker build -t cotizador-decoratti .
docker run --rm -p 3001:3000 \
  -e DATABASE_URL=postgres://decoratti:decoratti@host.docker.internal:5433/decoratti \
  -e SESSION_SECRET=local-solo-para-probar-local-000000 \
  cotizador-decoratti
curl http://localhost:3001/health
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
| [specs/ai-log.md](specs/ai-log.md) | AI Development Log |
| [docs/ai-log-resumen.md](docs/ai-log-resumen.md) | Métricas del desarrollo con IA y lecciones |
| [specs/adr/](specs/adr/) | Decisiones de arquitectura (stack, modelo de precios, datos privados fuera del repo) |
| [AGENTS.md](AGENTS.md) | Reglas y roles de los agentes |
| [docs/original/](docs/original/) | Guía del curso, propuesta y arquitectura original |

## Cómo se desarrolló
Jorge actúa como director; los agentes trabajan por issue en ramas `agent/<agente>/<rol>/...`, con commits identificables, revisión cruzada entre agentes en cada PR y CI obligatorio. Detalle en `AGENTS.md` y `.claude/skills/git-agent-workflow`.
