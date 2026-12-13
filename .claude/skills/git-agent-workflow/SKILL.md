---
name: git-agent-workflow
description: Usar siempre al crear ramas, hacer commits, abrir o revisar PRs, o crear issues en el repo cotizador-decoratti. Define cómo se distinguen el trabajo humano y el de cada agente.
---
# Flujo Git con agentes

## Ramas
| Quién | Formato | Ejemplo |
|---|---|---|
| Claude Code | `agent/claude/<rol>/<issue>-<slug>` | `agent/claude/backend/12-area-minima` |
| OpenCode | `agent/opencode/<rol>/<issue>-<slug>` | `agent/opencode/frontend/15-vista-historial` |
| Copilot | `agent/copilot/<rol>/<issue>-<slug>` | `agent/copilot/qa/20-casos-ia` |
| Jorge | `human/<issue>-<slug>` | `human/30-ajustes-pdf` |
Roles: `planner`, `backend`, `frontend`, `qa`, `devops`, `docs`, `review`.
Siempre desde `main` actualizado. Una rama = un issue. `main` nunca recibe push directo.
Si Orca ya creó el worktree y la rama, **úsalos**; renómbrala solo si no cumple el formato.

## Commits (Conventional Commits, en español)
```
<tipo>(<ámbito>): <resumen en imperativo> (#<issue>)

<por qué, si no es obvio>

Agent: <claude-code|opencode|copilot>/<rol>
Model: <modelo usado>
Co-Authored-By: <ver abajo>
```
- Tipos: `feat`, `fix`, `test`, `refactor`, `docs`, `ci`, `chore`.
- Claude Code: `Co-Authored-By: Claude <noreply@anthropic.com>`.
- OpenCode: `Co-Authored-By: OpenCode (DeepSeek) <opencode@agents.local>`.
- Copilot: `Co-Authored-By: GitHub Copilot <copilot@agents.local>`.
- Humano: sin trailers `Agent`/`Model`.
- Commits pequeños: prueba (roja) y código (verde) pueden ir separados; eso evidencia el TDD.

## Pull Requests
- Título: `[<agente>/<rol>] <resumen> (#issue)`, ej. `[claude/backend] Área mínima por producto (#12)`.
- Cuerpo: plantilla `.github/pull_request_template.md` completa, con `Closes #N`.
- Etiquetas: `agent:claude` | `agent:opencode` | `agent:copilot` | `human`, más `area:*`.
- **Revisiones:** dos por PR, cada una con veredicto, según esta tabla.

| Autor | 1.ª revisión (cruzada) | 2.ª revisión |
|---|---|---|
| Claude | OpenCode | Copilot |
| OpenCode | Claude | Copilot |
| Copilot | Claude | OpenCode |
| Jorge | Claude | OpenCode |

- **Relevo:** si el revisor de la tabla no está disponible (sin tokens, pausado o detenido), lo reemplaza un **subagente revisor de Claude nuevo**, lanzado con `superpowers:requesting-code-review`, sin el contexto ni la conversación del autor. Firma `Revisión de claude-subagent/review (relevo de <agente>):`. Ese subagente cuenta como revisor distinto del autor; las dos revisiones de un PR no pueden venir del mismo subagente.
- **Revisores sin entorno local.** Los revisores de PR de modelos de terceros (OpenCode) y los revisores en relevo **no** leen ni editan `.env` ni archivos de secretos, y **no** corren setup, Docker ni pruebas: revisan con `gh pr diff/view/checks` y la lectura de la rama (`git show`); la evidencia de pruebas la da el CI. Motivo: el 2026-12-12 un revisor de OpenCode imprimió el `.env` y se rotó la clave. Regla también en `AGENTS.md` (7b).
- Cada revisión es un **comentario** en el PR (`gh pr comment`) que empieza por `Revisión de <agente>/review:`, usa el checklist de la plantilla y **termina** con una línea `Veredicto: aprobado` o `Veredicto: requiere cambios`. Nadie revisa su propio PR.
- **Merge (regla única; AGENTS.md y CONTEXTO_PROYECTO.md remiten aquí):** Jorge decide cada merge. Lo ejecuta **Jorge** o, si él lo pide de forma explícita para ese PR, el **coordinador (Claude Code)**; ningún otro agente. Requisitos: CI en verde y las dos revisiones con `Veredicto: aprobado` (el coordinador las verifica antes de ejecutar).
  - Si ejecuta el coordinador: `gh pr merge <N> --merge --body "Aprobado por Jorge; ejecutado por claude-code/coordinator"`.
  - Si ejecuta Jorge: botón "Create a merge commit".
  - Siempre **merge commit**, nunca squash ni rebase; las ramas no se borran.

## Issues
- Título en imperativo; cuerpo con contexto, criterios de aceptación (IDs AC-xx), spec relacionado y etiqueta `agent:*`.
- Si durante el trabajo aparece algo fuera de alcance → nuevo issue, no lo metas en el PR.
