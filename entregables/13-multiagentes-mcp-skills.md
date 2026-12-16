# Aspectos técnicos: multiagentes, MCP y skills

## Multiagentes con roles (Jorge = director del proyecto)

| Agente | Herramienta / modelo | Rol |
|---|---|---|
| Claude Code | Claude (Anthropic) | Arquitecto/planner, backend, QA, frontend y coordinador; revisor en relevo |
| OpenCode | DeepSeek | DevOps, QA, documentación y primera revisión cruzada de PRs |
| Copilot CLI | GitHub Copilot | Segunda revisión de PRs (hasta #40) y tareas pequeñas |

Orquestados con Orca ([`orca.yaml`](../orca.yaml)): cada agente trabaja en su rama/worktree. Reglas comunes en [`AGENTS.md`](../AGENTS.md); decisiones y plan en [`CONTEXTO_PROYECTO.md`](../CONTEXTO_PROYECTO.md). Jorge decide cada merge.

## MCP

- **En el producto:** servidor MCP en `/mcp` ([`src/mcp/`](../src/mcp/)) con 5 herramientas: `buscar_producto`, `calcular_cotizacion`, `crear_borrador`, `listar_cotizaciones`, `obtener_pdf`. Prueba: [`tests/mcp.integration.test.ts`](../tests/mcp.integration.test.ts) (AC-30).
- **En desarrollo:** GitHub, Postgres (solo lectura) y Context7 configurados en los agentes ([`CLAUDE.md`](../CLAUDE.md)).

## Skills y Markdowns

- **Skills propias** en [`.claude/skills/`](../.claude/skills/): `decoratti-pricing`, `git-agent-workflow`, `ai-dev-log`, `spec-first`, `llm-extraction`, `mcp-tool`.
- **Skills externas:** Superpowers (planes, TDD, revisión), Impeccable (UX/UI) y Ponytail (código mínimo).
- **Markdowns de contexto:** [`AGENTS.md`](../AGENTS.md), [`CLAUDE.md`](../CLAUDE.md), [`CONTEXTO_PROYECTO.md`](../CONTEXTO_PROYECTO.md), [`PRODUCT.md`](../PRODUCT.md), [`DESIGN.md`](../DESIGN.md).
