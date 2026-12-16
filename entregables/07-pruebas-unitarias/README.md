# 7. Pruebas unitarias

Escritas con TDD (primero la prueba que falla). El motor de precios exige ≥ 95 % de cobertura: **`src/domain/pricing/index.ts` tiene 99.53 % de líneas y 96.67 % de funciones** (`bun test --coverage tests/pricing`, 2026-12-16).

| Archivo | Pruebas | Qué cubre |
|---|---:|---|
| [`tests/pricing/engine.test.ts`](../../tests/pricing/engine.test.ts) | 31 | Motor de precios: tablas por medida, m², fijos, redondeo half-up al centavo (BR-10) |
| [`tests/pricing/line.test.ts`](../../tests/pricing/line.test.ts) | 30 | Precio de una línea: accesorios, motor obligatorio, cenefa, descuentos con tope (BR-06) |
| [`tests/pricing/totals.test.ts`](../../tests/pricing/totals.test.ts) | 9 | Totales, ITBMS y recargos (AC-10, AC-11) |
| [`tests/pricing/properties.test.ts`](../../tests/pricing/properties.test.ts) | 12 | Propiedades con fast-check (AC-12) |
| [`tests/catalog/validate.test.ts`](../../tests/catalog/validate.test.ts) | 18 | Validación del catálogo importado |
| [`tests/quotes/domain.test.ts`](../../tests/quotes/domain.test.ts) | 4 | Estados de la cotización (borrador → enviada → aceptada/rechazada) |
| [`tests/ai.extract.test.ts`](../../tests/ai.extract.test.ts) | 23 | Extracción con IA: esquema Zod, resolución de productos, sugerencias parciales |
| [`tests/ai.fake.test.ts`](../../tests/ai.fake.test.ts) · [`tests/ai.openrouter.test.ts`](../../tests/ai.openrouter.test.ts) | 7 | Cliente LLM falso y de OpenRouter |
| [`tests/auth.test.ts`](../../tests/auth.test.ts) | 25 | Sesión, roles, origen de las peticiones, cierre de sesión |
| [`tests/pdf/document.test.ts`](../../tests/pdf/document.test.ts) · [`render.test.ts`](../../tests/pdf/render.test.ts) · [`logo.test.ts`](../../tests/pdf/logo.test.ts) | 32 | PDF de la cotización |
| [`tests/web/extract-view.test.ts`](../../tests/web/extract-view.test.ts) | 36 | Pantalla de revisión de líneas (motor, cenefa, accesorios) |
| [`tests/web/layout.test.ts`](../../tests/web/layout.test.ts) | 15 | Layout, navegación, estilos, assets |
| [`tests/evals.score.test.ts`](../../tests/evals.score.test.ts) | 12 | Puntuación de los evals de IA |

Las de integración (con PostgreSQL) y las E2E están en [05-pruebas-automatizadas](../05-pruebas-automatizadas/README.md).
