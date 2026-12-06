# Historial de cambios
Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versionado semántico.

## [Unreleased]
### Añadido
- Módulo IA: `POST /api/extract` convierte texto libre en líneas validadas con Zod vía OpenRouter (prompt versionado sin precios, 1 reintento, `AI_UNAVAILABLE` → carga manual, descarte de precios/descuentos, flags `missing`/`uncertain`) (#21).
- PostgreSQL 16 local (`docker-compose.yml`), Drizzle ORM con el driver nativo `Bun.SQL`, esquema del modelo de datos v2 con sus CHECK y FK, migración inicial, `db:migrate`/`db:seed` y prueba de integración; `GET /health` informa `db: up | down | unknown` (#6).
### Corregido
- `jsonb` ya no se guarda doblemente codificado con Drizzle + `Bun.SQL`; CHECK `>= 0` en todos los montos de `quotes` y en `quote_lines.extra_discount_cents` (migración `0001`); la prueba de integración usa una BD con nombre único y solo borra la que creó (#6).
- Scaffolding Bun + Hono + TypeScript estricto con Biome, `bun test`, estructura `src/{domain,db,web,api,ai,mcp,pdf}`, `tests/` y ruta `GET /health` con su prueba (#5).
- Planificación inicial: `CONTEXTO_PROYECTO.md`, specs, reglas para agentes, skills del proyecto, workflows de CI y backlog.
### Cambiado
- Contexto v2: modelo de precios real (tablas, m², fijos, descuentos con tope), montos al centavo, repo público con datos sensibles fuera del repo (ADR-0002, ADR-0003).
