---
name: git-agent-workflow
description: Usar siempre al crear ramas, hacer commits, abrir o revisar PRs, o crear issues en el repo cotizador-decoratti. Define cómo se distinguen el trabajo humano y el de cada agente.
---
# Flujo Git con agentes

## Ramas
| Quién | Formato | Ejemplo |
|---|---|---|
| Claude Code | `agent/claude/<rol>/<slug>` | `agent/claude/backend/area-minima` |
| OpenCode | `agent/opencode/<rol>/<slug>` | `agent/opencode/frontend/vista-historial` |
| Copilot | `agent/copilot/<rol>/<slug>` | `agent/copilot/qa/casos-ia` |
| Jorge | `human/<slug>` | `human/ajustes-pdf` |
Roles: `planner`, `backend`, `frontend`, `qa`, `devops`, `docs`, `review`.
Siempre desde `main` actualizado. Una rama = un cambio. `main` nunca recibe push directo.
Si Orca ya creó el worktree y la rama, **úsalos**; renómbrala solo si no cumple el formato.

## Commits (Conventional Commits, en español)
```
<tipo>(<ámbito>): <resumen en imperativo>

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
- Commits pequeños: prueba (roja) y código (verde) pueden ir separados.

## Pull Requests
- Título: `[<agente>/<rol>] <resumen>`, ej. `[claude/backend] Área mínima por producto`.
- Cuerpo: plantilla `.github/pull_request_template.md`, con `Closes #N` si hay issue.
- Etiquetas: `agent:claude` | `agent:opencode` | `agent:copilot` | `human`, más `area:*`.
- **CI en verde** siempre.
- **Revisión de otro agente** solo en cambios delicados: motor de precios, login/sesiones/permisos, migraciones o datos privados. La hace un agente distinto del autor (OpenCode, Copilot o un subagente nuevo de Claude con `superpowers:requesting-code-review`), sin su contexto.
- **Revisores sin entorno local.** Los revisores de PR de modelos de terceros (OpenCode) y los revisores en relevo **no** leen ni editan `.env` ni archivos de secretos, y **no** corren setup, Docker ni pruebas: revisan con `gh pr diff/view/checks` y la lectura de la rama (`git show`); la evidencia de pruebas la da el CI. Motivo: el 2026-12-12 un revisor de OpenCode imprimió el `.env` y se rotó la clave. Regla también en `AGENTS.md` (7b).
- Cada revisión es un **comentario** en el PR (`gh pr comment`) que empieza por `Revisión de <agente>/review:` y **termina** con una línea `Veredicto: aprobado` o `Veredicto: requiere cambios`.
- **Merge:** lo decide Jorge. Lo ejecuta él («Create a merge commit») o Claude Code si se lo pide para ese PR: `gh pr merge <N> --merge --body "Aprobado por Jorge; ejecutado por claude-code/coordinator"`. Siempre **merge commit**, nunca squash ni rebase.

## Issues
- Título en imperativo; cuerpo con contexto, criterios de aceptación (IDs AC-xx), spec relacionado y etiqueta `agent:*`.
- Si durante el trabajo aparece algo fuera de alcance → nuevo issue, no lo metas en el PR.
