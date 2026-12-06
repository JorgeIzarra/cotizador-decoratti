# Arranque del día 1 (paso a paso para Jorge)

## 0. Datos privados (el repo es PÚBLICO)
Los datos reales están en `Semestral Topicos\privado\` (fuera del repo): lista de precios, cotizaciones, `VALORES_REALES_NEGOCIO.md`. En `.env` pon `PRIVATE_DATA_DIR` con esa ruta. Antes del primer commit revisa `git status`: no debe aparecer nada del negocio. El workflow `security.yml` falla si se cuela algo; los patrones de contacto real van en el secreto `PRIVATE_PATTERNS` (regex, `gh secret set PRIVATE_PATTERNS`), nunca en el repo.

El catálogo real digitalizado va en `PRIVATE_DATA_DIR/catalog/*.json` (formato en `specs/data-model.md` § Catálogo en JSON) y se carga con `bun run catalog:import`. En producción corre `catalog:import` **antes** de `db:seed`: así el seed no carga el catálogo DEMO.

## 0b. Repo viejo
Borra o archiva el repo antiguo `cotizador-decoratti` en GitHub (irreversible si lo borras; ver la conversación de planificación).

## 1. Git y GitHub
Desde esta carpeta (`Semestral Topicos\cotizador-decoratti`), en Git Bash o PowerShell:
```bash
git init -b main
git add .
git commit -m "chore: planificación inicial, specs, reglas de agentes y CI" -m "Agent: claude-code/planner
Model: claude-opus-5-5 (claude.ai)
Co-Authored-By: Claude <noreply@anthropic.com>"
gh repo create cotizador-decoratti --public --source . --push
bash scripts/create-backlog.sh
```

## 2. La key de OpenRouter
```bash
cp .env.example .env
```
Abre `.env` y pega la key en `OPENROUTER_API_KEY=`. **Nunca** la pegues en el chat, en un issue ni en otro archivo. Para el CI de evals: `gh secret set OPENROUTER_API_KEY` (te la pide por consola).

## 3. Claude Code
- Instalar Ponytail: `/plugin marketplace add DietrichGebert/ponytail` → `/plugin install ponytail@ponytail`.
- `.claude/settings.json` ya desactiva **stripe** y **frontend-design** en este proyecto. Verifica con `/plugin` que aparezcan desactivados aquí; si no, desactívalos a mano mientras trabajas.
- Impeccable por proyecto: `npx impeccable install` (elige "por proyecto"; acepta el hook).

## 4. OpenCode
- Superpowers: pídele a OpenCode que siga el `INSTALL.md` de obra/superpowers.
- Impeccable: el instalador del paso 3 la detecta; si no, copia `.opencode/` según su README.
- Ponytail: instalar su `SKILL.md` como skill (ver INSTALL.md del repo de Ponytail).
- Comprueba que OpenCode ve las skills de `.claude/skills/` (pregúntale: "¿qué skills tienes disponibles?").

## 5. Orca
Primer issue para cada agente:
- OpenCode → "Scaffolding del proyecto Bun + Hono + TypeScript estricto"
- Claude Code (cuando termine el scaffolding) → "PostgreSQL local + Drizzle + migración inicial"
Instrucción de arranque sugerida para ambos:
> Lee AGENTS.md, CONTEXTO_PROYECTO.md y el issue #N. Sigue las skills git-agent-workflow, spec-first y ai-dev-log. Abre un PR al terminar y no hagas merge.

## 6. Después del primer CI en verde
Ejecuta el issue "Proteger main y configurar secretos del repo".
