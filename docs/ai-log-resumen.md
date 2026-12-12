# Resumen del AI Development Log

> Métricas del desarrollo asistido por IA del cotizador DECORATTI, con datos verificables del repositorio a `origin/main` en **783352e** (2026-12-11, tras el merge de #67).
> Fuentes: `specs/ai-log.md`, `git log origin/main` y `gh pr list --state merged --limit 200`. Las cifras se pueden reproducir con los comandos de la última sección; no incluyen datos privados del negocio (ver ADR-0003).

## Resumen

| Métrica | Valor |
|---|---|
| Issues | 36: 28 cerrados y 8 abiertos |
| Tareas registradas en el AI log | 31 entradas |
| PRs mergeados | 31: 23 de Claude, 4 de OpenCode y 4 de Dependabot; 0 de Copilot |
| Commits en `main` | 190: 135 sin merge y 55 merges (31 de PR y 24 de integración de `main` en ramas de agentes, incluida la resolución de conflictos) |
| Commits de agentes (sin merge) | 131: 117 de Claude Code y 14 de OpenCode; más 4 de Dependabot |
| Comentarios de revisión | 52: 21 de Claude, 12 de OpenCode, 10 de Copilot, 7 de subagente Claude y 2 del coordinador |
| PRs con revisión de un agente | 30 de 31 (solo el #64 quedó con la revisión automática de Codex) |
| Revisiones cruzadas Claude ↔ OpenCode | 16 PRs: 12 de Claude revisados por OpenCode y 4 de OpenCode revisados por Claude (uno vía subagente) |
| PRs con segunda revisión | 18: 10 de Copilot, 5 de subagente/coordinador Claude y 3 de Claude en relevo de Copilot |
| PRs con correcciones pedidas | 13: 11 con «requiere cambios» y 2 con «con correcciones» |
| Revisiones automáticas de Codex | 27 PRs |
| TDD | 46 commits que empiezan con `test(...)`; 29 de esos 46 mencionan «rojo» en el asunto (filtro `^test(` + «rojo») |

## Por agente

| Agente | Tareas asignadas | Issues cerrados | PRs mergeados | Entradas del AI log | Commits sin merge | PRs revisados |
|---|---|---|---|---|---|---|
| Claude Code | 23 (`agent:claude`: 19 cerrados y 4 abiertos) | 23 (19 propios y 4 relevos de OpenCode) | 23 | 26 (+1 compartida) | 117 | 15 |
| OpenCode | 9 (`agent:opencode`: 8 cerrados y 1 abierto: #30) | 8 (4 con PR propio y 4 terminados por Claude) | 4 | 4 (+1 compartida) | 14 | 12 |
| Copilot | 0 | 0 | 0 | 0 | 0 | 10 (6 de agentes y 4 de Dependabot) |
| Jorge (humano) | 4 solo `human` (#8 cerrado; 3 abiertos) | 1 (#8) | 0 | 0 | 0 | — |

- OpenCode llegó a tener 9 issues asignados y entregó 4 PRs propios; los otros 4 cerrados (#13, #18, #20 y #22) los terminó Claude cuando OpenCode se quedó sin tokens.
- Los 14 commits de OpenCode incluyen 5 del scaffolding (#5) cuyos trailers están separados por líneas en blanco; `git log --trailers` no los reconoce, así que se contaron leyendo el cuerpo del commit.
- Copilot no abrió PRs ni tiene entradas propias: su aporte fue como revisor 2, con 2 revisiones bloqueantes (#39 y #40).

## Revisiones

| Revisor | Comentarios | PRs | Hallazgos que pidieron cambios |
|---|---|---|---|
| OpenCode (1.ª revisión) | 12 | 12 | #42 y #46 |
| Claude Code (1.ª revisión, incluye relevos) | 21 | 15 | #50, #51, #52, #55, #57 y #62, más «con correcciones» en #41 y #44 |
| Copilot (2.ª revisión) | 10 | 10 | #39 y #40 |
| Subagente Claude (relevo) | 7 | 3 | #46 y #59 |
| Coordinador Claude (2.ª revisión) | 2 | 2 | #66 aprobado con guardas; #65 aprobado |

Ranking de PRs con más rondas de revisión: #46 y #47 (tres comentarios cada uno), seguidos de #41, #42, #44, #50, #51, #52, #55, #57, #59 y #62 (dos rondas).

## TDD: prueba en rojo antes del código

- **46 commits** de `main` empiezan con `test(...)`; **29 de esos 46** dicen «rojo» en el asunto (filtro `^test(` + «rojo»).
- Pares rojo → verde verificables:

| Issue | Prueba (rojo) | Implementación (verde) | Qué aseguró |
|---|---|---|---|
| #11 | `a05961c` | `0ea8b2d` | instalación sin descuento adicional, accesorios por categoría y piso del máximo |
| #18 | `167e53e` | `2db2e65` | token del ajuste masivo, montos con coma decimal y auditoría |
| #22 | `db6ff03` | `00f14d0` | flags de la IA conservados, topes del servidor y accesibilidad |

- El AI log reporta cobertura de **100 %** en `src/domain/pricing/index.ts` al cierre de #10, #11 y #12, por encima del 95 % exigido al motor.
- Los issues con más commits de prueba son #10 y #19 (5 cada uno), #15 (4), #24, #26 y #53 (3).

## Por fase

Agrupado por la etiqueta `fase:*` de los issues. «Correcciones» cuenta PRs con al menos un veredicto de «requiere cambios» o «con correcciones».

| Fase | Issues (cerrados/total) | PRs | Correcciones | Hitos |
|---|---|---|---|---|
| 1. Fundación | 7/8 | 6 | 2 (#40, #46) | scaffolding, PostgreSQL/Drizzle, auth, layout base y reglas de proceso |
| 2. Núcleo | 7/8 | 7 | 5 (#39, #41, #51, #52, #55) | motor de precios, catálogo, IA, lista real y pruebas de propiedades |
| 3. Web | 5/5 | 5 | 1 (#57) | layout pulido, catálogo, cotizaciones, historial y UI de extracción |
| 4. IA | 4/5 | 4 | 3 (#42, #44, #50) | extracción validada, correcciones de AC-24/AC-25, UI de revisión y selector de producto |
| 5. PDF, deploy y E2E | 3/3 | 3 | 2 (#59, #62) | PDF, Docker/Render y Playwright en teléfono y PC |
| 6–7. Pendientes | 0/3 | 0 | — | prueba con la dueña, MCP y Telegram |
| Cierre (fase 8 y docs) | 2/4 | 2 + este PR | 0 | tela por línea, primera puesta en producción, #30 y presentación |
| Dependabot | — | 4 | 0 | bumps de Actions revisados por Copilot |

## Incidencias y correcciones

| Incidencia | Detectada por | Corrección | Evidencia |
|---|---|---|---|
| Medidas en 0, negativas, decimales o `NaN` aceptadas en silencio | Copilot (2.ª revisión) | `INVALID_MEASURE` con 15 pruebas rojas primero | PR #39 |
| `jsonb` guardado doblemente codificado con Drizzle + `Bun.SQL` | Prueba del seed; ningún revisor lo vio | tipo `jsonb` propio | PR #40 |
| Accesorio multiplicado por los m² en una línea `per_m2` | Revisión de Claude | validación por categoría, estado y precio fijo | PR #51 |
| Un catálogo sin productos desactivaba todo el catálogo | Revisión de Claude | rechazo de catálogo vacío y área mínima obligatoria | PR #52 |
| `PATCH` simultáneo leía los totales antes del `FOR UPDATE` | Revisión de Claude + prueba de concurrencia | lectura con la fila bloqueada | PR #57 |
| `LLM_MODE=fake` podía arrancar en producción | Revisión de Claude | `assertLlmMode` al arrancar y prueba | PR #62 |

## Lecciones

1. **La prueba en rojo primero no fue trámite.** 46 commits `test(...)` y 29 con «rojo» en el asunto dejan la secuencia TDD en el historial; los pares de #11, #18 y #22 muestran el fallo antes de la corrección.
2. **La segunda revisión con otro enfoque encuentra bugs reales.** Copilot bloqueó #39 y #40; Claude, #50, #51, #52, #55, #57 y #62. En total, 13 PRs pidieron correcciones antes del merge.
3. **El relevo mantuvo el proceso cuando faltó un agente.** OpenCode se quedó sin tokens: Claude terminó 4 de sus tareas (#13, #18, #20 y #22), el subagente revisor cubrió #46, #47 y #59 y el coordinador hizo la segunda revisión de #65 y #66. Aun así, 26 de los 27 PRs de agentes tuvieron una primera revisión independiente.
4. **El spec y los datos reales van antes del código.** El descubrimiento del día 0 cambió el modelo de precios completo, y #9 digitalizó unas 4 400 celdas en 2 horas frente a la jornada estimada a mano (PR #66).
5. **La revisión no sustituye a las pruebas.** El `jsonb` doblemente codificado (#6, PR #40) salió de una prueba del seed que ningún revisor vio; las demás incidencias las señaló la revisión, a veces con una prueba que las reprodujera. Revisión y prueba atrapan clases distintas de error.
6. **Registrar cada tarea hizo medible el proceso.** Las 31 entradas del AI log no solo documentan decisiones: permiten reconstruir estas métricas y sostener la lámina 5 de la presentación.

## Cómo se obtuvieron los datos

```bash
# corte de los datos (debe dar 783352e)
git rev-parse --short origin/main

# PRs mergeados, autores y comentarios de revisión
gh pr list --state merged --limit 200 --json number,title,headRefName,comments

# commits, merges y trailers de agente en main
git log origin/main --no-merges --format='%H%x09%(trailers:key=Agent,valueonly)'
git log origin/main --merges --format='%s'

# pruebas escritas antes del código (46 en total; 29 con «rojo» en el asunto)
git log origin/main --format='%s' | grep '^test('
```

Los números son una foto de `origin/main` en `783352e` (2026-12-11, después del merge de #67) y crecerán con los PRs que se mergeen después (por ejemplo, el #30 y los pendientes de la fase 7).
