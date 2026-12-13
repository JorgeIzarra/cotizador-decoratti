# AGENTS.md — Reglas para todos los agentes (Claude Code, OpenCode, Copilot)

> Lee esto completo antes de cualquier tarea. Después lee `CONTEXTO_PROYECTO.md` y el spec relacionado con tu issue.

## El proyecto en una línea
Cotizador web para DECORATTI (persianas, cortinas, papel solar, toldos): **la IA interpreta, el código calcula, la dueña aprueba.**
Proyecto final de Tópicos Especiales II (UTP). Entrega: **16 dic 2026, 5:30 PM**.

## Fuentes de verdad (en este orden)
1. `CONTEXTO_PROYECTO.md` — decisiones, pendientes, plan
2. `specs/` — outcome, arquitectura, reglas de negocio, API, criterios de aceptación, modelo de datos
3. El issue de GitHub asignado
Si algo no está definido, **no lo inventes**: déjalo como `[[PENDIENTE: ...]]` y avísalo en el PR.

## Stack (D-25)
Bun · TypeScript (`strict`) · Hono (+ vistas JSX) · htmx · PostgreSQL · Drizzle ORM · Zod · SDK MCP TypeScript · grammY · Biome · `bun test` · fast-check · Playwright.
No agregues dependencias nuevas sin justificarlo en el PR.

## Reglas de oro (no negociables)
1. **La IA nunca define precios ni descuentos.** Todo monto sale del motor de precios a partir del catálogo (tablas por medida, m², fijos; ver `specs/business-rules.md` v2).
2. **Dinero en centavos enteros, porcentajes en puntos básicos, áreas en cm², nunca float.** Redondeo **al centavo** half-up (BR-10).
3. **Medidas en centímetros** en entrada y en base de datos; la conversión a pulgadas/metros es solo para buscar en las tablas.
3b. **El repo es PÚBLICO.** Nunca escribas en el repo (código, specs, pruebas, commits, PRs, issues) precios de lista reales, descuentos estándar/máximos reales, costos de instalación, márgenes, datos de contacto/RUC del negocio ni datos de clientes. Usa valores **[DEMO]**. Única excepción: el logo y el encabezado público de la empresa (`public/assets/logo-decoratti.png`, `src/pdf/company.json`; addendum 2026-12-12 de ADR-0003). Los datos reales solo se leen desde `process.env.PRIVATE_DATA_DIR` (fuera del repo) y las pruebas que los usan se saltan si no existe. Ver ADR-0003. El CI bloquea filtraciones.
3c. **El descuento nunca supera el máximo del grupo** (BR-06): el máximo limita el descuento adicional; el neto estándar se redondea half-up según BR-06.1 (diferencia de redondeo aceptada por Jorge el 2026-12-06, ver BR-10). Es una regla de negocio, no una sugerencia.
4. **Las cotizaciones congelan precios**: cambiar el catálogo nunca altera una cotización existente.
5. **TDD**: primero la prueba que falla, luego el código. El motor de precios necesita ≥ 95 % de cobertura.
6. Toda prueba ligada a un criterio de aceptación lleva su ID en el nombre: `test("AC-07: ...")`.
7. **Nunca** escribas secretos en el código, en logs ni en commits. Las keys van en `.env` (ignorado por Git).
7b. **Revisores sin entorno local.** Los revisores de PR de modelos de terceros (OpenCode) y los revisores en relevo **no** leen ni editan `.env` ni archivos de secretos, y **no** corren setup, Docker ni pruebas: revisan con `gh pr diff/view/checks` y la lectura de la rama (`git show`); la evidencia de pruebas la da el CI. Motivo: el 2026-12-12 un revisor de OpenCode imprimió el `.env` y se rotó la clave.
8. Mínimo código posible (Ponytail), **pero nunca** a costa de pruebas, validación, reglas de negocio o seguridad.
9. Idioma: código e identificadores en **inglés**; textos de la interfaz, specs, commits y PRs en **español**.

## Flujo de trabajo por issue
1. Lee el issue y el spec. Si el spec no cubre el caso → actualízalo primero (skill `spec-first`).
2. Crea la rama según la skill `git-agent-workflow`: `agent/<claude|opencode|copilot>/<rol>/<issue>-<slug>`.
3. Planea (Superpowers `writing-plans`) → TDD → implementa.
4. Corre localmente: `bun run check` (lint + tipos + pruebas).
5. Commits con trailers de agente (ver skill `git-agent-workflow`).
6. Abre PR con la plantilla y `Closes #N`. Necesita **dos revisiones con veredicto** según la tabla de la skill `git-agent-workflow`.
7. Registra la tarea en `specs/ai-log.md` (skill `ai-dev-log`).
8. **No hagas merge** (salvo el coordinador cuando Jorge lo pide). Jorge decide cada merge; regla completa en la skill `git-agent-workflow`.

## Roles
| Rol | Herramienta | Tareas típicas |
|---|---|---|
| Arquitecto / Planner | Claude Code | specs, modelo de datos, ADRs, desglose en issues |
| Backend dev | Claude Code | motor de precios, API, BD, módulo IA, servidor MCP, bot Telegram |
| Reviewer | Claude Code ↔ OpenCode | revisión cruzada de PRs |
| Reviewer 2 | Copilot (relevo: subagente revisor de Claude) | segunda revisión según la tabla de `git-agent-workflow` (bugs, pruebas, fugas de datos privados) |
| QA | Claude Code (diseño) + OpenCode (casos) + Copilot (apoyo) | pruebas unitarias, propiedades, E2E |
| Frontend / UX | OpenCode | vistas, responsive, Impeccable |
| DevOps | OpenCode | CI, Dockerfile, despliegue |
| Doc writer | OpenCode | README, CHANGELOG, AI log |
| Tareas pequeñas | Copilot | fixes acotados, casos de prueba, chores que Claude le delegue |

Copilot (GitHub Copilot CLI) no lee `.claude/skills/` por sí solo: cuando trabaje, lee este archivo y la skill que aplique (`.claude/skills/<skill>/SKILL.md`) como texto.

## Precedencia entre skills
`CONTEXTO_PROYECTO.md`/`specs/` > reglas de calidad (TDD, Git, AI log) > Superpowers > Impeccable > Ponytail.
**Orca maneja ramas y worktrees**: si ya estás en un worktree creado por Orca, no crees otro (`using-git-worktrees` no aplica).

## Comandos
| Comando | Qué hace |
|---|---|
| `bun install` | Dependencias |
| `bun run dev` | Servidor local |
| `bun run check` | Biome + `tsc --noEmit` + pruebas |
| `bun test` | Pruebas |
| `docker compose up -d db` | PostgreSQL 16 local (`DB_PORT=5433` si ya hay un PostgreSQL nativo en 5432) |
| `bun run db:generate` | Genera una migración desde `src/db/schema.ts` |
| `bun run db:migrate` | Aplica las migraciones de `drizzle/` |
| `bun run db:seed` | Seed mínimo [DEMO] (ajustes generales y catálogo DEMO si no hay productos) |
| `bun run catalog:import [carpeta]` | Importa el catálogo JSON (por defecto `$PRIVATE_DATA_DIR/catalog/`); desactiva lo que ya no viene |
*(Comandos de BD confirmados en el issue #6.)*

## Skills del proyecto (`.claude/skills/`)
`decoratti-pricing` · `git-agent-workflow` · `ai-dev-log` · `spec-first` · `llm-extraction` · `mcp-tool`
