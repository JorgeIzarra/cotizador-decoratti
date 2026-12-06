# Historial de cambios
Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versionado semántico.

## [Unreleased]
### Añadido
- Catálogo en JSON: validación Zod (tablas rectangulares y crecientes, referencias, BR-06), importador idempotente en una transacción que desactiva en lugar de borrar (`bun run catalog:import`, por defecto `$PRIVATE_DATA_DIR/catalog/`), catálogo [DEMO] en `data/catalog-demo/` que `db:seed` carga solo si no hay productos, y `loadCatalog` para el motor de precios con los servicios de instalación (#15). Se rechaza un catálogo sin productos y papel/mallas sin área mínima; `db:seed` no carga el DEMO en producción.
- UI de extracción en `/quotes/new` (htmx): el pedido en texto libre se convierte en líneas editables (medidas en cm) con los campos `missing`/`uncertain` marcados y su motivo; si la IA falla, aviso y carga manual; agregar/quitar líneas y aprobar con validación en el servidor. Guardar el borrador queda para #19/#20 y el selector de producto ambiguo para #53. Los flags de la IA se conservan al corregir, hay topes en el servidor (50 líneas, medidas, textos) y cualquier error deja la carga manual (#22).
- Layout base responsivo móvil primero (390×844) con Hono JSX + htmx (`hx-boost`): barra inferior Cotizaciones / Nueva / Catálogo, navegación superior en escritorio, páginas vacías de `/`, `/quotes/new` y `/catalog`, `PRODUCT.md` y `DESIGN.md` de Impeccable y prueba AC-33 por ruta (#17).
- Inicio y cierre de sesión con contraseña (argon2id), cookie de sesión firmada, roles `admin`/`staff`, protección CSRF y admin inicial creado por `db:seed` desde el entorno. Todas las rutas salvo `/login`, `/health` y los estáticos `/assets/*` exigen sesión. Límite de 5 intentos fallidos de login por correo cada 15 minutos; origen público configurable (`APP_ORIGIN`) para CSRF; `SESSION_SECRET` de al menos 32 caracteres (#16).
- Módulo IA: `POST /api/extract` convierte texto libre en líneas validadas con Zod vía OpenRouter (prompt versionado sin precios, 1 reintento, `AI_UNAVAILABLE` → carga manual, descarte de precios/descuentos, flags `missing`/`uncertain`) (#21).
- Motor de precios puro: tablas ancho × alto (pulgadas o cm, menor columna/fila ≥ medida, Ripple Fold derivado de Hotelero), precio por m² con área mínima y precios fijos, con catálogo fixture [DEMO] (#10).
- PostgreSQL 16 local (`docker-compose.yml`), Drizzle ORM con el driver nativo `Bun.SQL`, esquema del modelo de datos v2 con sus CHECK y FK, migración inicial, `db:migrate`/`db:seed` y prueba de integración; `GET /health` informa `db: up | down | unknown` (#6).
- Scaffolding Bun + Hono + TypeScript estricto con Biome, `bun test`, estructura `src/{domain,db,web,api,ai,mcp,pdf}`, `tests/` y ruta `GET /health` con su prueba (#5).
- Planificación inicial: `CONTEXTO_PROYECTO.md`, specs, reglas para agentes, skills del proyecto, workflows de CI y backlog.
### Corregido
- Módulo IA: `notes` con precios o descuentos se descarta y se marca; el prompt (v2) ya no supone cantidad 1; el flag de producto incierto va siempre en `productId` (#43).
- `jsonb` ya no se guarda doblemente codificado con Drizzle + `Bun.SQL`; CHECK `>= 0` en todos los montos de `quotes` y en `quote_lines.extra_discount_cents` (migración `0001`); la prueba de integración usa una BD con nombre único y solo borra la que creó (#6).
### Cambiado
- Contexto v2: modelo de precios real (tablas, m², fijos, descuentos con tope), montos al centavo, repo público con datos sensibles fuera del repo (ADR-0002, ADR-0003).
