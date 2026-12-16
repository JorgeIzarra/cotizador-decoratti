# Entregables · Proyecto Final Tópicos Especiales II (1GS-241)

**Cotizador DECORATTI**: la IA interpreta el pedido dictado, el código calcula el precio y la dueña aprueba.
App desplegada: <https://cotizador-decoratti.onrender.com> · Repositorio: <https://github.com/JorgeIzarra/cotizador-decoratti>

Esta carpeta reúne, en el orden de la sección **«Entregar»** de la guía del proyecto ([PDF](../docs/original/DSaIA-ProyectoFinal-1GS241.pdf)), los archivos que pide. Los documentos son **copias al 2026-12-16**; el original de cada uno vive en el repo (`specs/`, `docs/`, raíz) y es el que se mantiene.

| # | Entregable (guía) | Dónde está |
|---|---|---|
| 1 | Repositorio Git (con uso de branch) | [01-repositorio-y-ramas.md](01-repositorio-y-ramas.md): 59 ramas, convención `agent/<agente>/<rol>/<issue>-<slug>` |
| 2 | Issues | [02-issues.md](02-issues.md): 36 issues con etiquetas de agente, área y fase |
| 3 | Commits identificables (humano, Agente) | [03-commits.md](03-commits.md): 198 commits identificados por agente (178 Claude Code, 16 OpenCode, 4 Dependabot) y 59 merges de PR decididos por Jorge (+41 de sincronización) |
| 4 | PRs / Equivalente (humano y/o Agente) | [04-pull-requests.md](04-pull-requests.md): 61 PRs; los de agentes con revisión de otro agente y CI |
| 5 | Pruebas automatizadas | [05-pruebas-automatizadas/](05-pruebas-automatizadas/README.md): 441 pruebas (unitarias, propiedades, integración), E2E con Playwright y CI en GitHub Actions |
| 6 | Historial de cambios | [06-historial-de-cambios/CHANGELOG.md](06-historial-de-cambios/CHANGELOG.md) |
| 7 | Pruebas unitarias | [07-pruebas-unitarias/](07-pruebas-unitarias/README.md): TDD; motor de precios con 99.53 % de cobertura de líneas |
| 8 | Modelo de datos | [08-modelo-de-datos/data-model.md](08-modelo-de-datos/data-model.md) y el esquema real [schema.ts](08-modelo-de-datos/schema.ts) |
| 9 | Diagrama arquitectura (final) | [09-arquitectura/](09-arquitectura/arquitectura-comparacion.md): [final](09-arquitectura/arquitectura-final.png) y [original](09-arquitectura/arquitectura-original.png) (PNG y draw.io), con la comparación |
| 10 | README | [10-README.md](10-README.md) |
| 11 | AI Development Log | [11-ai-development-log/ai-log.md](11-ai-development-log/ai-log.md) (una entrada por tarea) y su [resumen con métricas](11-ai-development-log/ai-log-resumen.md) |
| 12 | Specs (outcome, architecture, business-rules, api, acceptance criteria, ai-log, + otros) | [12-specs/](12-specs/): [outcome](12-specs/outcome.md) · [architecture](12-specs/architecture.md) · [business-rules](12-specs/business-rules.md) · [api](12-specs/api.md) · [acceptance-criteria](12-specs/acceptance-criteria.md) · [ai-log](12-specs/ai-log.md) · extras: [data-model](12-specs/data-model.md) y 4 [ADRs](12-specs/adr/) |

## Aspectos técnicos pedidos

- **Multiagentes con roles, MCP y Skills/Markdowns:** [13-multiagentes-mcp-skills.md](13-multiagentes-mcp-skills.md).
- **Propuesta original** enviada al profesor (tema, planteamiento y arquitectura de alto nivel): [00-propuesta-original/](00-propuesta-original/propuesta.md).

## Presentación y demo

La presentación (5 láminas) y la demo se entregan en MS Teams y en la exposición del 16 de diciembre. La demo usa la app desplegada en Render.
