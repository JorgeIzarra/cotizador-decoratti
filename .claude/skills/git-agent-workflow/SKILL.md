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
- **Revisión cruzada:** PR de Claude → lo revisa OpenCode; PR de OpenCode → lo revisa Claude; PR de Copilot → lo revisa Claude. **Copilot** hace además la segunda revisión de todo PR de Claude u OpenCode. La revisión se deja como **comentario** en el PR (`gh pr review --comment` o `gh pr comment`) empezando por `Revisión de <agente>/review:` y usando el checklist de la plantilla.
- **Jorge decide cada merge.** Solo el coordinador (Claude Code) puede ejecutarlo, y únicamente cuando Jorge lo pide de forma explícita para ese PR, con las dos revisiones en "aprobado" y el CI en verde. Se hace con `gh pr merge <N> --merge` y en el cuerpo del merge va `Aprobado por Jorge; ejecutado por claude-code/coordinator`. Ningún otro agente hace merge. Siempre **merge commit**, nunca squash ni rebase; las ramas no se borran.

## Issues
- Título en imperativo; cuerpo con contexto, criterios de aceptación (IDs AC-xx), spec relacionado y etiqueta `agent:*`.
- Si durante el trabajo aparece algo fuera de alcance → nuevo issue, no lo metas en el PR.
