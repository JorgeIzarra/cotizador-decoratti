# ADR-0001: TypeScript + Bun en lugar de Rust

- **Estado:** Aceptado — 2026-12-05
- **Decide:** Jorge Izarra (director), con recomendación del agente arquitecto (Claude)

## Contexto
La arquitectura original proponía Rust (Axum, sqlx, Askama, Typst). Al planificar:
- Quedan 11 días hasta la entrega (16 dic).
- El director no tiene experiencia en Rust; sí en Python y en Bun + Hono.
- El 60 % de la nota depende de presentar y **responder preguntas sobre el código**.
- La integración con MCP y Telegram tiene SDKs maduros en TypeScript.

## Decisión
Bun + TypeScript estricto + Hono + htmx + PostgreSQL/Drizzle + Zod + SDK MCP TS + grammY.

## Consecuencias
- (+) El director puede revisar, entender y defender el código generado por los agentes.
- (+) Menor riesgo de bloqueo por errores de compilación desconocidos.
- (+) Un solo lenguaje para web, IA, MCP y bot.
- (−) Se pierde el objetivo personal de aprender Rust en este proyecto.
- (−) Menor garantía de tipos que Rust; se compensa con `strict`, Zod y pruebas de propiedades.
- Se mantiene PostgreSQL de la arquitectura original (ver R-15 en `CONTEXTO_PROYECTO.md`).
