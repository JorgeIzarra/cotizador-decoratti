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
bun run dev                   # http://localhost:3000
bun run check                 # lint + tipos + pruebas
```
La prueba de integración de la BD crea y borra su propia base `decoratti_itest` (nunca toca la de `DATABASE_URL`) y se salta si PostgreSQL no responde.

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
| [specs/adr/](specs/adr/) | Decisiones de arquitectura (stack, modelo de precios, datos privados fuera del repo) |
| [AGENTS.md](AGENTS.md) | Reglas y roles de los agentes |
| [docs/original/](docs/original/) | Guía del curso, propuesta y arquitectura original |

## Cómo se desarrolló
Jorge actúa como director; los agentes trabajan por issue en ramas `agent/<agente>/<rol>/...`, con commits identificables, revisión cruzada entre agentes en cada PR y CI obligatorio. Detalle en `AGENTS.md` y `.claude/skills/git-agent-workflow`.
