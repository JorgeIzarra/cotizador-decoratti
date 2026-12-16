# Resumen del AI Development Log

> Métricas del desarrollo asistido por IA del cotizador DECORATTI, con datos verificables del repositorio a `origin/main` en **4dec459** (2026-12-13, tras el merge de #84).
> Fuentes: `specs/ai-log.md`, `git log origin/main` y `gh pr list --state merged --limit 300`. Las cifras se pueden reproducir con los comandos de la última sección; no incluyen datos privados del negocio (ver ADR-0003).
> Versión anterior: corte en `783352e` (tras #67). Entre ambos cortes entraron los PRs #68–#84.

## Resumen

| Métrica | Valor |
|---|---|
| Issues | 36: 30 cerrados y 6 abiertos (#7, #14, #27, #29, #30 y #31) |
| Tareas registradas en el AI log | 45 entradas (+1 de este PR) |
| PRs mergeados | 48: 39 de Claude, 5 de OpenCode y 4 de Dependabot; 0 de Copilot |
| Commits en `main` | 265: 178 sin merge y 87 merges (48 de PR y 39 de integración de `main` en ramas de agentes) |
| Commits sin merge por autor | 158 de Claude Code, 16 de OpenCode y 4 de Dependabot; 0 humanos sin agente |
| Merges de PR | 48: 42 con el botón de Jorge y 6 ejecutados por el coordinador a pedido de Jorge |
| Comentarios de revisión | 81: 29 de Claude (1.ª revisión), 20 de OpenCode, 14 del coordinador Claude, 10 de Copilot y 8 de subagentes Claude |
| PRs con revisión de un agente | 46 de 48 (sin revisión: #64, solo la automática de Codex, y #71, un chore de `.env.example`) |
| PRs con dos revisores distintos | 24; 22 con un solo revisor (a veces en varias rondas) |
| Revisiones cruzadas Claude ↔ OpenCode | 25 PRs: 20 de Claude revisados por OpenCode y 5 de OpenCode revisados por Claude (uno vía subagente) |
| PRs con correcciones pedidas | 17: 15 con «requiere cambios» y 2 con «con correcciones» (#41 y #44) |
| Revisiones automáticas de Codex | 44 PRs |
| TDD | 51 commits que empiezan con `test(...)`; 32 de ellos dicen «rojo» en el asunto |
| CI en `main` | 429 pruebas pasan y 2 se saltan (requieren `PRIVATE_DATA_DIR`); 8 E2E de Playwright; 100 % de cobertura en `src/domain/pricing/index.ts`; 39 de las últimas 40 corridas en verde |

## Por agente

| Agente | Tareas asignadas | Issues cerrados | PRs mergeados | Entradas del AI log | Commits sin merge | PRs revisados |
|---|---|---|---|---|---|---|
| Claude Code | 23 (`agent:claude`: 21 cerrados; abiertos #14 y #29) | 25 (21 propios y 4 relevos de OpenCode) | 39 | 40 | 158 | 22 como revisor + 13 como coordinador + 4 vía subagente |
| OpenCode | 9 (`agent:opencode`: 8 cerrados y 1 abierto: #30) | 4 con PR propio (otros 4 los terminó Claude) | 5 | 5 | 16 | 20 |
| Copilot | 0 | 0 | 0 | 0 | 0 | 10 (6 de agentes y 4 de Dependabot) |
| Jorge (director) | 6 con `human` (#8 cerrado; #7, #14, #27, #30 y #31 abiertos) | 1 (#8) | 0 | 0 | 0 | decide cada merge (48) |

- Los commits de Claude por rol (trailer `Agent:`): backend 86, frontend 41, planner 9, qa 9, ui 6, docs 4, devops 1 y coordinator 1, más `dbb1a6b` (#84), un commit del coordinador con `Co-Authored-By: Claude` pero sin la línea `Agent:`; no es un commit humano.
- Los 16 commits de OpenCode incluyen 5 del scaffolding (#5: `0981bc6`, `9ce4184`, `30f66d2`, `915d740`, `3d20073`) cuyos trailers están separados por líneas en blanco; `git log --trailers` no los reconoce, así que se contaron leyendo el cuerpo del commit.
- Todos los commits llevan el usuario Git de Jorge: lo que distingue al agente es el trailer `Agent:`/`Co-Authored-By:`. La intervención humana visible en el historial son los merges: Jorge decide los 48 y ejecutó 42.
- Copilot no abrió PRs ni tiene entradas propias: su aporte fue como revisor 2 hasta #40, con 2 revisiones bloqueantes (#39 y #40).

## Revisiones

| Revisor | Comentarios | PRs | Hallazgos que pidieron cambios |
|---|---|---|---|
| OpenCode (1.ª revisión) | 20 | 20 | #42 y #46 |
| Claude Code (1.ª revisión, incluye relevos) | 29 | 22 | #50, #51, #52, #55, #57, #62, #70, #80 y #83, más «con correcciones» en #41 y #44 |
| Coordinador Claude (2.ª revisión) | 14 | 13 | #75 |
| Copilot (2.ª revisión) | 10 | 10 | #39 y #40 |
| Subagente Claude (relevo) | 8 | 4 | #46 y #59 |

PRs con más rondas de revisión: #46, #47, #75 y #80 (tres comentarios cada uno), seguidos de 27 PRs con dos comentarios de revisión.

### Relevo de OpenCode (2026-12-13)

- OpenCode hizo la primera revisión hasta #78 (último PR que revisó, ya sin entorno local). El 2026-12-13 se quedó sin cuota y la primera revisión de **#77, #79, #80, #81, #82 y #83** la hizo `claude-code/reviewer`, un revisor de Claude distinto del autor («en lugar de OpenCode», PR #77). En esos 6 PRs las dos revisiones vinieron de instancias de Claude (revisor QA + coordinador), sin contexto compartido con el autor.
- Ese relevo encontró problemas reales: conflictos con `main` y CI sin correr en #80, y una arista faltante en el diagrama de `specs/architecture.md` en #83.

### Incidente: un agente leyó el `.env` (2026-12-12)

- Un revisor de OpenCode imprimió el `.env` local de un worktree, que contiene la clave del proveedor de IA. No llegó al repositorio, a un commit ni a un PR, pero la clave se **rotó**.
- Desde entonces los revisores de modelos de terceros y los de relevo trabajan **sin entorno local**: solo `gh pr diff/view/checks` y `git show`, sin `.env`, sin setup, Docker ni pruebas; la evidencia la da el CI. Lo declaran al inicio de cada revisión (#78 y #77, #79–#83). Regla escrita en [`AGENTS.md`, regla 7b](../../AGENTS.md#reglas-de-oro-no-negociables) y en la skill [`git-agent-workflow`](../../.claude/skills/git-agent-workflow/SKILL.md#pull-requests).
- `.claude/settings.json` ya negaba `Read(./.env)` a Claude Code desde el día 0; la lección es que cada agente necesita su propia barrera.

## TDD: prueba en rojo antes del código

- **51 commits** de `main` empiezan con `test(...)`; **32 de ellos** dicen «rojo» en el asunto (filtro `^test(` + «rojo»).
- Pares rojo → verde verificables:

| Issue | Prueba (rojo) | Implementación (verde) | Qué aseguró |
|---|---|---|---|
| #11 | `a05961c` | `0ea8b2d` | instalación sin descuento adicional, accesorios por categoría y piso del máximo |
| #18 | `167e53e` | `2db2e65` | token del ajuste masivo, montos con coma decimal y auditoría |
| #22 | `db6ff03` | `00f14d0` | flags de la IA conservados, topes del servidor y accesibilidad |

- El CI de `main` mide **100 %** de cobertura en `src/domain/pricing/index.ts`, por encima del 95 % exigido al motor.

## Skills usadas

Contadas por entradas del AI log que las nombran (45 entradas):

| Skill | Tipo | Entradas | Para qué |
|---|---|---|---|
| `git-agent-workflow` | propia | 42 | ramas, trailers, PRs y regla de merge |
| `ai-dev-log` | propia | 39 | este registro |
| `superpowers` (`test-driven-development`, `verification-before-completion`, `requesting-code-review`) | externa | 35 | TDD (16 entradas), verificación antes de cerrar (27) y revisiones del coordinador y del subagente |
| `spec-first` | propia | 17 | spec y criterios antes del código |
| `ponytail` | externa | 17 | el cambio mínimo completo, sin abstracciones de más |
| `impeccable` | externa | 8 | `PRODUCT.md`, `DESIGN.md`, auditoría UX (#72) e identidad Decoratti |
| `decoratti-pricing` | propia | 6 | motor de precios, catálogo y redondeo |
| `llm-extraction` | propia | 3 | módulo IA y evals |
| `mcp-tool` | propia | 1 | servidor MCP (#28) |

Las skills propias viven en [`.claude/skills/`](../../.claude/skills); las externas se instalan por agente (#7).

## Auditoría UX: PRs 1–5

Una auditoría previa a la demo ([`docs/ux/auditoria-front.md`](../../docs/ux/auditoria-front.md), PR #72, revisada por OpenCode y el coordinador) dejó 17 hallazgos P0/P1/P2 y un plan en PRs pequeños:

| PR | Qué | Revisión |
|---|---|---|
| #73 (PR 2) | el PDF sin el marcador «LOGO» (P0-2) | OpenCode |
| #74 (PR 1) | formularios y avisos compartidos | OpenCode |
| #75 (PR 3) | detalle de la cotización: el total manda | OpenCode + coordinador (requiere cambios: se perdían ediciones del cliente al fallar un descuento) |
| #76 (PR 4) y #78 (4b) | revisión de líneas y sus menores de accesibilidad | OpenCode + coordinador |
| #77 (PR 5) y #79 (5b) | identidad Decoratti: paleta del logo en OKLCH, logo en el encabezado y el PDF | Claude QA (relevo) + coordinador |

## Por fase

Agrupado por la etiqueta `fase:*` del issue de cada PR. «Correcciones» cuenta PRs con al menos un veredicto de «requiere cambios» o «con correcciones».

| Fase | Issues (cerrados/total) | PRs | Correcciones | Hitos |
|---|---|---|---|---|
| 1. Fundación | 7/8 | 6 | 2 (#40, #46) | scaffolding, PostgreSQL/Drizzle, auth, layout base y reglas de proceso |
| 2. Núcleo | 7/8 | 7 | 5 (#39, #41, #51, #52, #55) | motor de precios, catálogo, IA, lista real y pruebas de propiedades |
| 3. Web | 5/5 | 5 | 1 (#57) | layout pulido, catálogo, cotizaciones, historial y UI de extracción |
| 4. IA | 5/5 | 6 | 3 (#42, #44, #50) | extracción validada, UI de revisión, selector de producto y evals |
| 5. PDF, deploy y E2E | 3/3 | 3 | 2 (#59, #62) | PDF, Docker/Render y Playwright en teléfono y PC |
| 6. Prueba con la dueña | 0/1 | 0 | — | #27, pendiente humano |
| 7. MCP + Telegram | 1/2 | 1 | 0 | servidor MCP (#68); Telegram (#29) no se hizo |
| 8. Cierre | 0/2 | 3 + este PR | 2 (#70, #83) | resumen del AI log, README, specs al día; #31 presentación |
| Sin fase | 2/2 | 13 | 2 (#75, #80) | tela por línea, selector ambiguo, auditoría UX, cotizaciones de ejemplo y vendedora |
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
| Al fallar un descuento se perdían las ediciones del cliente sin aviso | Coordinador (2.ª revisión) | se re-pintan los campos enviados, con prueba de integración | PR #75 |
| PR en conflicto con `main` y CI sin correr, aprobado solo con pruebas locales | Claude QA (relevo) | merge de `main` y CI en verde antes de aprobar | PR #80 |
| El diagrama de `specs/architecture.md` omitía que la API usa el módulo IA | Claude QA (relevo) | arista `API --> EXT`, igual al README | PR #83 |
| Un revisor de OpenCode imprimió el `.env` local (2026-12-12) | Coordinador / Jorge | clave rotada; regla 7b de `AGENTS.md`: revisores sin entorno local | revisiones de #77–#83 |
| Prueba de BD que excedió el timeout de 5 s en CI | CI de `main` (`67436dd`) | la siguiente corrida pasó; queda como prueba inestable | 39 de 40 corridas en verde |

## Lecciones

1. **La prueba en rojo primero no fue trámite.** 51 commits `test(...)` y 32 con «rojo» en el asunto dejan la secuencia TDD en el historial; los pares de #11, #18 y #22 muestran el fallo antes de la corrección.
2. **La segunda revisión con otro enfoque encuentra bugs reales.** Copilot bloqueó #39 y #40; la revisión de Claude, #50, #51, #52, #55, #57, #62, #70, #80 y #83; el subagente, #46 y #59; el coordinador, #75. En total, 17 PRs pidieron correcciones antes del merge.
3. **El relevo mantuvo el proceso cuando faltó un agente.** Cuando OpenCode se quedó sin tokens, Claude terminó 4 de sus tareas (#13, #18, #20 y #22); cuando se quedó sin cuota el 2026-12-13, un revisor de Claude sin el contexto del autor hizo la primera revisión de 6 PRs y bloqueó dos (#80 y #83).
4. **Los agentes necesitan barreras, no solo reglas.** Un revisor imprimió el `.env`: se rotó la clave y la regla 7b de `AGENTS.md` obliga a revisar sin entorno local. Ninguna regla escrita lo había impedido para ese agente.
5. **El spec y los datos reales van antes del código.** El descubrimiento del día 0 cambió el modelo de precios completo, y #9 digitalizó unas 4 400 celdas en 2 horas frente a la jornada estimada a mano (PR #66).
6. **La revisión no sustituye a las pruebas.** El `jsonb` doblemente codificado (#6, PR #40) salió de una prueba del seed que ningún revisor vio. Revisión y prueba atrapan clases distintas de error.
7. **Registrar cada tarea hizo medible el proceso.** Las 45 entradas del AI log permiten reconstruir estas métricas y sostener la lámina 5 de la presentación.

## Cómo se obtuvieron los datos

```bash
# corte de los datos (debe dar 4dec459)
git rev-parse --short origin/main

# commits: total (265), sin merge (178), merges (87), merges de PR (48), los del coordinador (6)
git rev-list --count origin/main
git rev-list --count --no-merges origin/main
git rev-list --count --merges origin/main
git log origin/main --merges --format=%s | grep -c '^Merge pull request'
git log origin/main --merges --format=%B | grep -c 'ejecutado por claude-code/coordinator'

# trailers de agente (157 claude-code, 11 opencode, 10 sin trailer: 4 Dependabot, 5 scaffolding de OpenCode y dbb1a6b)
git log origin/main --no-merges --format='%(trailers:key=Agent,valueonly)' | sed 's#/.*##' | grep . | sort | uniq -c

# PRs mergeados (48), issues (36) y entradas del AI log (45)
gh pr list --state merged --limit 300 --json number,headRefName,author --jq 'length'
gh issue list --state all --limit 300 --json state --jq 'group_by(.state) | map({(.[0].state): length})'
grep -c '^### ' specs/ai-log.md

# comentarios de revisión (81): primera línea no vacía que empieza por «Revisión», «Segunda revisión»,
# «Re-revisión», «Primera revisión» o «Veredicto», sin bots ni Codex
gh pr list --state merged --limit 300 --json number,comments --jq '[.[].comments[] | select(.author.login|test("codex|bot")|not) | (.body|split("\n")|map(select(test("[^[:space:]]")))|.[0] // "") | select(test("^[*# ]*(revisi[oó]n|segunda revisi|re-revisi|primera revisi|veredicto)";"i"))] | length'
# revisor según esa primera línea: «copilot/review», «opencode/review», «coordinador», «subagent»;
# si empieza por «Veredicto», es Claude cuando el primer párrafo dice «claude-code/reviewer» y OpenCode si no;
# el resto es la 1.ª revisión de Claude. Con PRs ≤ #67 esta regla reproduce el corte anterior (52 = 21/12/10/7/2).

# pruebas escritas antes del código (51; 32 con «rojo» en el asunto)
git log origin/main --format='%s' | grep -c '^test('
git log origin/main --format='%s' | grep '^test(' | grep -c rojo

# CI de main: pruebas, cobertura y resultados
gh run list --branch main --workflow ci.yml --limit 40 --json conclusion --jq 'group_by(.conclusion) | map({(.[0].conclusion): length})'
gh run view <id> --log | grep -E ' (pass|skip|fail)$|index.ts'
```

Los números son una foto de `origin/main` en `4dec459` (2026-12-13, después del merge de #84) y crecerán con los PRs que se mergeen después (por ejemplo, #85 con el diagrama comparado, #86 con este resumen, el PR de la v1.0.0 y la presentación #31).
