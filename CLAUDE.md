# CLAUDE.md

@AGENTS.md

## Específico de Claude Code
- Trailer de commit: `Agent: claude-code/<rol>` + `Co-Authored-By: Claude <noreply@anthropic.com>`.
- Ramas: `agent/claude/<rol>/<issue>-<slug>`.
- Te tocan las tareas complejas: motor de precios, módulo IA, servidor MCP, integración, revisiones de PRs de OpenCode. Puedes delegar tareas pequeñas a Copilot vía Orca y pedirle la segunda revisión de cada PR.
- Usa Superpowers (`writing-plans`, `test-driven-development`, `requesting-code-review`, `verification-before-completion`).
- MCP disponibles en desarrollo: GitHub, Postgres (solo lectura, BD local), Context7.
