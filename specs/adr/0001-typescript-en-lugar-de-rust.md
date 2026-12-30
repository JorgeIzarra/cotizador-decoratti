# ADR-0001: TypeScript + Bun en lugar de Rust

- **Estado:** Aceptado — 2026-12-05
- **Decide:** Jorge Izarra, con recomendación del agente arquitecto (Claude)

## Contexto
La arquitectura original proponía Rust (Axum, sqlx, Askama, Typst). Al planificar:
- La primera versión tenía que estar lista en 11 días.
- Jorge no tiene experiencia en Rust; sí en Python y en Bun + Hono.
- Jorge necesita entender y poder explicar el código que escriben los agentes.
- La integración con MCP y Telegram tiene SDKs maduros en TypeScript.

## Decisión
Bun + TypeScript estricto + Hono + htmx + PostgreSQL/Drizzle + Zod + SDK MCP TS + grammY.

## Consecuencias
- (+) Jorge puede revisar y entender el código generado por los agentes.
- (+) Menor riesgo de bloqueo por errores de compilación desconocidos.
- (+) Un solo lenguaje para web, IA, MCP y bot.
- (−) Se pierde el objetivo personal de aprender Rust en este proyecto.
- (−) Menor garantía de tipos que Rust; se compensa con `strict`, Zod y pruebas de propiedades.
- Se mantiene PostgreSQL de la arquitectura original (ver R-15 en `CONTEXTO_PROYECTO.md`).
