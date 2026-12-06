#!/usr/bin/env bash
# Crea etiquetas e issues del backlog inicial en GitHub.
# Uso (desde la raíz del repo, en Git Bash o WSL, con gh autenticado):  bash scripts/create-backlog.sh
# Ejecutar UNA sola vez (crearía issues duplicados).
set -euo pipefail

label() { gh label create "$1" --color "$2" --description "$3" --force >/dev/null; }
echo "Creando etiquetas..."
label "agent:claude"   "8e24aa" "Trabajo de Claude Code"
label "agent:opencode" "1e88e5" "Trabajo de OpenCode (DeepSeek)"
label "human"          "f0a500" "Trabajo de Jorge (director)"
label "blocked"        "b60205" "Espera un dato externo"
for a in pricing catalog quotes auth ai ui pdf mcp telegram devops qa docs; do label "area:$a" "c5def5" "Área: $a"; done
for f in 1 2 3 4 5 6 7 8; do label "fase:$f" "ededed" "Fase $f del plan"; done

issue() { # titulo, etiquetas, cuerpo
  gh issue create --title "$1" --label "$2" --body "$3" >/dev/null && echo "  ✓ $1"
}
echo "Creando issues..."

# ---------- Fase 1: Fundación (día 1) ----------
issue "Scaffolding del proyecto Bun + Hono + TypeScript estricto" "agent:opencode,area:devops,fase:1" \
"Rol: devops. Crear el proyecto Bun con Hono, TypeScript \`strict\`, Biome y \`bun test\`.
- Scripts en package.json: \`dev\`, \`lint\`, \`typecheck\`, \`test\`, \`check\` (lint+typecheck+test), \`db:migrate\`, \`db:seed\`.
- Estructura: \`src/{domain,db,web,api,ai,mcp,pdf}\`, \`tests/\`.
- Ruta \`GET /health\` con su prueba.
- El workflow \`ci.yml\` debe quedar en verde.
Spec: \`specs/architecture.md\`, \`AGENTS.md\` (comandos)."

issue "PostgreSQL local + Drizzle + migración inicial del modelo de datos" "agent:claude,area:devops,fase:1" \
"Rol: backend. \`docker-compose.yml\` con Postgres 16, configuración de Drizzle, esquema según \`specs/data-model.md\` con sus CHECK y FK, primera migración y prueba de integración que la aplica.
Depende del scaffolding."

issue "Configurar entorno de agentes: MCP de desarrollo y skills en ambos agentes" "human,area:devops,fase:1" \
"- MCP en Claude Code y OpenCode: GitHub, Postgres (solo lectura, BD local), Context7.
- Instalar Ponytail (Claude Code) e Impeccable por proyecto (\`npx impeccable install\`); Superpowers en OpenCode.
- Verificar que OpenCode lee las skills de \`.claude/skills/\` (si no, enlazar/copiar a su ruta).
- Verificar que Orca y Superpowers no choquen con los worktrees.
- Registrar en el AI log."

issue "Proteger main y configurar secretos del repo" "human,area:devops,fase:1" \
"Después del primer CI en verde:
\`\`\`
gh api -X PUT repos/{owner}/{repo}/branches/main/protection --input - <<'JSON'
{\"required_status_checks\":{\"strict\":true,\"contexts\":[\"check\",\"datos-privados\"]},\"enforce_admins\":false,\"required_pull_request_reviews\":null,\"restrictions\":null}
JSON
gh secret set OPENROUTER_API_KEY
\`\`\`
Contextos obligatorios: check (ci.yml) y datos-privados (security.yml). Sin exigir aprobaciones: ver CONTEXTO_PROYECTO §10."

# ---------- Fase 2: Núcleo (días 2–3) ----------
issue "Digitalizar la lista de precios real (PDF → JSON validado) con IA" "agent:claude,area:catalog,fase:2" \
"Rol: backend. Fuente privada: la lista de precios en PDF dentro de \$PRIVATE_DATA_DIR (fuera del repo).
- Esquema Zod del catálogo (products, price_grids, accessories, install_services, discount_groups) según specs/data-model.md.
- Extraer las ~21 tablas, papel, mallas, accesorios, servicios y descuentos a \$PRIVATE_DATA_DIR/catalog/*.json (**fuera del repo: el repo es público**).
- Crear en el repo data/catalog-demo/*.json con la MISMA estructura y valores ficticios [DEMO] (semilla de desarrollo y CI).
- Pruebas de datos (AC-14): esquema y monotonía en CI con el DEMO; comparación de 20 celdas reales contra el PDF solo en local (skip sin PRIVATE_DATA_DIR). Reportar (no corregir) anomalías de la lista.
- Nunca pegar valores reales en el PR, el issue ni el AI log.
- Registrar en el AI log cuánto tiempo ahorró la IA vs. transcribir a mano."

issue "Motor de precios: tablas ancho × alto, precio por m² y precios fijos (AC-01, AC-02, AC-03, AC-07, AC-08)" "agent:claude,area:pricing,fase:2" \
"Rol: backend. BR-02, BR-03, BR-04. Función pura, TDD con la skill decoratti-pricing, catálogo fixture. Cobertura ≥ 95 %."

issue "Motor de precios: descuento estándar, descuento adicional con tope, accesorios e instalación (AC-04, AC-05, AC-06, AC-09)" "agent:claude,area:pricing,fase:2" \
"Rol: backend. BR-05, BR-06, BR-07. El tope de descuento es la regla de negocio estrella: pruebas en el borde exacto."

issue "Motor de precios: totales de la cotización — zona, visitas, ITBMS (AC-10, AC-11)" "agent:claude,area:pricing,fase:2" \
"Rol: backend. BR-08, BR-09, BR-10. Casos de ITBMS en AC-10 (100.00 → 7.00; 123.45 → 8.64; 50.50 → 3.54 [DEMO]); los reales solo en local desde \$PRIVATE_DATA_DIR."

issue "Pruebas de propiedades del motor de precios (AC-12)" "agent:opencode,area:qa,fase:2" \
"Rol: qa. fast-check: total ≥ 0, monotonía en ancho/alto, descuento efectivo ≤ máximo, determinismo. Skill decoratti-pricing."

issue "Casos dorados con cotizaciones reales recalculadas (AC-13)" "human,agent:claude,area:qa,fase:2,blocked" \
"Bloqueado por P-17. Jorge obtiene de la dueña cómo calculó 2–3 cotizaciones; Claude crea la suite real en \$PRIVATE_DATA_DIR/golden/ (local) y una versión equivalente con el catálogo DEMO en tests/golden/ (CI)."

issue "Catálogo: esquema Drizzle, repositorio e importador de la lista digitalizada (AC-14)" "agent:claude,area:catalog,fase:2" \
"Rol: backend. Tablas de specs/data-model.md, importador idempotente: bun run db:seed carga data/catalog-demo/ y bun run catalog:import carga \$PRIVATE_DATA_DIR/catalog/ (producción). Desactivar en lugar de borrar."

issue "Autenticación con sesión y roles admin/staff (AC-17, AC-22)" "agent:claude,area:auth,fase:2" \
"Rol: backend. Login con contraseña (hash con Bun.password), cookie de sesión segura, middleware de rol. Usuario admin inicial desde variables de entorno."

# ---------- Fase 3: Web (día 4) ----------
issue "Layout base responsivo y dirección de diseño (Impeccable init)" "agent:opencode,area:ui,fase:3" \
"Rol: frontend. /impeccable init → PRODUCT.md, /impeccable document → DESIGN.md. htmx, móvil primero (390×844). Navegación: Cotizaciones, Nueva, Catálogo."

issue "Vistas de administración del catálogo: editar precios/celdas, ajuste masivo ±X %, descuentos (AC-15, AC-16)" "agent:opencode,area:ui,fase:3" \
"Rol: frontend (el endpoint de ajuste masivo lo hace backend si hace falta). Editar un precio en < 1 min desde el teléfono. Solo admin. /impeccable critique antes del PR."

issue "Cotizaciones: borrador, congelado de precios, estados, vigencia y numeración correlativa (AC-18 a AC-21)" "agent:claude,area:quotes,fase:3" \
"Rol: backend. BR-11, BR-12, BR-13. Transacción cotización + líneas + número (inicial 3056 configurable), price_snapshot, vencimiento automático."

issue "Vistas de cotización e historial: líneas, descuento adicional con tope, estados (AC-22)" "agent:opencode,area:ui,fase:3" \
"Rol: frontend. Crear/editar borrador, recalcular con htmx, mostrar el descuento máximo permitido por línea, cambiar estado, historial filtrable."

# ---------- Fase 4: IA (día 5) ----------
issue "Módulo IA: texto libre → líneas validadas con Zod (AC-23 a AC-26)" "agent:claude,area:ai,fase:4" \
"Rol: backend. Skill llm-extraction. Cliente OpenRouter, prompt versionado con el catálogo sin precios, cliente falso para pruebas, descarte de precios/descuentos, reintento único."

issue "UI de extracción: texto → líneas propuestas con datos faltantes marcados" "agent:opencode,area:ui,fase:4" \
"Rol: frontend. Mostrar flags missing/uncertain, elegir producto/línea cuando sea ambiguo, corregir y aprobar. Carga manual si la IA falla."

issue "Evals de IA: 20 casos realistas y comparación de modelos" "agent:claude,area:qa,fase:4" \
"Rol: qa. scripts/evals/run.ts, tests/evals/cases.json, workflow ai-evals.yml. Resultados al AI log."

# ---------- Fase 5: PDF y despliegue (día 6) ----------
issue "Generador de PDF con el formato de sus cotizaciones (AC-27)" "agent:claude,area:pdf,fase:5" \
"Rol: backend. Decidir Typst CLI vs. librería JS (ADR). Encabezado, columnas (con descuento si aplica), vigencia y términos reales (BR-14, D-13). Logo como placeholder hasta P-08."

issue "Dockerfile y despliegue en Render" "agent:opencode,area:devops,fase:5" \
"Rol: devops. Deploy automático de main tras CI, Postgres administrado, migraciones al arrancar; el catálogo real se importa una vez desde la PC de Jorge con DATABASE_URL de producción (nunca se sube al repo), variables de entorno en README."

issue "Pruebas E2E con Playwright en teléfono y PC (AC-28)" "agent:opencode,area:qa,fase:5" \
"Rol: qa. 3–4 flujos críticos con LLM falso (LLM_MODE=fake). Activa e2e.yml."

# ---------- Fase 6: Feedback (día 7) ----------
issue "Prueba con la dueña: cotización cronometrada en visita real o simulada (AC-29)" "human,area:qa,fase:6" \
"Medir tiempo, comparar el resultado con cómo lo habría cotizado ella, anotar fricciones, crear issues de mejora. Capturas y video para la presentación."

# ---------- Fase 7: MCP y Telegram (días 8–9) ----------
issue "Servidor MCP del núcleo del cotizador (AC-30)" "agent:claude,area:mcp,fase:7" \
"Rol: backend. Skill mcp-tool. Herramientas de specs/api.md; el módulo IA las usa vía cliente MCP."

issue "Bot de Telegram para crear cotizaciones (AC-31)" "agent:claude,area:telegram,fase:7" \
"Rol: backend. grammY, adaptador delgado sobre IA + MCP. Solo usuarios autorizados. Solo si la fase 5 está completa."

# ---------- Fase 8: Cierre (día 10) ----------
issue "Documentación final: diagrama de arquitectura final, README, CHANGELOG, resumen del AI log" "agent:opencode,human,area:docs,fase:8" \
"Rol: docs. Diagrama final (drawio + PNG) comparado con el original, métricas del AI log, checklist de entregables de CONTEXTO_PROYECTO §2."

issue "Presentación: 5 láminas + demo + ensayo de 4 minutos" "human,area:docs,fase:8" \
"Según CONTEXTO_PROYECTO §7. Ensayar con cronómetro. Entregar en Teams antes del 16/12 a las 5:30 PM."

echo "Listo."
