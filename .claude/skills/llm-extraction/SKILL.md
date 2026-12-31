---
name: llm-extraction
description: Usar al trabajar en el módulo de IA que convierte texto libre en líneas de cotización (prompt, esquema Zod, cliente OpenRouter, evals) o en el bot de Telegram.
---
# Extracción con LLM

## Principios
- La IA **interpreta**; nunca calcula ni propone precios ni descuentos (BR-15).
- Salida estructurada: pide JSON (`response_format` / tool calling) y valida **siempre** con Zod (`ExtractedLine` en `specs/api.md`).
- Lo que no pase la validación no llega al motor: se reintenta 1 vez con el error de Zod; si vuelve a fallar → `AI_UNAVAILABLE` y carga manual (AC-26).
- Campos de precio o descuento en la respuesta → se eliminan (AC-25).
- Resolver `productQuery` contra el catálogo con el resolver de `src/ai/catalog.ts` (el mismo de `buscar_producto`, sin pasar por MCP); si no hay coincidencia clara → flag `uncertain`.

## Prompt
- En `src/ai/prompts/extract.md`, versionado. Incluye: catálogo resumido (categorías, líneas, colecciones, rieles, telas; **sin precios**), medidas en cm, ejemplos en español panameño ("dos roller blackout paris de 1.80 x 2.10 pa' la sala con cenefa" → 180×210, valance true; "cortina velo liso riel hotelero de dos vías" → rail hotelero, twoWay true).
- Convierte metros a centímetros (1.80 → 180); si la unidad es ambigua → `uncertain`.

## Pruebas
- **Nunca** llames al LLM real en `bun test`/CI. Usa un cliente falso con fixtures en `tests/fixtures/llm/*.json`.
- Evals con el LLM real: `scripts/evals/` + `tests/evals/cases.json` (~20 frases con la salida esperada). Corren solo con `ai-evals.yml` (manual). Guarda el resultado en `docs/evals/AAAA-MM-DD.md`.

## Configuración
- `OPENROUTER_API_KEY` y `OPENROUTER_MODEL` desde el entorno. Timeout 20 s. Nunca registres el texto completo del cliente en los logs de producción.
