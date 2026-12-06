# Historial de cambios
Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versionado semántico.

## [Unreleased]
### Añadido
- Scaffolding Bun + Hono + TypeScript estricto con Biome, `bun test`, estructura `src/{domain,db,web,api,ai,mcp,pdf}`, `tests/` y ruta `GET /health` con su prueba (#5).
- Planificación inicial: `CONTEXTO_PROYECTO.md`, specs, reglas para agentes, skills del proyecto, workflows de CI y backlog.
### Cambiado
- Contexto v2: modelo de precios real (tablas, m², fijos, descuentos con tope), montos al centavo, repo público con datos sensibles fuera del repo (ADR-0002, ADR-0003).
