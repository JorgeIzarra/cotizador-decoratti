# AI Development Log

> Registro de cómo se usó la IA en cada fase. Lo mantienen los agentes (skill `ai-dev-log`) y lo revisa Jorge.
> Una entrada por tarea/issue. Las métricas alimentan la lámina 5 de la presentación.

## Resumen (actualizar al cierre)
| Métrica | Valor |
|---|---|
| Issues cerrados por Claude Code / OpenCode / Copilot / humano | – / – / – / – |
| PRs con revisión cruzada | – |
| PRs con segunda revisión de Copilot | – |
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

### 2026-12-05 — #5 Scaffolding Bun + Hono + TypeScript estricto
- **Agente / modelo:** opencode / deepseek-v4.1-flash-free, rol devops
- **Fase:** desarrollo
- **Qué se pidió:** crear el proyecto Bun + Hono con TypeScript estricto, Biome, `bun test`, la estructura `src/{domain,db,web,api,ai,mcp,pdf}`, `tests/` y `GET /health`, con el CI en verde.
- **Qué produjo:** scaffolding completo: `package.json` con scripts (`dev`, `lint`, `typecheck`, `test`, `check`, `db:migrate`, `db:seed`), `tsconfig.json` strict, `biome.json` (lint y formato para `.ts` y `.tsx`), `bun.lock`, `src/app.ts`, `src/index.ts`, `src/api/health.ts`, carpetas de `src/` y `tests/health.test.ts` (1 prueba, 2 expectativas).
- **Skills / MCP usados:** git-agent-workflow, spec-first, ai-dev-log; sin MCP.
- **Problemas de la IA:** Biome 2 intentó formatear también los `.md` (27 errores); se acotó `files.includes` a `src/`, `tests/` y los JSON de configuración. La revisión cruzada detectó que las futuras vistas `.tsx` quedaban fuera del lint; corregido con `src/**/*.{ts,tsx}` y `tests/**/*.{ts,tsx}`.
- **Intervención humana:** pendiente de revisión.
- **Tiempo aprox.:** 25 minutos

### 2026-12-05 — #32 Incorporar Copilot como tercer agente
- **Agente / modelo:** claude-code / claude-opus-5-5, rol planner
- **Fase:** requerimientos
- **Qué se pidió:** sumar GitHub Copilot CLI al equipo con un rol definido y documentado.
- **Qué produjo:** rol Reviewer 2 + QA de apoyo en AGENTS.md, CONTEXTO_PROYECTO.md (D-30, §4, §5, §12), CLAUDE.md, skills git-agent-workflow y ai-dev-log, plantilla de PR y README; etiqueta `agent:copilot`.
- **Skills / MCP usados:** git-agent-workflow, spec-first, orchestration (Orca)
- **Problemas de la IA:** ninguno
- **Intervención humana:** Jorge decidió incorporar Copilot; pendiente de revisión
- **Tiempo aprox.:** 10 minutos

### 2026-12-05 — #35 Setup de worktrees de Orca
- **Agente / modelo:** claude-code / claude-opus-5-5, rol devops
- **Fase:** desarrollo
- **Qué se pidió:** que cada worktree de Orca reciba el `.env` sin subirlo al repo, para que los agentes trabajen en paralelo.
- **Qué produjo:** `orca.yaml` (`scripts.setup`) y `scripts/setup-worktree.ts`; probado con un worktree desechable (copia y no sobrescribe).
- **Skills / MCP usados:** git-agent-workflow, orchestration (Orca)
- **Problemas de la IA:** ninguno
- **Intervención humana:** Jorge pidió registrar el repo en Orca; pendiente de revisión
- **Tiempo aprox.:** 15 minutos

### 2026-12-05 — #37 Merge commits en lugar de squash
- **Agente / modelo:** claude-code / claude-opus-5-5, rol planner
- **Fase:** requerimientos
- **Qué se pidió:** dejar de usar squash merge para conservar los commits por agente.
- **Qué produjo:** repo configurado solo con merge commits y sin borrado automático de ramas; CONTEXTO_PROYECTO.md §5/§12 y skill git-agent-workflow actualizados.
- **Skills / MCP usados:** git-agent-workflow, spec-first
- **Problemas de la IA:** la planificación original indicaba squash merge; lo detectó Claude en claude.ai al repasar los criterios de evaluación.
- **Intervención humana:** Jorge trajo la recomendación; pendiente de revisión
- **Tiempo aprox.:** 5 minutos

### 2026-12-05 — #10 Motor de precios: tablas, m² y fijos
- **Agente / modelo:** claude-code / claude-opus-5-5, rol backend
- **Fase:** desarrollo
- **Qué se pidió:** motor puro con los modelos `grid` (tabla ancho × alto), `per_m2` (área mínima, m² con 2 decimales) y `fixed`, con TDD y catálogo fixture [DEMO].
- **Qué produjo:** `src/domain/pricing/` (`gridListPrice`, `perM2Price`, `fixedPrice`, `roundHalfUp`, `PricingError`, tipos del catálogo), `tests/fixtures/catalog.ts` [DEMO] y `tests/pricing/engine.test.ts` (46 casos al cierre: 31 `test` + 15 de `test.each`; AC-01, AC-02, AC-03, AC-07, AC-08, bordes y medidas inválidas), migración `0002` y 2 pruebas de integración en `tests/db.integration.test.ts`. Cobertura de `src/domain/pricing/index.ts`: 100 %. Commits separados rojo → verde.
- **Skills / MCP usados:** decoratti-pricing, git-agent-workflow, spec-first, ai-dev-log, superpowers:test-driven-development, superpowers:verification-before-completion, orchestration (Orca)
- **Problemas de la IA:** la primera versión de la prueba de dos vías (AC-08) sumaba los precios dentro de la propia prueba, así que no probaba código del motor; la revisión previa (advisor) lo detectó y quedó como prueba parcial del cargo fijo. El commit rojo no pasó por Biome (faltaba `bun install` en el worktree); se formateó en el commit verde.
- **Revisión (copilot):** el motor aceptaba medidas en 0, negativas, decimales o NaN (tomaba la primera columna o el área mínima en silencio). Se corrigió con TDD: 15 pruebas rojas y luego `INVALID_MEASURE` (agregado a BR-02 y api.md).
- **Respuestas de la dueña (Jorge):** mallas con mínimo 4 m², piezas de una línea de m² que suman áreas y toldos en cm contra tabla en metros. Spec primero (D-06, D-11, BR-02, BR-03, AC-07, P-25 nuevo), luego 10 pruebas rojas y el código. El cambio rompía el ejemplo de AC-07 (malla de 2.35 m² ahora se cobra 4.00 m²) y la comparación `metros × 100` en float (2.55 × 100 = 254.99…), atrapada con una prueba.
- **Corrección (Jorge):** la solución con `round(m × 100)` seguía usando float en medidas, algo que AGENTS.md prohíbe. Ahora las tablas de toldos se guardan en cm enteros (`unit: "cm"`) y se compara solo con enteros. Además, los productos `fixed` no tenían campo de precio: se agregó `list_price_cents` a data-model y al motor (la columna Drizzle queda para un issue siguiente, PR #40).
- **Merge con #6 (PR #40):** conflictos en CHANGELOG, ai-log y data-model resueltos conservando ambos lados. Migración `0002` generada por drizzle-kit (`list_price_cents` y `unit inch|cm`), con 2 pruebas de integración rojas contra la BD real antes del esquema. El permiso para editar `.env` fue denegado; Jorge copió el `.env` correcto.
- **Intervención humana:** Jorge trajo las respuestas de la dueña; pendiente de revisión
- **Tiempo aprox.:** 60 minutos

### 2026-12-05 — #6 PostgreSQL local + Drizzle + migración inicial
- **Agente / modelo:** claude-code / claude-opus-5-5, rol backend
- **Fase:** desarrollo
- **Qué se pidió:** PostgreSQL 16 en Docker, Drizzle, esquema según `specs/data-model.md` con CHECK y FK, primera migración, `db:migrate`/`db:seed` reales, prueba de integración y `GET /health` con estado de la BD.
- **Qué produjo:** `docker-compose.yml`, `drizzle.config.ts`, `src/db/{schema,client,migrate,seed}.ts`, `drizzle/0000_initial.sql`, `tests/db.integration.test.ts` (7 pruebas: tablas, CHECK, unique, FK y cascada) y `/health` con `db: up | down | unknown`. Driver nativo `Bun.SQL` (sin dependencia de driver extra).
- **Skills / MCP usados:** git-agent-workflow, spec-first, ai-dev-log, Superpowers TDD; orchestration (Orca).
- **Problemas de la IA:** `expect(...).rejects` de `bun test` se cuelga con errores de `Bun.SQL` (Bun 1.3.11); se reemplazó por un helper con try/catch que además verifica el nombre del constraint. Localmente un PostgreSQL nativo ocupaba el puerto 5432 y respondía en vez del contenedor; se hizo configurable `DB_PORT`.
- **Intervención humana:** Jorge confirmó que Docker estaba activo; pendiente de revisión.
- **Tiempo aprox.:** 45 minutos
- **Revisiones del PR #56 atendidas** (claude/review aprobada; la segunda pidió cambios): el token incluye producto, `bp` y el nº de cambios registrados (antes, una vista previa de +5 % permitía aplicar +100 % con el mismo token); `parseMoney` solo acepta comas de miles bien formadas ("45,50" se guardaba como 4550.00); auditoría del ajuste con los precios de antes; aviso de tablas derivadas en la vista previa; grupo con `FOR UPDATE` y valores conservados; aviso de `catalog:import`; pruebas de staff en GET y vista previa, recargo fuera de rango y 404 de grupo. TDD: 8 pruebas nuevas y otra ampliada (rojo y luego verde). ~20 minutos.
- **Ronda de revisión (OpenCode, Codex, Copilot):** BD de prueba con nombre único y borrado solo si la creó la prueba; CHECK `>= 0` en todos los montos (migración `0001` nueva en vez de editar la `0000`); `/health` con chequeo inyectable y prueba de `down`; seed con `next_quote_number` = 3056. La nueva prueba del seed **destapó un bug real que ningún revisor vio**: Drizzle + `Bun.SQL` guardaba los `jsonb` doblemente codificados (`"700"` como string); se corrigió con un tipo `jsonb` propio. ~30 minutos.

### 2026-12-05 — #21 Módulo IA: texto libre → líneas validadas
- **Agente / modelo:** claude-code / claude-opus-5-5, rol backend
- **Fase:** desarrollo
- **Qué se pidió:** convertir el texto libre de la dueña en `ExtractedLine[]` validadas con Zod (AC-23 a AC-26), con cliente OpenRouter, prompt versionado sin precios y `POST /api/extract`.
- **Qué produjo:** `src/ai/{schema,llm,extract,catalog}.ts`, `src/ai/prompts/extract.md` (v1), `src/api/extract.ts`; 27 pruebas nuevas (`tests/ai.extract.test.ts`, `tests/ai.openrouter.test.ts`, `tests/api.extract.test.ts`) con cliente LLM y `fetch` falsos y fixtures en `tests/fixtures/llm/`: ninguna sale a la red. Dependencia nueva: `zod` (stack D-25).
- **Skills / MCP usados:** llm-extraction, git-agent-workflow, spec-first, ai-dev-log, Superpowers TDD y verification-before-completion; orchestration (Orca); advisor para revisar el enfoque antes de escribir.
- **Problemas de la IA:** en la primera versión de las pruebas faltaba `await` en `expect(...).rejects` y `tsc` rechazó `res.json()` sin tipo; ambos se corrigieron antes del commit verde. El descarte de precios es por clave (Zod quita claves desconocidas): un monto escrito dentro de `notes` no se detecta, solo se prohíbe en el prompt.
- **Intervención humana:** pendiente de revisión. Pendientes: modelo de OpenRouter tras las evals (#23), `buscar_producto` real (#28; hoy el resolvedor por defecto es un catálogo vacío → todo `uncertain`), sesión en `/api/extract` (#16).
- **Tiempo aprox.:** 40 minutos

### 2026-12-05 — #16 Autenticación con sesión y roles
- **Agente / modelo:** claude-code / claude-sonnet-5-5, rol backend
- **Fase:** desarrollo
- **Qué se pidió:** login con contraseña, sesión en cookie segura, logout, guardias de sesión y de rol, admin inicial desde el entorno (AC-17, AC-22).
- **Qué produjo:** `src/api/auth.ts`, `src/web/auth/login.tsx`, `seedAdmin` en `src/db/seed.ts`, `createApp` en `src/app.ts`, reglas de sesión en `specs/api.md` y 17 pruebas en `tests/auth.test.ts`. Dependencia nueva: `zod` (ya en el stack). Sin migración (sesión en cookie firmada).
- **Skills / MCP usados:** git-agent-workflow, spec-first, ai-dev-log, Superpowers TDD; orchestration (Orca).
- **Problemas de la IA:** la regla `deny` sobre `.env.*` bloquea la lectura de `.env.example`; no se rodeó y el coordinador agregó las líneas. Docker se detuvo a mitad de la tarea (un fallo `Connection closed` en esa corrida y pruebas de BD saltadas); al volver, 31 pruebas pasan en local y en CI.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 40 minutos

### 2026-12-05 — #16 Correcciones de la revisión del PR #41
- **Agente / modelo:** claude-code / claude-sonnet-5-5, rol backend
- **Fase:** code review
- **Qué se pidió:** CSRF tras el proxy de Render, límite de intentos de login, 403 en HTML para rutas web, cuerpo ilegible → 401, `SESSION_SECRET` ≥ 32 y corregir IDs de AC; merge de `main` (#39).
- **Qué produjo:** `csrf({ origin })` desde `APP_ORIGIN`/`RENDER_EXTERNAL_URL`, contador en memoria por correo (429), página 403 y 5 pruebas nuevas; `bun run check` 84 pass con PostgreSQL local.
- **Skills / MCP usados:** git-agent-workflow, spec-first, ai-dev-log, Superpowers TDD; orchestration (Orca).
- **Problemas de la IA:** la primera versión del PR no tenía límite de intentos y su CSRF dependía de `Sec-Fetch-Site` tras un proxy TLS; lo marcó la revisión.
- **Revisión (claude-code/review):** con correcciones; puntos 1–6 atendidos, el 7 (revocación al cambiar contraseña, índice `lower(email)`) queda para después.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 25 minutos

- **Integración con #42 (módulo IA):** al hacer merge de `main`, `/api/extract` quedó montada detrás de `requireSession` (cierra el PENDIENTE del #42); la prueba AC-26 pasa a usar la ruta directamente porque la app ahora exige sesión.

### 2026-12-05 — #43 Módulo IA: AC-25 y AC-24 tras la revisión del PR #42
- **Agente / modelo:** claude-code / claude-opus-5-5, rol backend
- **Fase:** code review → desarrollo
- **Qué se pidió:** atender las observaciones de OpenCode al PR #42: montos dentro de `notes`, la excepción "usa 1" del prompt y el campo del flag de producto.
- **Qué produjo:** `src/ai/extract.ts` descarta `notes` que mencionen montos o palabras de precio/descuento (con flag `uncertain` en `notes`) e ignora los flags del LLM sobre el producto (el código pone uno solo en `productId`); prompt v2 sin suponer cantidad; `specs/api.md` documenta ambos. 12 pruebas nuevas y el fixture `ac25-precio-en-notes.json`.
- **Skills / MCP usados:** llm-extraction, git-agent-workflow, ai-dev-log, Superpowers TDD y verification-before-completion; orchestration (Orca).
- **Problemas de la IA:** al editar con un script de Python, `\b` dentro de un string normal se convirtió en un carácter de retroceso y el regex dejó de detectar palabras; lo atraparon las pruebas rojas. Una prueba propia era demasiado amplia (buscaba "descuento" y lo encontraba en el motivo del flag) y se ajustó a los montos de la nota.
- **Intervención humana:** Jorge fusionó el #42 con observaciones y abrió el #43; pendiente de revisión.
- **Tiempo aprox.:** 20 minutos
- **Segunda revisión (claude-code/review) atendida:** el `reason` de los flags del LLM se sanea; el regex ya no marca "blackout total", "off white" ni "cubrir el total de la ventana" (`total`/`off` exigen un número) y detecta "a 45 c/u", "dcto 10", "USD45", "B/45", "gratis la instalación" y "cobrarle 45"; `productQuery`/`room`/`fabric`/`motorHint` con montos se marcan sin borrarse; comentario `shortcut:` de lista negra; las pruebas del flag de producto llevan "#43" en lugar de AC-24. 21 pruebas nuevas. ~15 minutos.

### 2026-12-06 — #45 Merges ejecutados por el coordinador
- **Agente / modelo:** claude-code / claude-opus-5-5, rol planner
- **Fase:** requerimientos
- **Qué se pidió:** que el coordinador pueda ejecutar los merges, a pedido de Jorge, sin ocultar que lo hace.
- **Qué produjo:** regla en AGENTS.md, skill git-agent-workflow y CONTEXTO_PROYECTO.md (§4, §5, §10, §12): Jorge decide cada merge y lo ejecuta él o el coordinador a su pedido (`gh pr merge --merge --body ...`); dos revisiones con veredicto explícito por PR. La revisión cruzada de OpenCode detectó incoherencias entre los tres documentos; se unificó la regla en la skill.
- **Skills / MCP usados:** git-agent-workflow, spec-first
- **Problemas de la IA:** ninguno. Jorge preguntó si los merges podían aparecer como manuales; Claude lo desaconsejó por transparencia y propuso esta alternativa.
- **Intervención humana:** decisión de Jorge (opción 1); pendiente de revisión
- **Tiempo aprox.:** 5 minutos

### 2026-12-06 — #17 Layout base responsivo y dirección de diseño (relevo OpenCode → Claude)
- **Agente / modelo:** opencode / deepseek-v4.1-flash-free y claude-code / claude-opus-5-5, rol frontend
- **Fase:** desarrollo
- **Qué se pidió:** layout JSX de Hono + htmx móvil primero (390×844), navegación Cotizaciones / Nueva / Catálogo, páginas vacías, pruebas por ruta, `/impeccable init` (PRODUCT.md) y `/impeccable document` (DESIGN.md).
- **Qué produjo:** OpenCode: `PRODUCT.md`, `DESIGN.md`, `src/web/{layout,routes,components,icons}.tsx`, `src/web/pages/*`, `public/assets/{app.css,favicon.svg}`, AC-33 y `tests/web/layout.test.ts` (4 pruebas). Claude: merge de `main` (#6, #10, #21) resolviendo `src/app.ts` con ambas rutas, `theme-color` en hex, capturas 390×844 de las 3 rutas y crítica de Impeccable (27/40, detector sin hallazgos) en `.impeccable/critique/`.
- **Relevo:** OpenCode se quedó sin tokens con el trabajo hecho pero sin commitear. Claude lo commiteó tal cual con la autoría de OpenCode (commit propio con sus trailers) y siguió desde ahí, para que el historial muestre qué hizo cada agente.
- **Skills / MCP usados:** impeccable (init, document, critique), git-agent-workflow, spec-first, ai-dev-log, superpowers:verification-before-completion; orchestration (Orca).
- **Problemas de la IA:** la captura de OpenCode salía recortada a la derecha; no era un bug del CSS sino el ancho mínimo de ventana de Chrome headless en Windows (la página se pintaba a ~500 px). Se rehízo dentro de un iframe de 390 px. Pendientes de la crítica: 404 fuera del shell, "Nueva" activa poco distinguible, htmx servido desde unpkg y sesión en las rutas web cuando llegue la auth (#16).
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 30 minutos (Claude)
- **Merge con la auth (#16, PR #41):** `src/app.ts` quedó como `createApp` de `main` con las rutas web montadas después de `extract`. Con eso fallaban AC-33 (el CSS quedaba detrás de la sesión) y 2 pruebas de auth que esperaban 404 en `/` y `/catalog` porque las rutas aún no existían. TDD: prueba roja de `/assets/*` sin sesión, luego `/assets/*` en las rutas públicas de `requireSession`. Las pruebas de layout entran con una cookie firmada y una BD falsa (corren sin PostgreSQL) y comprueban que sin sesión redirigen a `/login`. La página de login con el Layout queda en #48. Localmente `localhost` resolvía a otro proceso en `[::1]:5433`, así que las pruebas con BD se corrieron con `127.0.0.1`. ~25 minutos.

### 2026-12-06 — #15 Catálogo: importador y lectura (AC-14)
- **Agente / modelo:** claude-code / claude-opus-5-5, rol backend
- **Fase:** desarrollo
- **Qué se pidió:** esquema, repositorio e importador idempotente del catálogo: `db:seed` carga `data/catalog-demo/` y `catalog:import` carga `$PRIVATE_DATA_DIR/catalog/`; desactivar en lugar de borrar.
- **Qué produjo:** el esquema ya existía (#6), así que no hubo migración. Formato JSON documentado en `specs/data-model.md`; `src/db/catalog.ts` (`parseCatalog`, `readCatalogDir`, `importCatalog`, `loadCatalog`, ids UUIDv5 por `key`); catálogo [DEMO] en 2 archivos; `seedDemo` lo carga solo si no hay productos. 19 pruebas nuevas (14 de validación, 5 de integración con BD) y 2 del catálogo real que se saltan sin `PRIVATE_DATA_DIR/catalog/`.
- **Skills / MCP usados:** git-agent-workflow, spec-first, ai-dev-log, Superpowers TDD y verification-before-completion; advisor; orchestration (Orca).
- **Problemas de la IA:** el primer plan cargaba el DEMO en cada `db:seed` desactivando lo que faltaba: en producción habría apagado el catálogo real. Lo marcó el advisor antes de escribir código y quedó cubierto por una prueba. También se descartó aceptar tablas en metros (floats) en el JSON: los toldos se digitalizan ya en cm enteros (D-11).
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 40 minutos
- **Revisión cruzada (claude/review, requiere cambios) atendida:** bloqueos: un catálogo sin productos apagaba todo (`notInArray` con lista vacía es `true`) → ahora se rechaza; papel y mallas sin `minAreaCm2` cobraban de menos (BR-03) → obligatorio. Además: `db:seed` no carga el DEMO en producción ni con `PRIVATE_DATA_DIR`; tope de `integer` en montos; variantes heredan `active`; se borra la tabla de un producto que deja de ser `grid`; `updated_at` solo cambia si la tabla cambia; prueba de atomicidad (pasó desde el inicio: la transacción ya revertía); tipos `InstallService` e `installServiceCode` iguales a los del PR #51 y `loadCatalog` los llena. Nota en `data/catalog-demo/README.md`: valores ficticios. TDD: 9 pruebas rojas y luego verdes. ~25 minutos.

### 2026-12-06 — #48 Pulir el layout base
- **Agente / modelo:** claude-code / claude-opus-5-5, rol frontend (OpenCode ya no está disponible)
- **Fase:** desarrollo
- **Qué se pidió:** las observaciones de las revisiones del PR #47: 404 dentro del Layout, pestaña activa sin depender del color, htmx local, foco y anuncio con `hx-boost`, `serveStatic` con ruta absoluta, prueba del `integrity`; además (comentarios del issue) login/sin permiso en el shell y pruebas de `/assets` con prefijo codificado y staff → 403 sin BD.
- **Qué produjo:** `Layout` con `current` y `nav` opcionales, `src/web/pages/not-found.tsx` y `app.notFound` en `createApp`, `public/assets/{htmx.min.js,app.js}`, estilos `.field`/`.form-error`/`.visually-hidden` y subrayado de la sección activa, login y sin permiso con el shell, AC-33 ampliado y 8 pruebas nuevas en `tests/web/layout.test.ts`.
- **Skills / MCP usados:** git-agent-workflow, spec-first, ai-dev-log, superpowers (test-driven-development, verification-before-completion); orchestration (Orca).
- **Problemas de la IA:** ninguno relevante. El 404 va en `app.notFound` y no en `web.notFound` porque Hono no usa el `notFound` de una subapp montada con `route`. El hash SHA-384 de htmx descargado coincide con el SRI que ya usaba unpkg. El comportamiento de foco/anuncio en el navegador solo se verifica por presencia del script (no hay E2E aún).
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 30 minutos
- **Correcciones de las revisiones (PR #49):** la segunda revisión notó que con `hx-boost` htmx 2 no hace swap de 4xx (el 403 de staff en Catálogo y el 404 no se veían). TDD: `<meta name="htmx-config">` con `responseHandling` (204 sin swap, 2xx/3xx y 403/404 con swap, el resto error), `hx-preserve` en `#anuncio`, `htmx:historyRestore` para el botón atrás, traversal contra `package.json` real y 404 de `/mcp` y del shell bajo `/assets`. ~15 minutos.
### 2026-12-06 — #22 UI de extracción: texto → líneas propuestas con datos faltantes marcados
- **Agente / modelo:** claude-code / claude-opus-5-5, rol frontend (relevo de OpenCode, ya no disponible)
- **Fase:** desarrollo
- **Qué se pidió:** mostrar los flags `missing`/`uncertain` del módulo IA, corregir y aprobar las líneas, y carga manual si la IA falla, sin tocar el Layout (se pule en paralelo en #48).
- **Qué produjo:** AC-34 en `specs/acceptance-criteria.md`; `src/web/extract-view.tsx` (fragmentos htmx: extraer, agregar línea, aprobar con validación en el servidor), formulario en `src/web/pages/new-quote.tsx`, `public/assets/extract.css` enlazada desde la página (no toca `app.css`), `extractDeps` exportado para no crear un segundo cliente OpenRouter; 11 pruebas en `tests/web/extract-view.test.ts` con el LLM simulado (commit rojo y luego verde).
- **Decisiones:** los fragmentos responden 200 también en error porque htmx no muestra 4xx/5xx por defecto; "Aprobar" valida y confirma las líneas pero no guarda (no existe aún `POST /api/quotes`, #19/#20); el selector de producto ambiguo pasa al issue #53 (depende de #15 y #28) y mientras tanto el flag se muestra en el campo Producto, editable.
- **Skills / MCP usados:** git-agent-workflow, spec-first, ai-dev-log, Superpowers TDD y verification-before-completion; orchestration (Orca).
- **Problemas de la IA:** ninguno relevante; el worktree nuevo no tenía `node_modules` y las pruebas fallaban por `hono/utils/cookie` hasta correr `bun install`.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 30 minutos
- **Revisiones del PR #50 atendidas** (claude/review y la segunda revisión, ambas "requiere cambios"): los flags de la IA viajan en un hidden validado y se unen con los de la validación al reintentar (sus `missing` en campos ya validados se recalculan); `productId` se limpia al editar «Producto» y `specs/api.md` deja el `[[PENDIENTE]]` de re-resolverlo al guardar (#19/#20); topes de 50 líneas, cantidad, medidas y largo de textos; cualquier error de la extracción muestra la carga manual en vez de un 500; `aria-*` en el select de Categoría, líneas numeradas, `aria-label` por botón Quitar e indicador "Interpretando…"; borde `uncertain` más oscuro por contraste. Issue nuevo #53 para el selector de producto ambiguo. 16 pruebas nuevas (rojo y verde). ~25 minutos.

### 2026-12-06 — #11 Motor de precios: descuentos, accesorios e instalación
- **Agente / modelo:** claude-code / claude-opus-5-5, rol backend
- **Fase:** desarrollo
- **Qué se pidió:** descuento estándar por componente, descuento adicional por línea con tope del grupo, accesorios (cenefa por tramo, motor, dos vías) e instalación por servicio (AC-04, AC-05, AC-06, AC-09).
- **Qué produjo:** `netCents` y `priceLine` en `src/domain/pricing/index.ts` (orden de BR-07, desglose `components`, tope en enteros con el menor de los grupos de la línea), `InstallService` y los códigos de instalación del producto en `types.ts`, fixture [DEMO] con servicios, segundo tramo de cenefa, motor y perfil; 28 pruebas nuevas en `tests/pricing/line.test.ts` (tope exacto 1666 bp y 1667 → `DISCOUNT_ABOVE_MAX`, línea mixta con tope 1250). Cobertura 100 % en `src/domain/pricing/`. BR-04/BR-06/BR-07 documentan los nuevos errores y dos pendientes.
- **Skills / MCP usados:** decoratti-pricing, git-agent-workflow, ai-dev-log, Superpowers TDD y verification-before-completion; orchestration (Orca); advisor antes de implementar.
- **Problemas de la IA:** el primer borrador elegía el tramo de cenefa más pequeño cuando la línea no traía ancho (per_m2 o fijo); se agregó la validación y su prueba. El advisor señaló que per_m2 debe aplicar el estándar al precio por m² y no reutilizar el importe de lista de `perM2Price`.
- **Pendientes abiertos:** BR-07 aplica el descuento adicional al subtotal con servicios incluidos, mientras BR-05 dice que los servicios no llevan descuento (P-18); cenefa más ancha que el último tramo; instalación por pieza en rollers por volumen (cantidad en m²) y perfiles por metro lineal quedan fuera.
- **Revisión cruzada (claude/review, requiere cambios) y Codex atendidas:** bloqueo: un motor en una malla de 5.35 m² se multiplicaba por los m² (701.39); ahora los accesorios se validan por categoría, activo y precio fijo y per_m2 no los admite. Jorge decidió P-18: la instalación va a lista, sin descuento adicional (tope 1250 → 5010, total 40070). Codex (P1): instalación de rollers por volumen por pieza. Además `MOTOR_REQUIRED`, `quantity` ≠ 1 en per_m2 rechazada y un piso en centavos para que el doble redondeo no pase el máximo (ejemplo [DEMO] 25.66 con 1111 bp: 20.52 → 20.53; barrido de 10 000 listas). TDD: 14 pruebas rojas y luego verdes. ~20 minutos.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 25 minutos
- **Integración con #51:** merge de `main` (fixture y tipos de #51 como fuente) y prueba de integración `loadCatalog(db)` → `priceLine` con el DEMO: roller motorizado con motor e instalación (2 piezas, total [DEMO] 312.00). Pasó al primer intento porque ambas piezas ya existían; se comprobó que falla si `loadCatalog` no devuelve los servicios de instalación. ~10 minutos.

### 2026-12-06 — #12 Motor de precios: totales de la cotización
- **Agente / modelo:** claude-code / claude-opus-5-5, rol backend
- **Fase:** desarrollo
- **Qué se pidió:** totales de la cotización con recargo de zona, visitas extra e ITBMS (AC-10, AC-11), como función pura que usará #19.
- **Qué produjo:** `itbmsCents` y `quoteTotals` en `src/domain/pricing/index.ts` (orden de BR-08, recibe solo `totalCents` de cada línea para servir también con snapshots congelados), contrato en BR-08; 7 pruebas en `tests/pricing/totals.test.ts` (casos [DEMO] 100.00 → 7.00, 123.45 → 8.64, 50.50 → 3.54, zona una vez, 2 visitas extra, entradas inválidas). Cobertura 100 % en `src/domain/pricing/`.
- **Skills / MCP usados:** decoratti-pricing, git-agent-workflow, ai-dev-log, Superpowers TDD; orchestration (Orca).
- **Problemas de la IA:** Biome reformateó la prueba (formato), sin errores de lógica.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 15 minutos
- **Revisiones (claude/review y segunda revisión, aprobadas con observaciones):** el tipo `QuoteTotals` del motor chocaba con el de `specs/api.md` → `QuoteAmounts`; BR-08 citaba P-18 sin corresponder; topes int4 de `quotes` e `itbmsBp` ≤ 10 000; las pruebas de datos inválidos ahora comprueban que no son `PricingError` (contrato 4xx/500) y cubren `itbmsBp` 0 y 7.5 y `totalCents` 1.5; AC-10/AC-11 en 🟨 hasta #19. TDD: 2 pruebas rojas y luego verdes. ~10 minutos.

### 2026-12-06 — #19 Cotizaciones: borrador, congelado de precios, estados, vigencia y numeración
- **Agente / modelo:** claude-code / claude-opus-5-5, rol backend
- **Fase:** desarrollo
- **Qué se pidió:** borrador con número correlativo seguro ante concurrencia, congelado de precios, estados, vigencia y re-cotización (AC-18 a AC-21), con el servidor recalculando todo y re-resolviendo `productId` (PENDIENTE de #22); totales de #12 conectados cuando #54 entró en `main`.
- **Qué produjo:** `src/domain/quotes.ts` (transiciones, vigencia, fecha de Panamá), `src/db/quotes.ts` (servicio: Zod estricto, `loadCatalog` + `priceLine`, número con `UPDATE … RETURNING` sobre `settings` en la transacción, vencimiento perezoso, compare-and-set de estados, `quoteTotals` con zona y ajustes de la BD), `src/api/quotes.ts` (rutas JSON), specs BR-11/BR-13/api.md/data-model; 19 pruebas (4 unitarias, 15 con BD real y la API).
- **Skills / MCP usados:** git-agent-workflow, decoratti-pricing, spec-first, ai-dev-log, Superpowers TDD y verification-before-completion; orchestration (Orca); advisor antes de implementar y antes del PR.
- **Problemas de la IA:** el advisor detectó que re-cotizar compartía la fila del cliente, así que editar el nuevo borrador cambiaba el cliente de la cotización final; se corrigió copiando el cliente (rojo → verde). Para comprobar que AC-21 no era vacía se cambió el número por un `SELECT` + `UPDATE` sin bloqueo: la prueba falló por la restricción única y se revirtió.
- **Entorno:** con el `.env` del worktree (`localhost`) Bun resuelve `::1` y las pruebas de BD se **saltan en silencio**; se corrió con `DATABASE_URL=…@127.0.0.1:5433/…`.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 60 minutos
- **Segunda revisión del PR #57 atendida** (y el P2 de Codex, mismo hallazgo): `PATCH` de cliente ya no borra en silencio los campos omitidos (omitido = se conserva, `null` = se borra); historial con `limit` (1–200) y migración `0003_quotes_due_index` con índice parcial para `expireDue`; `validUntil` en `PATCH` no antes de hoy (Panamá); re-cotizar copia solo nombre, teléfono, dirección y RUC; `beforeAll` con 30 s; dos `[[PENDIENTE]]` en api.md (permisos por rol/propietario y re-cotizar dos veces). TDD: rojo y luego verde. ~20 minutos.
- **Revisión cruzada del PR #57 (claude/review, requiere cambios) atendida:** entradas válidas para Zod que desbordaban `int4` (línea per_m2 de 1000 × 2000 × 2000 cm, o la suma de varias) daban 500; ahora 422 `AMOUNT_OUT_OF_RANGE` sin consumir número. `updateQuote` calculaba zona, visitas y totales con la lectura previa al `FOR UPDATE`: la prueba con dos `PATCH` simultáneos (zona y líneas) lo reprodujo al primer intento; ahora todo se lee con la fila bloqueada. Además prueba con `staff` y prueba `AC-22:` de lista y filtro. TDD: rojo y luego verde. ~20 minutos.

### 2026-12-06 — #18 Administración del catálogo: celdas, precios, ajuste masivo ±X % y descuentos
- **Agente / modelo:** claude-code / claude-opus-5-5, rol frontend + backend (relevo de OpenCode, ya no disponible)
- **Fase:** desarrollo
- **Qué se pidió:** vistas de administración del catálogo solo para admin: editar precios y celdas, ajuste masivo ±X % con vista previa en una transacción y descuentos estándar/máximo (AC-15, AC-16, AC-17), con CSRF y montos en centavos.
- **Qué produjo:** rutas en `specs/api.md` y tabla `catalog_changes` en `specs/data-model.md` (spec primero); migración `0003_catalog_changes`; `adjustCents` en el motor; `src/web/catalog-admin.tsx` (lista, panel de producto, editor de una celda, precio/recargo, vista previa y aplicación del ajuste con token, grupos de descuento, últimos cambios con usuario y fecha) montado con la BD inyectada en `createApp`; `public/assets/catalog.css`. 4 pruebas unitarias y 11 de integración con BD real (commit rojo y luego verde).
- **Decisiones:** el ajuste se recalcula en el servidor dentro de la transacción (`FOR UPDATE`) y exige el `token` (huella de los precios) de la vista previa, así un doble toque no aplica dos veces; rango −90 % a +100 % provisional ([[PENDIENTE]] con la dueña); una tabla derivada solo edita su recargo; accesorios, servicios, zonas y ajustes generales quedan fuera de #18.
- **Skills / MCP usados:** git-agent-workflow, spec-first, ai-dev-log, Superpowers TDD y verification-before-completion, Impeccable `critique`; orchestration (Orca); advisor antes de implementar.
- **Problemas de la IA:** ninguno en el código; las pruebas con BD se saltaban en local porque `localhost` resolvía a IPv6 y Bun.SQL cerraba la conexión: se corrieron con `127.0.0.1` sin tocar `.env`. La crítica de Impeccable (detector) marcó un borde lateral en los avisos y exceso de rayas; se corrigieron, junto con celdas de 48 px y el editor de celda que ahora se desplaza a la vista.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 45 minutos

### 2026-12-06 — #13 Pruebas de propiedades del motor de precios (AC-12)
- **Agente / modelo:** claude-code / claude-opus-5-5, rol QA (relevo de OpenCode, ya no disponible)
- **Fase:** pruebas
- **Qué se pidió:** propiedades de `priceLine`: descuento efectivo ≤ máximo, montos ≥ 0, servicios sin descuento, monotonía en medidas e idempotencia; solo pruebas y specs.
- **Qué produjo:** `tests/pricing/properties.test.ts` (12 pruebas): propiedades con fast-check (devDependency del stack D-25; `fc.assert` con semilla fija y 500 casos, con shrinking y el contraejemplo en el mensaje) sobre el catálogo [DEMO] con grupos y precios aleatorios (estándar = máximo, 100 %, listas de 1–50 ¢, cantidades de 100–1000, accesorios aplicables, bordes de columna), búsqueda independiente en la tabla, entradas inválidas y dos pruebas de caracterización del redondeo con estándar = máximo. La primera versión usaba un generador propio (mulberry32) y se migró en la revisión. AC-12, BR-10, CONTEXTO P-18 y la regla 3c de AGENTS.md recogen la decisión de Jorge.
- **Hallazgo:** con estándar = máximo, el redondeo half-up del neto estándar (BR-06.1) deja la línea bajo lista × (1 − máximo) (lista [DEMO] 0.13 con 30 %/30 % → 0.09, 30.77 %). El primer texto decía «< ½ centavo por componente y pieza», que es falso en per_m2 (ver correcciones). El piso de BR-10 solo limita el adicional, así que el motor cumple el spec; queda a decisión de Jorge/la dueña. No se cambió la lógica.
- **Verificación:** las pruebas pasan al primer intento (el motor ya existía, sin fase roja real); se comprobó que fallan con mutaciones del motor: sin piso del adicional, adicional sobre la instalación, instalación con descuento, tope con `ceil` y una tabla no monótona.
- **Skills / MCP usados:** decoratti-pricing, git-agent-workflow, ai-dev-log, Superpowers verification-before-completion; orchestration (Orca).
- **Problemas de la IA:** el primer borrador buscaba el grupo de cada componente por su `standardBp` (ambiguo con grupos aleatorios iguales); se cambió a buscarlo por el id del producto o accesorio.
- **Revisiones del PR #55 atendidas** (claude/review «requiere cambios», segunda revisión y Codex P2): Jorge decidió aceptar el redondeo del neto estándar con estándar = máximo (el máximo limita solo el adicional; BR-10, CONTEXTO P-18), así que no se usa `test.failing` y se mantiene `Closes #13`. Se corrigió la cota: en per_m2 es ½ ¢ por m² y componente más ½ ¢ de la línea (caso [DEMO] malla 12.33/m², 100 m² → 0.10). Se migró a fast-check (devDependency del stack D-25; `fc.assert` con seed fija y 500 casos) para tener shrinking y el contraejemplo en el mensaje. Generador: estándar y máximo de 100 %, listas de 1–50 ¢, cantidades de 100–1000, otros accesorios aplicables y medidas en el borde de las columnas. Propiedades nuevas: búsqueda independiente en la tabla (detecta `>=` → `>` en la búsqueda, que la monotonía no veía) y entradas inválidas → `PricingError`. Mutaciones del motor revisadas de nuevo: todas fallan. ~35 minutos.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 25 minutos

### 2026-12-07 — #24 Generador de PDF con el formato de sus cotizaciones (AC-27)
- **Agente / modelo:** claude-code / claude-opus-5-5, rol backend (worker de Orca)
- **Fase:** desarrollo
- **Qué se pidió:** decidir Typst CLI vs. librería JS (ADR), generar el PDF con encabezado, cliente, número, fecha, vigencia, columna de descuento si aplica, totales y términos de D-13, y servirlo en `GET /quotes/:id/pdf`.
- **Qué produjo:** ADR-0004 (PDFKit: sin binario en la imagen Docker de #25 ni en CI), detalle de BR-14 y `company_header` en data-model (spec primero); `src/pdf/document.ts` (modelo puro con formatos "303,00 $" y "23 nov. 2026"), `src/pdf/render.ts` (PDFKit, A4, salto de página con encabezado de tabla repetido), `src/pdf/route.ts` montada en `createApp`; `company_header` [DEMO] en el seed, que lo toma de `$PRIVATE_DATA_DIR/company.json` si existe. 12 pruebas unitarias, 3 de integración con BD real y 1 de sesión (commits rojo → verde).
- **Decisiones:** se imprimen los montos congelados (nunca se recalcula); recargo por zona y visitas como filas propias para que el Total parcial cuadre con el subtotal; cantidad en m² para unidad `m2`; texto fuera de WinAnsi → `?`; descarga en cualquier estado, `Cache-Control: no-store`; logo como recuadro de reserva (P-08).
- **Skills / MCP usados:** git-agent-workflow, spec-first, ai-dev-log, Superpowers TDD y verification-before-completion; orchestration (Orca); advisor antes de implementar.
- **Problemas de la IA:** el ADR iba a ir en `docs/` como decía la tarea, pero los ADR viven en `specs/adr/`; `c.body` no aceptaba `Uint8Array<ArrayBufferLike>` con TS 7 (se tipó el render). Se revisó el PDF demo renderizado contra el formato de referencia (privado) antes de abrir el PR.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 50 minutos
- **Revisión cruzada del PR #59 (claude-subagent/review, requiere cambios) atendida:** los términos se medían sin `lineGap` ni títulos, así que con 9 líneas simples el término 5 quedaba solo en una página 2. La prueba lo reprodujo (rojo). Con la medición corregida, 9 líneas tampoco cabían y el bloque saltaba entero a la página 2, así que se redujo el espacio tras el Total General (40 → 28 pt). `TERMS` cubre todos los puntos de D-13 (prueba por frase), y el texto exacto puede venir de `company_header.terms` (privado, validado con Zod). La tela queda para #60. Minor: el directorio temporal de la prueba pasa a `os.tmpdir()`, el seed avisa en producción sin `company.json` y la tasa del ITBMS queda anotada como `shortcut:`. El intento de editar con Python vía stdin rompió los acentos (cp1252 en Windows); se pasó a Edit. ~30 minutos.

### 2026-12-07 — #20 Vistas de cotización e historial (AC-22)
- **Agente / modelo:** claude-code / claude-opus-5-5, rol frontend (worker de Orca)
- **Fase:** desarrollo
- **Qué se pidió:** crear/editar borrador, recalcular con htmx, mostrar el descuento máximo permitido por línea, cambiar estado e historial filtrable, reutilizando la API/BD de #19.
- **Qué produjo:** `src/web/quote-views.tsx` (`/` historial con filtro, `/quotes/:id` detalle y edición del borrador, `/quotes/:id/status`, `/quotes/new/save`), `QuotesPage` con lista y filtros, botón «Guardar borrador» en la aprobación de `extract-view`, `public/assets/quotes.css`; 9 pruebas de integración nuevas (AC-22 y flujos) y ajustes en `layout.test.ts` y `extract-view.test.ts`. El enlace «Descargar PDF» apunta a `/quotes/:id/pdf` sin implementarlo (#24).
- **Skills / MCP usados:** git-agent-workflow, ai-dev-log, Superpowers test-driven-development y verification-before-completion; orchestration (Orca).
- **Problemas de la IA:** dos expectativas de la prueba estaban mal calculadas a mano (el descuento adicional se aplicó también a la instalación, contra BR-07, y el historial muestra el total con ITBMS); el código estaba bien y se corrigió la prueba. `/quotes/:id` tapaba `/quotes/new`: se restringió el parámetro a UUID.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 60 minutos

### 2026-12-07 — #26 Pruebas E2E con Playwright en teléfono y PC (AC-28)
- **Agente / modelo:** opencode / deepseek-v4.1-flash-free, rol qa
- **Fase:** testing
- **Qué se pidió:** el flujo completo texto → revisar → aprobar → PDF en viewport de teléfono (390 × 844) y PC, con la IA simulada (sin OpenRouter), la BD del proyecto y el job E2E del CI.
- **Qué produjo:** `playwright.config.ts` (proyectos `telefono` y `pc`, webServer con `LLM_MODE=fake` y puerto 3100), `e2e/quote-flow.e2e.ts` (AC-28 y AC-33), `e2e/{credentials,seed,global-setup}.ts` (admin [DEMO] con credenciales generadas en `e2e/.auth/` y catálogo DEMO), `src/ai/fake.ts` + selección de deps en `src/api/extract.ts` (LLM falso y resolver DEMO), `@playwright/test` como devDependency del stack D-25, script `test:e2e`, `e2e.yml` activado y `.gitignore`/`tsconfig`/`biome` ajustados. 2 pruebas E2E × 2 proyectos, en verde en local.
- **Skills / MCP usados:** git-agent-workflow, ai-dev-log, spec-first (lectura de AC-28), Superpowers verification-before-completion; orchestration (Orca).
- **Problemas de la IA:** la primera aserción esperaba "Máximo 50 %" cuando el tope adicional del grupo es 16.66 % (BR-06.3); se corrigió la prueba, no el código. El login fallaba en local porque `SESSION_SECRET` está vacío en `.env`; el servidor E2E usa un secreto solo de pruebas cuando falta (en CI lo define el workflow). El historial chocaba con cotizaciones aceptadas de corridas anteriores; ahora la aserción se limita a la fila del cliente de la prueba. `spawnSync` con `shell` en Windows emitía una advertencia de Node; se quitó.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 90 minutos

### 2026-12-07 — #25 Dockerfile y despliegue en Render
- **Agente / modelo:** opencode / deepseek-v4.1-flash-free, rol devops (worker de Orca)
- **Fase:** deployment
- **Qué se pidió:** imagen Docker con Bun (sin bundle, ADR-0004), migraciones al arrancar, Blueprint de Render con PostgreSQL gratis, healthcheck `/health`, `.dockerignore` sin secretos ni datos privados, probar la imagen contra el Postgres local y documentar las variables.
- **Qué produjo:** `Dockerfile` multi-stage (Bun 1.3.11 slim, `bun install --production`, `USER bun`, healthcheck), `docker-entrypoint.sh` (reintenta `bun src/db/migrate.ts` y arranca con `exec bun src/index.ts`), `.dockerignore`, `render.yaml` (web Docker free, `autoDeployTrigger: checksPass`, PostgreSQL 16 free, `SESSION_SECRET` generada, `OPENROUTER_*` en el dashboard) y la sección «Despliegue en Render» del README. Sin cambios en el código de la app.
- **Verificación:** `bun run check` en verde (351 pruebas pasan, 2 se saltan); `docker build` y `docker run` contra el Postgres local (`host.docker.internal:5433`): migraciones aplicadas, `/health` → `{"ok":true,"db":"up"}`, `/login` y `/assets/app.css` → 200, y un PDF de prueba generado dentro del contenedor con `renderPdf` (2538 bytes, cabecera `%PDF-`). La imagen no contiene `.env`, `tests`, `docs` ni `data/`.
- **Skills / MCP usados:** git-agent-workflow, ai-dev-log, Superpowers verification-before-completion; orchestration (Orca).
- **Problemas de la IA:** la primera prueba local falló porque el `SESSION_SECRET` de ejemplo tenía 31 caracteres (el mínimo es 32); se corrigió el ejemplo del README. El plan gratuito de Render no admite pre-deploy (verificado en la documentación), por eso las migraciones van en el entrypoint.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 75 minutos

### 2026-12-07 al 2026-12-09 — Coordinación: tanda #20, #24, #25, #26 y primera puesta en producción
- **Agente / modelo:** claude-code / claude-opus-5-5, rol coordinador (Orca); workers claude-code y opencode / deepseek-v4.1-flash-free
- **Fase:** implementación, revisión y deployment
- **Qué se pidió:** lanzar la tanda siguiente a #19 (vistas y PDF), revisar y mergear con aprobación de Jorge, retomar OpenCode si tenía tokens, proteger main y guiar el despliegue en Render.
- **Qué produjo:** 4 workers en paralelo y 5 revisiones cruzadas por workers Claude separados; PRs #58 (#20), #59 (#24), #61 (#25) y #62 (#26) mergeados con merge commit tras el «aprobado» del revisor y de Jorge; issue #60 (tela por línea, BR-14) abierto desde un hallazgo de revisión; main protegido (checks obligatorios `check` y `datos-privados`, rama al día, sin force-push) y secreto `OPENROUTER_API_KEY` configurado (#8 cerrado); OpenCode retomado en su rol original (devops/qa) tras comprobar que respondía; app desplegada en Render con Blueprint, admin inicial y catálogo DEMO cargados desde la PC de Jorge.
- **Skills / MCP usados:** orchestration (Orca), Superpowers requesting-code-review y verification-before-completion, ponytail.
- **Errores de la IA atrapados por revisión:** #59: los términos se partían dejando una página 2 casi vacía y eran una paráfrasis de D-13 (requiere cambios → corregido con prueba de 1/5/8/9 líneas); #62: `LLM_MODE=fake` se activaba en producción (requiere cambios → el servidor no arranca con ese modo en producción). #58 y #61 aprobados a la primera, solo con hallazgos menores.
- **Problemas durante el despliegue:** `Read-Host -MaskInput` no existe en PowerShell 5.1 y mostró la contraseña del admin en pantalla (se cambió por `-AsSecureString` y se recomendó cambiar la contraseña); `db:seed` contra Render falló con `Connection closed` hasta agregar `?sslmode=require` (el revisor de #61 lo había anticipado); `node_modules` del checkout principal desactualizado (`Cannot find package 'zod'`, resuelto con `bun install`); con `PRIVATE_DATA_DIR` definido no se carga el catálogo DEMO, así que se importó a mano con `catalog:import data/catalog-demo` hasta tener el real (#9). Orca rechazó dos `worker_done` tras reiniciarse (`worker_identity_changed`): el coordinador verificó el trabajo en GitHub y cerró la tarea con `worker-abandon`. README actualizado con estos pasos.
- **Decisiones humanas:** Jorge aprobó cada merge; eligió proteger main sin aprobaciones obligatorias; dejó la personalidad visual para cuando la funcionalidad esté completa. `OPENROUTER_MODEL` provisional `anthropic/claude-haiku-5.5` hasta las evals (#23).
- **Intervención humana:** cuenta y Blueprint de Render, secreto de OpenRouter, seed de producción desde su PC.
- **Tiempo aprox.:** 2 sesiones

### 2026-12-07 — #26 Revisión cruzada del PR #62 (cambios pedidos)
- **Agente / modelo:** opencode / deepseek-v4.1-flash-free, rol qa
- **Fase:** testing
- **Qué se pidió:** atender la revisión de claude-code/review: guarda de `LLM_MODE=fake` en producción con prueba, BD E2E aislada, `permissions` en el workflow, `reuseExistingServer` false, aserción fuerte del total y selectores por rol/texto.
- **Qué produjo:** `assertLlmMode` en `src/app.ts` (llamada al arrancar en `src/index.ts`) y `tests/ai.fake.test.ts` (guarda + comportamiento de `fake.ts`); `e2e/config.ts` (`E2E_DATABASE_URL` o `decoratti_e2e`, nombre con "e2e"), `e2e/seed.ts` crea/migra/siembra la BD aislada, `e2e/global-setup.ts` y `playwright.config.ts` usan esa URL y no reutilizan servidores; `.github/workflows/e2e.yml` con `permissions: contents: read` y `E2E_DATABASE_URL`; E2E con `getByRole`/texto y totales [DEMO] exactos (`$62.27` y `$59.96`); `tests/e2e.config.test.ts`. Se hizo merge de `origin/main` (PR #61) antes del push y se conservaron las entradas de #25 y #26 en `CHANGELOG.md` y este log.
- **Skills / MCP usados:** git-agent-workflow, ai-dev-log, Superpowers verification-before-completion; orchestration (Orca).
- **Problemas de la IA:** Playwright corre con Node y no lee `.env`; se carga con `process.loadEnvFile()` (Node 20.12+) para que `bun run test:e2e` derive la BD aislada. La aserción fuerte del total usa los valores [DEMO] sembrados (con ITBMS) y fallará si cambia el catálogo DEMO, como pidió la revisión.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 45 minutos

### 2026-12-09 — #9 Digitalizar la lista de precios real (PDF → JSON validado)
- **Agente / modelo:** claude-code / claude-opus-5-5, rol backend (worker de Orca)
- **Fase:** implementación (datos)
- **Qué se pidió:** pasar la lista de precios real (PDF de 23 páginas) a `$PRIVATE_DATA_DIR/catalog/{base,products}.json` con la estructura del DEMO, importarla en la BD local, comprobar que el motor cotiza con ella, prueba local AC-14 con ≥ 20 celdas contra valores esperados guardados fuera del repo, y reportar (sin corregir) las anomalías de la lista.
- **Qué produjo:** scripts de extracción y armado **en la carpeta privada** (PyMuPDF: cada precio se asigna a su columna y fila por coordenadas; ninguna celda sin leer ni repetida); 45 productos (15 tablas propias, 3 Ripple Fold derivados de Hotelero, 12 rollers por volumen, 11 papeles, 4 mallas), 34 accesorios, 9 grupos de descuento y 8 servicios, que pasan la validación del importador. `catalog:import` en la BD local y cotización de prueba con el motor (tabla en pulgadas, toldo en cm, Ripple, m² bajo el mínimo, cenefa, motores, `MEASURE_NOT_AVAILABLE`, `DISCOUNT_ABOVE_MAX`). Prueba AC-14 en `tests/catalog/validate.test.ts` que lee los esperados de `$PRIVATE_DATA_DIR/golden/catalog-cells.json` (23 celdas + 7 precios sueltos, leídos a mano de las páginas renderizadas, no del JSON) y se salta sin datos privados; se comprobó que falla si se altera un valor. DEMO alineado: grupo `profiles` propio y rollers por volumen con instalación por pieza.
- **Skills / MCP usados:** git-agent-workflow, decoratti-pricing, ai-dev-log, Superpowers verification-before-completion; orchestration (Orca); advisor antes de modelar.
- **Problemas de la IA:** `pdftotext -layout` desordenaba columnas (descartado; se usaron coordenadas y se verificaron las páginas como imagen). La primera versión de la prueba convertía pulgadas a cm con techo y caía en la fila siguiente; se corrigió la prueba (piso), no el catálogo. Los bastones vienen con el descuento ya aplicado: el precio de lista se calcula dividiendo y se verifica que sea exacto al centavo.
- **Anomalías de la lista (reportadas a Jorge, sin corregir):** celdas que bajan respecto a su vecina en New York, Sheer Elegance Blackout y varias tablas de cortinas; una celda muy por encima de sus vecinas en Velo Liso Hotelero (y su Ripple); Ripple Fold impreso al dólar frente al derivado al centavo.
- **Intervención humana:** pendiente de revisión; Jorge carga el catálogo en Render.
- **Tiempo aprox.:** 2 horas, frente a una jornada estimada (≈ 4 400 celdas y ~70 precios sueltos) para transcribir y verificar a mano.

### 2026-12-09 — #60 Tela por línea en el detalle y el PDF
- **Agente / modelo:** claude-code / claude-opus-5-5, rol backend (worker de Orca)
- **Fase:** desarrollo
- **Qué se pidió:** guardar la tela/color de cada línea (BR-14, BR-15) y mostrarla en el detalle y en el PDF, pasando por la UI de aprobación y la API con validación estricta.
- **Qué produjo:** columna `quote_lines.fabric varchar(100)` (`drizzle/0005_quote_line_fabric.sql`); `fabric?` en el esquema Zod de líneas de `src/db/quotes.ts` (se guarda en la fila y en `price_snapshot.input`, sin entrar al motor); `src/web/quote-views.tsx` (guardar borrador y detalle), `src/web/extract-view.tsx` (líneas aprobadas) y `src/pdf/document.ts` ("Tela: …" tras las medidas). 5 pruebas nuevas o ampliadas, escritas primero en rojo (commit propio): repositorio (guardar, editar, re-cotizar, rechazo de >100, vacío, número y null), vista de guardado y detalle, aprobación y modelo del PDF. `bun run check` (361 pasan, 2 se saltan) y E2E (4) en verde.
- **Skills / MCP usados:** git-agent-workflow, ai-dev-log, Superpowers test-driven-development y verification-before-completion, ponytail; orchestration (Orca).
- **Problemas de la IA:** al editar una prueba con Python en Windows quedó con CRLF y Biome falló; se normalizó a LF. Drizzle generó un nombre aleatorio de migración; se renombró a `0005_quote_line_fabric` también en el journal.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 40 minutos

### 2026-12-11 — #53 Selector de producto ambiguo en la UI de extracción
- **Agente / modelo:** claude-code / claude-opus-5-5, rol ui (worker de Orca)
- **Fase:** desarrollo
- **Qué se pidió:** que la extracción devuelva los candidatos del `ProductResolver`, un selector accesible a 390 px para elegir uno (fija `productId` y quita el flag `uncertain`) y que el servidor vuelva a verificar el producto elegido contra el catálogo al guardar.
- **Qué produjo:** `candidates` en `extractLines` (`src/ai/extract.ts`, fuera del esquema JSON del LLM); `ProductChoice` en `src/web/extract-view.tsx` (un solo `name="productId"` por línea) y `checkProduct`, que al aprobar vuelve a resolver la línea sin producto o con producto dudoso; verificación de existencia y categoría en `/quotes/new/save` (`src/web/quote-views.tsx`); `fakeLlm` con un velo ambiguo; E2E nuevo y captura `docs/screenshots/53-selector-390x844.png`. Pruebas en rojo en un commit propio (unitarias, de vista e integración). `bun run check` y E2E (6) en verde salvo AC-16 de catálogo, que falla en local por desfase de reloj del contenedor Docker (ajeno al cambio).
- **Skills / MCP usados:** git-agent-workflow, ai-dev-log, Superpowers test-driven-development y verification-before-completion, ponytail; orchestration (Orca); advisor antes de implementar.
- **Problemas de la IA:** la primera captura por elemento pegó el encabezado fijo encima de la tarjeta; se rehízo como captura del viewport. Una aserción de prueba encontraba el `selected` del select de categoría; se acotó al select de producto.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 1 hora

### 2026-12-11 — #28 Servidor MCP del núcleo y resolver de catálogo en la extracción
- **Agente / modelo:** claude-code / claude-opus-5-5, rol backend (worker de Orca)
- **Fase:** desarrollo
- **Qué se pidió:** servidor MCP en `/mcp` (HTTP streamable, detrás de la sesión) con `buscar_producto`, `calcular_cotizacion`, `crear_borrador` y `listar_cotizaciones` reutilizando el dominio, y cambiar el resolver vacío de `/api/extract` por uno que lea el catálogo activo de la BD.
- **Qué produjo:** `dbResolver` en `src/ai/catalog.ts` (reutiliza `inMemoryResolver`) cableado en `src/api/extract.ts`; `src/mcp/server.ts` (servidor por petición con `WebStandardStreamableHTTPServerTransport`) y una herramienta por archivo en `src/mcp/tools/`; `previewQuote` en `src/db/quotes.ts` (totales sin guardar); `/mcp` montado en `createApp`. `tests/mcp.integration.test.ts` (8 pruebas, en rojo en un commit propio): resolver con productos inactivos, lista de herramientas, cada herramienta con casos válidos e inválidos, rechazo de `extraDiscountBp`/`unitPriceCents`/`manualPriceCents`, código de error del dominio y `/mcp` por HTTP con y sin sesión. Smoke test con el cliente MCP del SDK contra el servidor local (`bun src/index.ts`) en una BD desechable con el catálogo DEMO.
- **Skills / MCP usados:** mcp-tool, git-agent-workflow, ai-dev-log, Superpowers test-driven-development y verification-before-completion, ponytail; orchestration (Orca); advisor antes de diseñar.
- **Problemas de la IA:** el `.env` del worktree apunta a la BD del worktree #53 (puerto 5433): las pruebas crearon y borraron allí sus BD desechables y `db:migrate`/`db:seed` corrieron una vez contra su BD `decoratti` (sin migraciones nuevas en esta rama). La prueba AC-33 de layout esperaba 404 en `/mcp`; ahora la ruta existe y se dejó `/mcp/no-existe`. `catalog-admin.integration` (AC-16, `created_at` > ahora − 1 s) falla igual sin estos cambios; se midió el desfase de reloj BD↔host (−8 ms) y no lo explica; causa sin investigar.
- **Revisión (claude-code/coordinator):** pidió `obtener_pdf` (cerrar AC-30), solo `POST /mcp` (GET abría un stream SSE ocioso tras `initialize`), `INTERNAL` genérico para errores que no son del dominio (no filtrar mensajes de Postgres), prueba de 401 por HTTP, un error real del motor por `toolResult` y documentar que `crear_borrador` no acepta `extraVisits`. Se atendió con TDD (commit en rojo): `quotePdf` sale de `src/pdf/route.ts` y lo reusan la ruta y la herramienta; el `DELETE` sin `Origin` lo frena antes el middleware CSRF (403), la prueba manda `Origin`.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 2 horas

### 2026-12-11 — #23 Evals de IA: 20 casos y comparación de modelos
- **Agente / modelo:** claude-code / claude-opus-5-5, rol qa (worker de Orca)
- **Fase:** testing
- **Qué se pidió:** 20 pedidos realistas con la salida esperada por línea, un runner de evals contra el `extractLines` real vía OpenRouter, comparar 4 modelos y recomendar `OPENROUTER_MODEL` para producción.
- **Qué produjo:** `tests/evals/cases.json` (20 casos: varias líneas, cm/m/pulgadas, unidad ambigua, faltantes, ruido de dictado, 2 con precio o descuento [DEMO] a descartar); `scripts/evals/score.ts` (puntuador puro: categoría, cantidad, medidas ±2 cm, tela, ambiente, opciones, flags `missing`/`uncertain`, nº de líneas y precios descartados, con emparejamiento de líneas sin importar el orden); `scripts/evals/run.ts` (mismo cliente que producción; solo cambia el modelo y pide `usage` para medir costo); `tests/evals.score.test.ts` (11 pruebas, escritas primero en rojo); reporte completo en `docs/evals/2026-12-11.md`.
- **Resultados** (20 casos × 2 pasadas, temperatura 0, 2026-12-11):

  | Modelo | Total | Categoría | Cantidad | Medidas | Tela | Ambiente | Opciones | Flags missing | Flags uncertain | Precios descartados | Errores | p50 | p95 | Costo/pedido |
  |---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
  | `deepseek/deepseek-v4.1-flash` | **99.0 %** | 100 % | 96.2 % | 100 % | 100 % | 100 % | 100 % | 96.0 % | 100 % | 100 % | 0 | 2.0 s | 3.4 s | US$0.00031 |
  | `openai/gpt-6-luna` | 98.0 % | 100 % | 92.3 % | 100 % | 100 % | 100 % | 100 % | 92.0 % | 100 % | 100 % | 0 | 3.8 s | 5.3 s | US$0.00021 |
  | `google/gemini-2.5-flash-lite` | 97.5 % | 96.2 % | 92.3 % | 100 % | 100 % | 100 % | 100 % | 92.0 % | 100 % | 100 % | 0 | 0.9 s | 1.2 s | US$0.00015 |
  | `anthropic/claude-haiku-5.5` | 0.0 % | — | — | — | — | — | — | — | — | — | 40/40 | — | — | — |

  La latencia de Haiku no se reporta: es la de la respuesta HTTP 400. Una cantidad faltante o de más cuenta dos veces, en «Cantidad» y en «Flags missing». Las dos pasadas dieron el mismo total en cada modelo.
  **Re-corrida con el puntuador estricto** (revisión del PR #69: tela y ambiente exigen que el texto obtenido, no vacío, contenga al esperado; 1 pasada, 3 modelos): DeepSeek 100 % (esta vez acertó C05), `gpt-6-luna` 98.0 % y Gemini 97.5 %, con los mismos fallos que antes; tela y ambiente siguen en 100 % en los tres. El orden y la recomendación no cambian.
  Gasto real de toda la tarea según `/api/v1/credits`: **≈ US$0.035** (tope US$1), con las pruebas rápidas, los diagnósticos de Haiku y la re-corrida incluidos.
- **Recomendación:** `OPENROUTER_MODEL=deepseek/deepseek-v4.1-flash`. Tiene el mejor puntaje, es estable entre pasadas, su único fallo es el caso que también fallan todos (ver abajo) y responde en 2 s. Cuesta unos US$0.31 por 1000 pedidos. No se eligió Gemini, aunque es el más rápido y barato, porque **inventa la cantidad** cuando no se dicta (C14, en ambas pasadas; un dato inventado llega a la cotización sin flag) y clasifica Daytona como `roller` en vez de `roller_volume` (C18). Tampoco `gpt-6-luna`, porque una vez dejó en `null` la cantidad del caso AC-23 ("3 roller…") y es el más lento.
- **Hallazgo bloqueante:** `anthropic/claude-haiku-5.5`, el modelo provisional de producción, rechaza el `json_schema` de `src/ai/llm.ts` con `invalid_request_error: "Schema is too complex."` en los tres proveedores (Anthropic, Vertex y Azure). En producción, **toda** extracción terminaría en `AI_UNAVAILABLE`. Hay que cambiar `OPENROUTER_MODEL` en Render ya, o simplificar el esquema (se propone en un issue aparte, fuera de este PR).
- **Fallos sistemáticos del prompt (propuesta, no se cambió el prompt):**
  1. "un/una + producto" como cantidad: los 3 modelos dejan `quantity: null` con "un toldo" (C05), y `gpt-6-luna` también con "una cortina" (C03), aunque el prompt dice "una" → 1. Propuesta: aclarar que el artículo "un/una" cuenta como 1 y agregar un ejemplo ("un toldo extensible…" → `quantity: 1`).
  2. Cantidad inventada (Gemini, C14): la regla existe; reforzarla con un ejemplo sin cantidad (`quantity: null` + flag `missing`).
  3. Productos de `roller_volume` dictados como "roller" (Daytona, C18): agregar un ejemplo o una línea que diga que esos nombres van siempre en `roller_volume` aunque se diga "roller".
- **Skills / MCP usados:** llm-extraction, git-agent-workflow, ai-dev-log, Superpowers test-driven-development y verification-before-completion, ponytail; orchestration (Orca).
- **Problemas de la IA:** el primer emparejamiento de líneas (por orden de las esperadas) castigaba de más una línea faltante; lo atrapó la prueba y se cambió por un emparejamiento greedy por mejor par. Al correr los modelos en paralelo, OpenRouter respondió 402 por saldo insuficiente para las reservas en vuelo; se pasaron a serie. `extractLines` oculta el motivo HTTP ("El modelo no respondió."), así que el runner lo captura del `metadata.raw` de OpenRouter; así apareció el "Schema is too complex" de Haiku. La segunda revisión (coordinador) atrapó dos errores del agente: con `--model` y sin `OPENROUTER_MODEL` en el entorno (como en el CI manual) el runner puntuaba todo 0 % porque `openRouterClient` lanza antes de llamar a fetch; y el puntuador de texto aceptaba contención en ambos sentidos, así que `""` pasaba cualquier esperado y `"sala"` pasaba `"sala comedor"`. Se corrigieron con prueba (TDD) y se re-corrió; también pidió poner el gasto real en vez del estimado.
- **Intervención humana:** Jorge puso la key y cargó US$5 de crédito en OpenRouter (tope US$1 para la tarea). La meta de ≥ 95 % en `specs/outcome.md` es una propuesta del agente: pendiente de revisión.
- **Tiempo aprox.:** 90 minutos (sin contar la espera por la key y el crédito)

### 2026-12-11 — Auditoría UX previa a la demo (PR #72)
- **Agente / modelo:** claude-code / claude-opus-5-5, rol frontend (diseño UI)
- **Fase:** code review
- **Qué se pidió:** auditoría visual y de UX del front, sin cambiar código, antes de «darle más cariño» para la demo del 16 dic: hallazgos priorizados con capturas, dirección visual y plan de PRs.
- **Qué produjo:** `docs/ux/auditoria-front.md` y 45 capturas en `docs/ux/capturas/` (390×844 y 1440×900, catálogo [DEMO], `LLM_MODE=fake`, BD aislada `decoratti_uxaudit_e2e` borrada al terminar). 2 P0 (fila «Vigente hasta / Visitas extra» montada en el teléfono; recuadro «LOGO» siempre en el PDF), 7 P1 (desborde horizontal del catálogo, flag del selector ambiguo en el campo equivocado, error de descuento lejos del campo y que borra el valor, total al fondo del detalle, tres estilos de aviso, contorno de inputs < 3:1, fechas ISO), 8 P2. Nielsen 26/40, audit técnico 15/20. Plan en 4 PRs independientes con los archivos de cada uno.
- **Skills / MCP usados:** impeccable (critique + audit, detector `detect.mjs`), Playwright, git-agent-workflow, ai-dev-log, ponytail; orchestration (Orca).
- **Problemas de la IA:** las primeras capturas de página completa mostraban «Saltar al contenido» y la cabecera a media página; parecía un bug de foco, pero un sondeo con Playwright (posición del enlace y `activeElement`) mostró que era un artefacto de la captura con elementos fijos. Se descartó como hallazgo y se regeneraron las capturas con la cabecera y la barra en flujo normal. Los dos desbordes (fecha/visitas y catálogo) se confirmaron midiendo con `getBoundingClientRect` y `scrollWidth`, no solo a ojo.
- **Intervención humana:** pendiente de revisión.
- **Tiempo aprox.:** 60 minutos

### 2026-12-11 — Auditoría UX PR 2: el PDF sin marcador (P0-2)
- **Agente / modelo:** claude-code / claude-opus-5-5, rol frontend (worker de Orca)
- **Fase:** implementación
- **Qué se pidió:** que el PDF deje de dibujar siempre el recuadro punteado «LOGO» (`src/pdf/render.ts`): sin logo, encabezado sin marcador y bien compuesto; con logo en `company.json`, dibujarlo. Prueba, capturas antes/después a 390 y 1440 px.
- **Qué produjo:** `company_header.logo` opcional (solo un nombre de archivo PNG/JPEG, sin rutas, para no leer fuera de `$PRIVATE_DATA_DIR`); `readLogo` en `src/pdf/route.ts` lee el archivo al generar el PDF (también para `obtener_pdf` del MCP); `renderPdf(model, logo?)` dibuja la imagen o, sin ella, el nombre del negocio en 18 pt a la izquierda. Archivo ausente o imagen inválida → PDF sin logo con aviso en el log, no un 500. 6 pruebas nuevas (render sin logo sin el texto «LOGO» y sin imagen, con logo con `/Subtype /Image`, imagen inválida, lectura del logo, esquema). Capturas en `docs/ux/pdf-sin-marcador.md`.
- **Skills / MCP usados:** Superpowers test-driven-development, impeccable (identidad de DESIGN.md/PRODUCT.md: el PDF imita sus cotizaciones), ponytail, git-agent-workflow, ai-dev-log; orchestration (Orca).
- **Problemas de la IA:** PDFKit comprime los streams y parte el texto por kerning, así que la prueba descomprime cada stream y une los `<hex>` de cada `TJ` antes de buscar «LOGO». La prueba de imagen inválida pasaba antes de implementar (el render viejo ignoraba el argumento): protege que no se rompa el PDF, no fue un rojo real.
- **Correcciones de la segunda revisión (coordinador):** un PNG con cabecera válida y datos corruptos colgaba la petición (PDFKit reserva el objeto de la imagen antes de decodificar y el documento nunca terminaba): ahora el render se rehace sin logo; prueba en rojo por timeout y luego verde. `readLogo` ya no usa `exists()`: cualquier error de lectura (permisos, archivo borrado, carpeta) → sin logo, nunca 500 (la prueba con una carpeta pasaba antes porque `exists()` da falso; cubre el nuevo `catch`).
- **Decisión pendiente:** el logo se lee de `$PRIVATE_DATA_DIR` en el servidor; en Render no existe esa carpeta, así que allí el PDF sale sin logo hasta que se decida cómo llevar la imagen (p. ej. guardarla en `settings`). P-08 sigue abierto (falta el archivo del logo).
- **Intervención humana:** pendiente de revisión.
- **Tiempo aprox.:** 40 minutos

### 2026-12-11 — Auditoría UX, PR 1: formularios y avisos compartidos
- **Agente / modelo:** claude-code / claude-opus-5-5, rol frontend (worker de Orca)
- **Fase:** implementación
- **Qué se pidió:** el PR 1 del plan de `docs/ux/auditoria-front.md` (PR #72): P0-1, P1-1, P1-5, P1-6 y P2-1, con los estilos compartidos en `app.css` para que los PR 3 y 4 construyan encima.
- **Qué produjo:** `app.css` con `.field` (input/select/textarea), `.pair` (una columna bajo 360 px), `.alert`/`.notice` con borde completo e icono, tokens `--line-strong`, `--danger-wash` y `--warn`, y `.auth-form`; se borraron las copias de `extract.css`, `quotes.css` y `catalog.css`. Detalle con `.pair`, textarea del pedido dentro de `.field`, login con `PageHeader` y error en `.alert`. E2E nuevo `e2e/layout.e2e.ts` (escrito primero, en rojo en el teléfono: fecha sobre visitas 228 > 145 px y catálogo 515 > 390 px). Capturas antes/después a 390 y 1440 px en `docs/ux/capturas-pr1/`.
- **Skills / MCP usados:** impeccable (DESIGN.md), Superpowers test-driven-development y verification-before-completion, ponytail, git-agent-workflow, ai-dev-log; orchestration (Orca).
- **Problemas de la IA:** la primera versión de la prueba medía `window.innerWidth`, que en la emulación de iPhone crece con el desborde, y daba verde con el catálogo roto; se cambió a `documentElement.clientWidth`. Las capturas de página completa mostraban «Saltar al contenido» (foco tras el swap de htmx, igual antes y después); se ocultó solo para la foto.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 1 hora

### 2026-12-12 — Auditoría UX, PR 5: identidad Decoratti
- **Agente / modelo:** claude-code / claude-opus-5-5, rol frontend (worker de Orca)
- **Fase:** implementación
- **Qué se pidió:** re-tintar la app a los colores del logo real (tinta, beige, celeste) con impeccable `colorize` + `polish`, llevar la marca al encabezado y al PDF, y medir el contraste de cada par. A mitad de tarea Jorge amplió el alcance: toda la gama debe salir del logo, y el logo y el encabezado de la empresa pasan a ser públicos para que el PDF de Render salga con ellos.
- **Qué produjo:** tokens de `app.css` y frontmatter de `DESIGN.md` derivados del logo (tabla token → OKLCH → hex → color de origen); logo real en el encabezado (`BrandMark` es ahora un `<img>`); favicon y `theme-color` en la nueva primaria; PDF con la paleta; `src/pdf/company.json` con el encabezado público, `headerOrPublic` (sustituye el [DEMO] ya guardado en la BD de Render sin re-seed) y `readLogo` con respaldo en `public/assets/`; excepción estrecha en `security.yml`, addendum de ADR-0003, AGENTS.md 3b y BR-14. 6 pruebas nuevas (logo en el layout y servido, encabezado público, sustitución del [DEMO], logo de respaldo en `public/assets/` y logo público cuando el configurado no existe) escritas en rojo primero. Pase de `polish`: detector de impeccable sin hallazgos, encabezado revisado a 390 y 1440 px y par `--ink`/`--celeste` de la selección medido (6.4:1). Capturas en `docs/ux/capturas-pr5/`.
- **Skills / MCP usados:** impeccable (colorize, polish), Superpowers test-driven-development y verification-before-completion, ponytail, git-agent-workflow, ai-dev-log; orchestration (Orca).
- **Problemas de la IA:** el primer plan actualizaba el [DEMO] en `db:seed`, pero en Render el seed no corre al desplegar (el entrypoint solo migra); lo marcó el advisor y la sustitución pasó al momento de generar el PDF. `data/` está fuera de la imagen Docker (`.dockerignore`), por eso el encabezado vive en `src/pdf/`. Las ediciones con Python en Windows convirtieron finales de línea a CRLF; se detectó en el diff y se revirtió.
- **Revisión del advisor atendida:** si la BD de Render ya tenía el encabezado privado (con `logo: "Logo.jpeg"`, que no existe sin `PRIVATE_DATA_DIR`), el PDF habría salido sin logo; ahora cae al logo público (prueba en rojo primero). Después, a pedido del coordinador: el PDF omite la vendedora si `seller_name` está vacío o es el [DEMO] (2 pruebas en rojo primero); P-22 sigue pendiente.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 1.5 horas
### 2026-12-11 — Auditoría UX, PR 3: detalle, el total manda
- **Agente / modelo:** claude-code / claude-opus-5-5, rol frontend (worker de Orca)
- **Fase:** implementación
- **Qué se pidió:** el PR 3 de `docs/ux/auditoria-front.md`: P1-3, P1-4, P1-7, P2-5, P2-6 y P2-7 en el detalle y el historial, sin tocar los archivos del PR 4 (`extract-view.tsx`, `extract.css`, catálogo).
- **Qué produjo:** `quote-views.tsx` con un resumen (`aside`) primero (avisos, estado, cliente, total de 2 rem con línea de latón, desglose, fechas, acciones) y el formulario o las líneas después; datos del cliente en `<details>` (se abre solo si el error no es de una línea); el descuento que falla vuelve con lo escrito, `aria-invalid`, `autofocus` y el mensaje «Máximo X %: escribiste Y %» (lo escrito se descarta si las líneas cambiaron). `DateText` en `pages/quotes.tsx` reutiliza `dateEs` del PDF dentro de `<time>`. `quotes.css`: tono por estado, `time { white-space: nowrap }`, dos columnas con el resumen `sticky` en ≥ 1024 px. Tokens `--ok` y `--sun-wash` en `app.css` y `DESIGN.md`. Pruebas primero: 2 de integración (en rojo antes de implementar) y un paso E2E con descuento 90 %. Capturas antes/después a 390 y 1440 px en `docs/ux/capturas-pr3/`.
- **Skills / MCP usados:** impeccable (DESIGN.md), Superpowers test-driven-development y verification-before-completion, ponytail, git-agent-workflow, ai-dev-log; orchestration (Orca).
- **Problemas de la IA:** al plegar los datos del cliente, la E2E de `layout.e2e.ts` seguía en verde pero en vacío (dos cajas de 0 px «lado a lado»); se cambió para abrir «Datos del cliente» antes de medir. El `<details>` cerrado heredaba el `gap` de la rejilla de `.line-card` y dejaba un hueco bajo el título; se vio en la captura y se corrigió.
- **Revisiones:** Codex (P2) vio que cualquier error de línea, incluso de catálogo o medida, se pintaba en el campo de descuento: ahora solo el descuento sobre el máximo o mal escrito (`details.field = "discount"`) se marca ahí; los demás van al aviso (prueba: producto desactivado). Segunda revisión (coordinador, requiere cambios): al fallar el guardado se perdían sin aviso los datos del cliente editados, porque «Datos del cliente» queda plegado; ahora se vuelven a pintar todos los campos enviados (nombre, teléfono, dirección, vigencia, visitas extra), con prueba de integración en rojo primero. `dateEs` pasó a `src/domain/quotes.ts`, compartido por el PDF y la web.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 1 hora y 30 minutos

### 2026-12-11 — Auditoría UX, PR 4: revisión de líneas
- **Agente / modelo:** claude-code / claude-opus-5-5, rol frontend (worker de Orca)
- **Fase:** desarrollo
- **Qué se pidió:** el PR 4 del plan de `docs/ux/auditoria-front.md`: P1-2, P2-2, P2-3, P2-4 y P2-8.
- **Qué produjo:** `ProductChoice` con su propio flag (`flag-*`, `aria-invalid`, `aria-describedby` a su mensaje) y Producto sin marca cuando hay candidatos; motivo del servidor «Elige uno de los N modelos.»; indicador dentro del botón (`#extract-submit.htmx-request`) y `hx-swap="innerHTML show:#review:top"` con `scroll-margin-top`; «Cantidad» sin unidad (prop `numeric` explícita); `extraSummary` con «Accionamiento:», «Riel:», «Cenefa:»; `GroupForm` como `<details>` que se reemplaza entero (resumen al día tras guardar, abierto con aviso). 3 pruebas nuevas en rojo primero (P1-2, P2-4, swap) + aserción P2-8 en la integración del catálogo y en el E2E del velo. Capturas antes/después a 390 y 1440 px en `docs/ux/capturas-pr4/`.
- **Skills / MCP usados:** Superpowers test-driven-development, impeccable (DESIGN.md), ponytail, ai-dev-log, git-agent-workflow; orchestration (Orca).
- **Problemas de la IA:** el primer script de capturas usó una ruta relativa al directorio del config y dejó los PNG fuera del worktree; se movieron y se borró esa carpeta. Se descartaron los radios del selector (opcionales en la auditoría) y un solo botón para todos los grupos: pedía endpoint nuevo y cambio de spec; el `<details>` no toca el backend. AC-16 del catálogo falla en local por el reloj del contenedor Docker (~2 s atrás).
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 60 minutos

### 2026-12-12 — Auditoría UX, PR 4b: seguimiento de la revisión de #76
- **Agente / modelo:** claude-code / claude-opus-5-5, rol frontend (worker de Orca)
- **Fase:** feedback
- **Qué se pidió:** los 5 menores de la segunda revisión de #76: anunciar el estado ocupado, botón en una línea a 390 px, `content` de respaldo de la flecha, foco al `<summary>` tras guardar y `align-items: end` en las medidas.
- **Qué produjo:** `<p id="extract-status" role="status" class="visually-hidden">` desde la carga, incluido en `hx-indicator`; botón con «Interpretando…»; `autofocus` en el `<summary>` del grupo devuelto (htmx 2 enfoca el `autofocus` del swap); CSS en `extract.css` y `catalog.css`. 2 aserciones nuevas en rojo primero (región de estado + `hx-indicator`, `autofocus`). Comprobado en Playwright a 390 y 1440: alto del botón 52 px en reposo y ocupado, foco en `SUMMARY` tras guardar.
- **Skills / MCP usados:** Superpowers test-driven-development, ponytail, git-agent-workflow, ai-dev-log; orchestration (Orca).
- **Problemas de la IA:** la comprobación en el navegador usó al principio `toHaveText`, que lee `textContent` e incluye el texto oculto con `display:none`; se cambió a `innerText`, que refleja lo que llega al árbol accesible.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 25 minutos

### 2026-12-13 — Cotizaciones de ejemplo para la demo (`db:demo-quotes`)
- **Agente / modelo:** claude-code / claude-opus-5-5, rol backend (worker de Orca)
- **Fase:** desarrollo
- **Qué se pidió:** un comando que llene la BD local con ~8 cotizaciones variadas para que la dueña vea el historial y el detalle, reusando el dominio y sin montos a mano.
- **Qué produjo:** `src/db/demo-quotes.ts`: elige productos del catálogo activo (DEMO o real), toma medidas de una celda fabricable de la tabla, prueba cada línea con `previewQuote` y cae a una variante más simple si el catálogo no tiene el accesorio o el descuento no cabe; crea con `createQuote` y mueve el estado con `changeStatus` fechando atrás solo las finales. Guardia `assertLocalTarget` (producción o host remoto → error) e idempotencia por nombre de cliente «(ejemplo)». Prueba de integración con BD desechable (variedad, montos = motor, segunda corrida crea 0, error sin productos) y de la guardia. Capturas DEMO a 390 px en `docs/ux/capturas-demo-quotes/`.
- **Skills / MCP usados:** Superpowers test-driven-development y verification-before-completion, ponytail, git-agent-workflow, ai-dev-log; orchestration (Orca).
- **Problemas de la IA:** `docker compose up -d db` desde el worktree levantó un segundo PostgreSQL (proyecto `demo-quotes`, puerto 5432) en vez de usar el del checkout principal en 5433; se bajó y se borró su volumen. `expect(...).rejects` se colgó otra vez con Bun.SQL y se cambió a try/catch. La prueba se escribió antes del script, pero pasó al primer intento: no se vio en rojo.
- **Revisiones:** QA (requiere cambios): el PR tenía conflictos con `main` y el CI nunca había corrido; se trajo `main` conservando ambas entradas. La guardia aceptaba `?host=`/`?hostaddr=` en la URL (en libpq redirigen la conexión) y rechazaba `::1`: 7 pruebas nuevas de la guardia (4 en rojo primero) y la guardia ahora rechaza esos parámetros y admite `[::1]`.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 50 minutos + 20 de la revisión

### 2026-12-13 — Auditoría UX, PR 5b: seguimiento de la revisión de #77
- **Agente / modelo:** claude-code / claude-opus-5-5, rol frontend (worker de Orca)
- **Fase:** feedback
- **Qué se pidió:** los menores de las dos revisiones de #77: aviso al caer al encabezado público, prueba de las claves de `src/pdf/company.json`, texto del comentario de `security.yml`, no leer dos veces el logo, addendum de ADR-0003 sobre las capturas del PDF y comentario huérfano de `app.css`.
- **Qué produjo:** `console.warn` en `headerOrPublic` solo si hay un encabezado guardado e inválido; prueba que fija las claves name/phones/email/taxId/logo; en `route.ts` el respaldo del logo se salta si es el mismo archivo ya buscado; textos de `security.yml`, ADR-0003 y `app.css` corregidos. 1 prueba nueva en rojo primero (el aviso); la de claves es una guarda que ya pasa.
- **Skills / MCP usados:** Superpowers test-driven-development, ponytail, git-agent-workflow, ai-dev-log; orchestration (Orca).
- **Problemas de la IA:** ninguno; no se cambió `--sun` (3.05:1 cumple el 3:1 de elementos no textuales y la tarea no lo pedía).
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 15 minutos

### 2026-12-13 — Vendedora pública en el PDF (P-22)
- **Agente / modelo:** claude-code / claude-opus-5-5, rol backend (worker de Orca)
- **Fase:** desarrollo
- **Qué se pidió:** que el PDF muestre la vendedora confirmada por Jorge en local y en Render (sin `PRIVATE_DATA_DIR` y con `seller_name` = [DEMO] en la BD), siguiendo el patrón de `headerOrPublic`.
- **Qué produjo:** clave `seller` en `src/pdf/company.json`; `companyFileSchema` pasa de `seed.ts` a `document.ts` y separa `PUBLIC_HEADER` de `PUBLIC_SELLER`; `sellerOrPublic` (vacía, ausente o «Vendedor DEMO» → la pública) en `route.ts`; el seed DEMO guarda la pública. `quoteDocument` ya no filtra el [DEMO] (lo resuelve la ruta). 2 pruebas en rojo primero (claves de `company.json`, `sellerOrPublic`); se comprobó que el PDF dibuja el nombre.
- **Skills / MCP usados:** Superpowers test-driven-development y verification-before-completion, ponytail, git-agent-workflow, ai-dev-log; orchestration (Orca).
- **Problemas de la IA:** el nombre se dejó solo en `company.json` (las pruebas lo leen de ahí) para no chocar con el escaneo `PRIVATE_PATTERNS` del CI, que exceptúa únicamente ese archivo.
- **Intervención humana:** Jorge confirmó el nombre y autorizó subirlo; pendiente de revisión
- **Tiempo aprox.:** 25 minutos

### 2026-12-13 — README final (#30)
- **Agente / modelo:** claude-code / claude-opus-5-5, rol docs (worker de Orca)
- **Fase:** documentación
- **Qué se pidió:** mejorar el README para el profesor, los compañeros y quien clone el repo: qué es, capturas, cómo funciona con diagrama, reglas, arranque local, pruebas, despliegue y cómo se construyó.
- **Qué produjo:** README reescrito; 4 capturas nuevas a 390 px en `docs/readme/` tomadas con Playwright contra una BD DEMO desechable (`decoratti_readme`, catálogo DEMO + `db:demo-quotes`, `LLM_MODE=fake`) y la página del PDF rasterizada; el detalle de Render movido a `docs/despliegue.md`. Cada afirmación se contrastó con el código: el diagrama de `specs/architecture.md` está desactualizado (dice Typst, 4 herramientas MCP, la IA llamando a MCP y bot de Telegram), así que el del README sale de `src/app.ts` y `src/mcp/server.ts`. Enlaces relativos comprobados con un script.
- **Skills / MCP usados:** git-agent-workflow, ai-dev-log, ponytail; orchestration (Orca); Playwright para las capturas.
- **Problemas de la IA:** las capturas existentes servían a medias (una con el enlace «Saltar al contenido» visible y otra con la paleta ciruela anterior), por eso se regeneraron. La captura del PDF mostraba los datos de contacto públicos de `src/pdf/company.json`; como el addendum de ADR-0003 solo cubre capturas en `docs/ux/`, se taparon en la imagen.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 60 minutos

### 2026-12-13 — Specs al día con el código (parte de #30)
- **Agente / modelo:** claude-code / claude-opus-5-5, rol docs (worker de Orca)
- **Fase:** documentación
- **Qué se pidió:** recorrer `specs/` y alinear cada afirmación con `main` (Typst, número de herramientas MCP, IA vía MCP, Telegram), dejando "Cambió en #NN" en vez de borrar historia, con el diagrama Mermaid del README de #82.
- **Qué produjo:** `architecture.md` con el diagrama del README, componentes con rutas de código, PDFKit, 5 herramientas MCP para clientes externos y Telegram pendiente; BR-15 con el resolver de catálogo en lugar de MCP; `api.md` con las rutas reales de `/quotes/new/*` y sin las rutas que no existen (`/api/quotes/preview`, `/api/catalog`, `POST /catalog/import`); migración 0005 en `data-model.md`; Telegram fuera de la entrega en `outcome.md` y AC-31; ADR-0004 aceptado.
- **Skills / MCP usados:** git-agent-workflow, ai-dev-log, ponytail; orchestration (Orca).
- **Problemas de la IA:** ninguno; cada ruta se verificó con grep sobre `src/` antes de editar el spec.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 25 minutos

### 2026-12-13 — Diagrama de arquitectura final (parte de #30)
- **Agente / modelo:** claude-code / claude-opus-5-5, rol docs (worker de Orca)
- **Fase:** documentación
- **Qué se pidió:** el diagrama final en draw.io + PNG con el mismo estilo que el original, el PNG del original y una comparación original vs. final con el ADR o PR que decidió cada cambio.
- **Qué produjo:** `docs/arquitectura-final.drawio` (mismos estilos y colores que el original, componentes tomados de `specs/architecture.md` y del Mermaid del README; Telegram en gris punteado), los dos PNG exportados con la CLI de draw.io Desktop y revisados a la vista, y `docs/arquitectura-comparacion.md`; enlaces desde el README y `specs/architecture.md`, que cierra su `[[PENDIENTE]]`.
- **Skills / MCP usados:** git-agent-workflow, ai-dev-log, ponytail; orchestration (Orca).
- **Problemas de la IA:** el primer render cruzaba la flecha de Telegram sobre la caja del cliente MCP; se reacomodaron las cajas y se volvió a exportar.
- **Intervención humana:** pendiente de revisión
- **Tiempo aprox.:** 30 minutos

### 2026-12-13 — Métricas y entregables al día (parte de #30)
- **Agente / modelo:** claude-code / claude-opus-5-5, rol docs (worker de Orca)
- **Fase:** requerimientos
- **Qué se pidió:** rehacer `docs/ai-log-resumen.md` al corte actual (#68–#84) y documentar cada entregable de `CONTEXTO_PROYECTO.md` §2 con su evidencia.
- **Qué produjo:** `docs/ai-log-resumen.md` al corte `4dec459` (48 PRs, 265 commits, 81 comentarios de revisión, 51 commits `test(...)`, 429 pruebas en CI) con el relevo de OpenCode, el incidente del `.env`, las skills usadas y los PRs de UX 1–5; `docs/entregables.md` con estado y evidencia por punto; casillas de §2 marcadas; regla 7b en `AGENTS.md` y `git-agent-workflow`.
- **Skills / MCP usados:** git-agent-workflow, ai-dev-log, ponytail; `gh` y `git` para las cifras.
- **Problemas de la IA:** el primer clasificador de revisiones contaba respuestas del autor como revisiones y atribuía a Claude las de OpenCode que empiezan por «Veredicto»; se corrigió y se comprobó que con PRs ≤ #67 reproduce el corte anterior (52 = 21/12/10/7/2). Las pruebas locales saltan 141 sin BD; las cifras de pruebas salen del CI de `main`. El incidente del `.env` no tenía registro en el repo: se documenta sin la clave, con la fecha que dio el coordinador (2026-12-12), y a su pedido la regla de revisores sin entorno local quedó escrita en `AGENTS.md` (7b) y en `git-agent-workflow`.
- **Intervención humana:** pendiente de revisión.
- **Tiempo aprox.:** 60 min


### 2026-12-13 — Pruebas manuales en Render y arreglos (#88, #90, #91, #92)
- **Agente / modelo:** claude-code / claude-opus-5-5, coordinador (revisores: subagentes Claude sin entorno local, regla 7b)
- **Fase:** pruebas con el usuario / mantenimiento
- **Qué se pidió:** Jorge probó la app desplegada con 10 cotizaciones de texto y pidió arreglar lo que fallara sin dañar la UX (skills impeccable y ponytail).
- **Qué produjo:** botón de cerrar sesión (#88); sugerencias de modelo sin coincidencia exacta (#90); hojas de estilo en el head contra el parpadeo con `hx-boost` (#91); selects de accionamiento/cenefa/dos vías y bloque de motor con validación contra el catálogo (#92); `docs/pruebas-manuales.md`. PR #89 (ejemplos en Render) cerrado a pedido de Jorge.
- **Skills / MCP usados:** impeccable (critique: motor en select en vez de 10 casillas, casillas de 48 px, bloque del motor oculto en manual; capturas a 390 px con Playwright), ponytail, requesting-code-review, verification-before-completion.
- **Problemas de la IA:** el primer intento de #91 apilaba los botones de «Nueva cotización» (cascada de `.review-actions`), lo detectó el revisor; en #90 la descripción de `buscar_producto` no avisaba de las sugerencias, también lo marcó el revisor. Un error de puerto local (`DB_PORT`) se diagnosticó con `docker port`.
- **Intervención humana:** Jorge hizo las pruebas, decidió no subir ejemplos a producción y aprobó los merges.
- **Tiempo aprox.:** 3 h

### 2026-12-16 — Carpeta `entregables/` para el profesor
- **Agente / modelo:** claude-code / claude-opus-5-5, coordinador
- **Fase:** entrega
- **Qué se pidió:** Jorge pidió revisar la guía del proyecto (PDF) y reunir en una carpeta de la raíz los archivos que pide, para que el profesor los vea en el repo además del .zip de Teams.
- **Qué produjo:** `entregables/` con un índice que sigue la sección «Entregar» de la guía (12 puntos), copias de specs, ADRs, AI log, CHANGELOG, modelo de datos y diagramas (con los enlaces relativos reescritos), exportes de ramas, issues, commits y PRs generados con `git` y `gh`, y páginas de pruebas (441 pasan; motor de precios 99.53 % de líneas) y de multiagentes/MCP/skills.
- **Skills / MCP usados:** git-agent-workflow, ai-dev-log, ponytail; `gh` y `git` para los exportes.
- **Problemas de la IA:** el primer export marcó 7 commits «sin trailer» porque git no reconoce la línea `Agent:` de OpenCode fuera del último párrafo; se pasó a leerla del cuerpo completo (178 Claude Code, 16 OpenCode, 4 Dependabot). Un chequeo de los 135 enlaces relativos no encontró ninguno roto.
- **Intervención humana:** Jorge pidió la carpeta y revisa antes del merge.
- **Tiempo aprox.:** 40 min

### 2026-12-18 — Hardening de autenticación: gestión de usuarios y revocación de sesiones
- **Agente / modelo:** claude-code / claude-opus-5-5, rol backend + UX
- **Fase:** mejora post-entrega
- **Qué se pidió:** Jorge propuso un hardening (rol validado en el servidor, OTP, cookie httpOnly, rate limiting, contraseñas fuertes). Claude auditó lo existente (rol, cookie y hash ya estaban bien; faltaban revocación, límite por IP y la regla del símbolo) y Jorge decidió: sin OTP por ahora y, antes de endurecer, poder crear usuarios y cambiar contraseñas, con la administración aprobando quién entra.
- **Qué produjo:** `/users` (admin crea cuentas con contraseña temporal mostrada una vez, rol, desactivar/reactivar, resetear; último admin protegido con `FOR UPDATE`), `/account` (cambio de contraseña, obligatorio con temporal, con la API/MCP cerradas mientras tanto), `session_version` para revocar sesiones (logout cierra todos los dispositivos), regla de 12+ caracteres con un símbolo, migración 0006, 14 pruebas nuevas.
- **Skills / MCP usados:** impeccable (registro product, capturas a 390 px y PC con Playwright: foco tras el swap htmx al botón «Copiar» o al campo con error), ponytail, advisor (revisó el plan: cookies falsas en pruebas, compuerta en `requireSession`, bloqueo del último admin).
- **Problemas de la IA:** el helper de una prueba buscaba el correo sin normalizar; en la primera captura el foco caía al `<body>` tras el swap y se veía «Saltar al contenido».
- **Intervención humana:** Jorge eligió el flujo (admin crea la cuenta, sin registro público) y aceptó que cerrar sesión cierre todos los dispositivos.
- **Tiempo aprox.:** 2 h

### 2026-12-18 — Hardening parte 2: límites por IP, cabeceras, tamaño y cuota de IA
- **Agente / modelo:** claude-code / claude-opus-5-5, rol backend
- **Fase:** mejora post-entrega
- **Qué se pidió:** Jorge aprobó el PR 2 del hardening: rate limit por IP, cabeceras de seguridad, límite de tamaño y límite de uso de `/api/extract`.
- **Qué produjo:** `src/api/limiter.ts` (un limitador para login por cuenta, por IP, cambio de contraseña y cuota de IA), 20 fallos/15 min por IP vía `CF-Connecting-IP`, `secureHeaders` + CSP estricta solo en HTML, `bodyLimit` de 1 MB, 30 interpretaciones por usuario y hora; `onclick` y `hx-vals="js:"` pasados a `app.js`; los E2E fallan si el navegador reporta un bloqueo de la CSP.
- **Skills / MCP usados:** ponytail, verification-before-completion (prueba en rojo: con el `onclick` de vuelta, el E2E de varias líneas falla), requesting-code-review, búsqueda web (cabecera de IP en Render).
- **Problemas de la IA:** `Referrer-Policy: no-referrer` (el valor por defecto de Hono) haría que los formularios lleguen con `Origin: null` y el CSRF los rechace; se usó `same-origin`. La prueba de 20 fallos por IP excedía 5 s en serie (argon2); se lanzó en paralelo. Render no documenta oficialmente `CF-Connecting-IP`: hay que confirmarla en producción.
- **Revisión:** el revisor (subagente) encontró que la CSP sin eval dejaba sin efecto el filtro `change[...]` de la tarjeta de línea (cualquier cambio la refrescaba) y que el límite por IP se podía saltar en paralelo (contaba tras verificar). Se pasó el filtro a `app.js` con un evento propio, el límite por IP cuenta antes de verificar, y el E2E ahora falla con cualquier error de consola; eso destapó un aviso previo de htmx («find button» heredado por «Editar líneas»), también corregido. Ambas pruebas nuevas verificadas en rojo.
- **Intervención humana:** Jorge pidió hacerlo («Hazlo»).
- **Tiempo aprox.:** 1 h
