# AI Development Log

> Registro de cómo se usó la IA en cada fase. Lo mantienen los agentes (skill `ai-dev-log`) y lo revisa Jorge.
> Una entrada por tarea/issue. Las métricas alimentan la lámina 5 de la presentación.

## Resumen (actualizar al cierre)
| Métrica | Valor |
|---|---|
| Issues cerrados por Claude Code / OpenCode / humano | – / – / – |
| PRs con revisión cruzada | – |
| % de PRs que pasaron CI al primer intento | – |
| Errores de la IA atrapados por pruebas o revisión | – |
| Costo aproximado (tokens / US$) | – |
| Precisión de extracción (evals) por modelo | – |

## Entradas
### 2026-12-05 — Fase: descubrimiento y planificación
- **Agente / modelo:** Claude (Opus 5.5) en claude.ai, rol Arquitecto/Planner
- **Humano:** Jorge Izarra (director)
- **Qué se pidió:** definir las bases del proyecto mediante preguntas; registrar decisiones.
- **Qué produjo:** `CONTEXTO_PROYECTO.md` (28 preguntas, 26 decisiones, pendientes), specs iniciales, ADR-0001, reglas para agentes, skills del proyecto, workflows y backlog.
- **Decisiones humanas:** stack TypeScript + PostgreSQL en lugar de Rust; descartar Claude-Mem; Telegram como prioridad post-MVP.
- **Correcciones del humano:** la carpeta local antigua no se usa; repo nuevo desde cero.
- **Lección:** planificar con un archivo de contexto único evita que los agentes se desvíen.

### 2026-12-05 — Fase: descubrimiento (datos reales)
- **Agente / modelo:** Claude (Opus 5.5) en claude.ai, rol Arquitecto/Planner
- **Qué se pidió:** analizar 6 cotizaciones reales y la lista de precios de diciembre (23 págs.).
- **Qué produjo:** detectó que el modelo "precio por m²" era incorrecto (la lista usa tablas ancho × alto, descuentos estándar/máximo, accesorios por tramo); que no se redondea al dólar; los términos reales. Reescribió el contexto (v2), reglas de negocio, modelo de datos, criterios de aceptación, ADR-0002 y ADR-0003.
- **Problemas de la IA:** no logró reproducir los totales de las cotizaciones de noviembre con la lista de diciembre → se pidió a la dueña explicar 2–3 casos (P-17) en lugar de adivinar.
- **Decisiones humanas:** aprobar el nuevo modelo de precios; primero repo privado y luego **público con los datos sensibles fuera** (GitHub Pro no disponible). Claude limpió de los specs los precios, descuentos y datos de contacto reales que había copiado y los movió a una carpeta privada fuera del repo.
- **Lección:** validar supuestos con datos reales el día 0 evitó reescribir el motor de precios a mitad del proyecto.

### 2026-12-05 — #35 Setup de worktrees de Orca
- **Agente / modelo:** claude-code / claude-opus-5-5, rol devops
- **Fase:** desarrollo
- **Qué se pidió:** que cada worktree de Orca reciba el `.env` sin subirlo al repo, para que los agentes trabajen en paralelo.
- **Qué produjo:** `orca.yaml` (`scripts.setup`) y `scripts/setup-worktree.ts`; probado con un worktree desechable (copia y no sobrescribe).
- **Skills / MCP usados:** git-agent-workflow, orchestration (Orca)
- **Problemas de la IA:** ninguno
- **Intervención humana:** Jorge pidió registrar el repo en Orca; pendiente de revisión
- **Tiempo aprox.:** 15
