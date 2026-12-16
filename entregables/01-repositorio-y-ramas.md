# 1. Repositorio Git con uso de ramas

Repositorio: <https://github.com/JorgeIzarra/cotizador-decoratti> · `main` protegida: solo recibe PRs con *merge commit*.
Convención de ramas: `agent/<claude|opencode>/<rol>/<issue>-<slug>` ([skill `git-agent-workflow`](../.claude/skills/git-agent-workflow/SKILL.md)).

Exportado el 2026-12-16 de `git branch -r`: 59 ramas remotas, 47 con prefijo `agent/` (muchas otras se borraron al mergear su PR; ver [04-pull-requests.md](04-pull-requests.md)).

| Rama | Último commit |
|---|---|
| `agent/claude/backend/10-motor-precios-base` | 2026-12-05 |
| `agent/claude/backend/11-descuentos` | 2026-12-06 |
| `agent/claude/backend/12-totales` | 2026-12-06 |
| `agent/claude/backend/15-catalogo` | 2026-12-06 |
| `agent/claude/backend/16-auth` | 2026-12-05 |
| `agent/claude/backend/19-cotizaciones` | 2026-12-06 |
| `agent/claude/backend/21-modulo-ia` | 2026-12-05 |
| `agent/claude/backend/24-pdf` | 2026-12-07 |
| `agent/claude/backend/28-mcp` | 2026-12-11 |
| `agent/claude/backend/43-ia-ac25-ac24` | 2026-12-06 |
| `agent/claude/backend/6-postgres-drizzle` | 2026-12-05 |
| `agent/claude/backend/60-tela-por-linea` | 2026-12-09 |
| `agent/claude/backend/9-catalogo-real` | 2026-12-09 |
| `agent/claude/backend/demo-quotes` | 2026-12-13 |
| `agent/claude/backend/vendedora` | 2026-12-13 |
| `agent/claude/devops/23-env-modelo` | 2026-12-11 |
| `agent/claude/devops/35-orca-setup-env` | 2026-12-05 |
| `agent/claude/docs/diagrama-final` | 2026-12-13 |
| `agent/claude/docs/env-example` | 2026-12-13 |
| `agent/claude/docs/metricas-entregables` | 2026-12-13 |
| `agent/claude/docs/readme` | 2026-12-13 |
| `agent/claude/docs/release-1.0.0` | 2026-12-13 |
| `agent/claude/docs/specs-al-dia` | 2026-12-13 |
| `agent/claude/frontend/18-admin-catalogo` | 2026-12-06 |
| `agent/claude/frontend/20-vistas-cotizacion` | 2026-12-07 |
| `agent/claude/frontend/22-ui-extraccion` | 2026-12-06 |
| `agent/claude/frontend/48-pulir-layout` | 2026-12-06 |
| `agent/claude/frontend/ux-1-formularios` | 2026-12-11 |
| `agent/claude/frontend/ux-2-pdf` | 2026-12-11 |
| `agent/claude/frontend/ux-3-detalle` | 2026-12-12 |
| `agent/claude/frontend/ux-4-lineas` | 2026-12-11 |
| `agent/claude/frontend/ux-4b-seguimiento` | 2026-12-12 |
| `agent/claude/frontend/ux-5-marca` | 2026-12-13 |
| `agent/claude/frontend/ux-5b-seguimiento` | 2026-12-13 |
| `agent/claude/frontend/ux-auditoria` | 2026-12-11 |
| `agent/claude/planner/32-copilot-agente` | 2026-12-05 |
| `agent/claude/planner/37-merge-commits` | 2026-12-05 |
| `agent/claude/planner/45-merge-por-coordinador` | 2026-12-06 |
| `agent/claude/planner/63-docs-despliegue-render` | 2026-12-09 |
| `agent/claude/qa/13-propiedades` | 2026-12-07 |
| `agent/claude/qa/23-evals-ia` | 2026-12-11 |
| `agent/claude/ui/53-selector-producto` | 2026-12-11 |
| `agent/opencode/devops/25-docker-render` | 2026-12-07 |
| `agent/opencode/devops/5-scaffolding` | 2026-12-05 |
| `agent/opencode/docs/30-resumen-ai-log` | 2026-12-11 |
| `agent/opencode/frontend/17-layout-base` | 2026-12-06 |
| `agent/opencode/qa/26-e2e-playwright` | 2026-12-09 |
| `dependabot/github_actions/github/codeql-action-4` | 2026-12-06 |
| `docs/contexto-pruebas-manuales` | 2026-12-13 |
| `feat/boton-cerrar-sesion` | 2026-12-13 |
| `feat/catalogo-categorias` | 2026-12-16 |
| `feat/demo-quotes-produccion` | 2026-12-13 |
| `feat/login-centrado-catalogo` | 2026-12-16 |
| `feat/motor-y-accesorios` | 2026-12-13 |
| `feat/navegacion-lateral` | 2026-12-16 |
| `feat/pestanas-volver` | 2026-12-16 |
| `fix/estilos-sin-parpadeo` | 2026-12-13 |
| `fix/sugerir-productos-sin-coincidencia` | 2026-12-13 |
| `main` | 2026-12-16 |
