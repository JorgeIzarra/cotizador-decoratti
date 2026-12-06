# Historial de cambios
Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versionado semántico.

## [Unreleased]
### Añadido
- Motor de precios puro: tablas ancho × alto (pulgadas o cm, menor columna/fila ≥ medida, Ripple Fold derivado de Hotelero), precio por m² con área mínima y precios fijos, con catálogo fixture [DEMO] (#10).
- Scaffolding Bun + Hono + TypeScript estricto con Biome, `bun test`, estructura `src/{domain,db,web,api,ai,mcp,pdf}`, `tests/` y ruta `GET /health` con su prueba (#5).
- Planificación inicial: `CONTEXTO_PROYECTO.md`, specs, reglas para agentes, skills del proyecto, workflows de CI y backlog.
### Cambiado
- Contexto v2: modelo de precios real (tablas, m², fijos, descuentos con tope), montos al centavo, repo público con datos sensibles fuera del repo (ADR-0002, ADR-0003).
