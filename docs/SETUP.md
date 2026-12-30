# Preparar el entorno de desarrollo

La app se levanta con los pasos de [Empezar en local](../README.md#empezar-en-local). Aquí va lo que no cabe en el README.

## Datos privados (el repo es PÚBLICO)
Los datos reales están en la carpeta `privado\`, **fuera del repo**: lista de precios, cotizaciones, `VALORES_REALES_NEGOCIO.md`. En `.env` pon `PRIVATE_DATA_DIR` con esa ruta. Antes de cada commit revisa `git status`: no debe aparecer nada del negocio. El workflow `security.yml` falla si se cuela algo; los patrones de contacto real van en el secreto `PRIVATE_PATTERNS` (regex, `gh secret set PRIVATE_PATTERNS`), nunca en el repo.

El catálogo real digitalizado va en `PRIVATE_DATA_DIR/catalog/*.json` (formato en `specs/data-model.md` § Catálogo en JSON) y se carga con `bun run catalog:import`. Con `NODE_ENV=production` o `PRIVATE_DATA_DIR` definido, `db:seed` no carga el catálogo DEMO.

## La key de OpenRouter
Va en `OPENROUTER_API_KEY=` dentro de `.env`. **Nunca** la pegues en un chat, un issue ni otro archivo. Para las evals en GitHub: `gh secret set OPENROUTER_API_KEY` (te la pide por consola).

## Agentes de IA
- **Claude Code:** plugins Superpowers, Impeccable y Ponytail. `.claude/settings.json` desactiva **stripe** y **frontend-design** en este proyecto.
- **OpenCode:** comprueba que ve las skills de `.claude/skills/` (pregúntale: «¿qué skills tienes disponibles?»).
- **Orca:** `orca.yaml` prepara cada worktree nuevo con `scripts/setup-worktree.ts`. Si Orca se salta ese paso, corre `bun scripts/setup-worktree.ts` dentro del worktree.

Instrucción de arranque sugerida:
> Lee AGENTS.md, CONTEXTO_PROYECTO.md y el spec relacionado. Sigue las skills git-agent-workflow y spec-first. Abre un PR al terminar y no hagas merge.
