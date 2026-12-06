# Historial de cambios
Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versionado semántico.

## [Unreleased]
### Añadido
- Motor de precios: cálculo de una línea (BR-07) con precio neto por componente según el descuento estándar de su grupo, cenefa por tramo de ancho, accesorios elegidos (motor, control…), riel dos vías, servicio de instalación manual o motorizado según el producto y descuento adicional por línea con tope del grupo (`DISCOUNT_ABOVE_MAX` con el máximo permitido); desglose `components` para `price_snapshot` (#11).
- Layout base responsivo móvil primero (390×844) con Hono JSX + htmx (`hx-boost`): barra inferior Cotizaciones / Nueva / Catálogo, navegación superior en escritorio, páginas vacías de `/`, `/quotes/new` y `/catalog`, `PRODUCT.md` y `DESIGN.md` de Impeccable y prueba AC-33 por ruta (#17).
- Inicio y cierre de sesión con contraseña (argon2id), cookie de sesión firmada, roles `admin`/`staff`, protección CSRF y admin inicial creado por `db:seed` desde el entorno. Todas las rutas salvo `/login`, `/health` y los estáticos `/assets/*` exigen sesión. Límite de 5 intentos fallidos de login por correo cada 15 minutos; origen público configurable (`APP_ORIGIN`) para CSRF; `SESSION_SECRET` de al menos 32 caracteres (#16).
- Módulo IA: `POST /api/extract` convierte texto libre en líneas validadas con Zod vía OpenRouter (prompt versionado sin precios, 1 reintento, `AI_UNAVAILABLE` → carga manual, descarte de precios/descuentos, flags `missing`/`uncertain`) (#21).
- Motor de precios puro: tablas ancho × alto (pulgadas o cm, menor columna/fila ≥ medida, Ripple Fold derivado de Hotelero), precio por m² con área mínima y precios fijos, con catálogo fixture [DEMO] (#10).
- PostgreSQL 16 local (`docker-compose.yml`), Drizzle ORM con el driver nativo `Bun.SQL`, esquema del modelo de datos v2 con sus CHECK y FK, migración inicial, `db:migrate`/`db:seed` y prueba de integración; `GET /health` informa `db: up | down | unknown` (#6).
- Scaffolding Bun + Hono + TypeScript estricto con Biome, `bun test`, estructura `src/{domain,db,web,api,ai,mcp,pdf}`, `tests/` y ruta `GET /health` con su prueba (#5).
- Planificación inicial: `CONTEXTO_PROYECTO.md`, specs, reglas para agentes, skills del proyecto, workflows de CI y backlog.
### Corregido
- Motor de precios (revisión del PR #51): la instalación no lleva descuento adicional (P-18); los accesorios se validan por categoría, activo y precio fijo (`ACCESSORY_NOT_APPLICABLE`), así una línea per_m2 ya no multiplica un accesorio por los m²; la instalación de rollers por volumen es por pieza; motorizado sin motor → `MOTOR_REQUIRED`; `quantity` ≠ 1 en per_m2 → `INVALID_QUANTITY`; el descuento efectivo nunca supera el máximo por redondeo (#11).
- Módulo IA: `notes` con precios o descuentos se descarta y se marca; el prompt (v2) ya no supone cantidad 1; el flag de producto incierto va siempre en `productId` (#43).
- `jsonb` ya no se guarda doblemente codificado con Drizzle + `Bun.SQL`; CHECK `>= 0` en todos los montos de `quotes` y en `quote_lines.extra_discount_cents` (migración `0001`); la prueba de integración usa una BD con nombre único y solo borra la que creó (#6).
### Cambiado
- Contexto v2: modelo de precios real (tablas, m², fijos, descuentos con tope), montos al centavo, repo público con datos sensibles fuera del repo (ADR-0002, ADR-0003).
