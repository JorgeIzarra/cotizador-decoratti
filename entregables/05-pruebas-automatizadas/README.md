# 5. Pruebas automatizadas

Resultado local del 2026-12-16 con `bun test` sobre PostgreSQL 16: **441 pruebas pasan, 0 fallan, en 28 archivos**. Las pruebas ligadas a un criterio de aceptación llevan su ID en el nombre (`test("AC-07: …")`, ver [acceptance-criteria](../12-specs/acceptance-criteria.md)).

## Cómo corren (CI de GitHub Actions)

| Workflow | Qué hace |
|---|---|
| [`ci.yml`](../../.github/workflows/ci.yml) | Biome (lint), `tsc --noEmit` (tipos) y `bun test --coverage` con PostgreSQL en cada PR y en `main`. |
| [`e2e.yml`](../../.github/workflows/e2e.yml) | Pruebas de punta a punta con Playwright en teléfono (390×844) y PC ([`e2e/`](../../e2e/)): login, dictado → revisión → cotización → PDF, y que nada se desborde. |
| [`security.yml`](../../.github/workflows/security.yml) | gitleaks (secretos) y bloqueo de datos privados del negocio (el repo es público, ADR-0003). |
| [`ai-evals.yml`](../../.github/workflows/ai-evals.yml) | Evals de la extracción con IA ([`scripts/evals/`](../../scripts/evals/), resultados en [`docs/evals/`](../../docs/evals/)). |

## Tipos de prueba

- **Unitarias:** motor de precios, validación, PDF, vistas (ver [07-pruebas-unitarias](../07-pruebas-unitarias/README.md)).
- **De propiedades** con fast-check: [`tests/pricing/properties.test.ts`](../../tests/pricing/properties.test.ts) (AC-12: montos enteros y ≥ 0, el descuento nunca supera el máximo, una medida mayor nunca da un precio menor, etc.).
- **De integración** con PostgreSQL real (`*.integration.test.ts`): cotizaciones, catálogo, PDF, servidor MCP.
- **E2E** con Playwright: [`e2e/quote-flow.e2e.ts`](../../e2e/quote-flow.e2e.ts) y [`e2e/layout.e2e.ts`](../../e2e/layout.e2e.ts).
- **Manuales** en producción: [pruebas-manuales.md](pruebas-manuales.md) (10 casos definidos para probar en Render; los resultados de los casos 1 y 2 están registrados, del 3 al 10 siguen pendientes).

## Reproducir

```bash
docker compose up -d db && bun run db:migrate
bun run check        # lint + tipos + pruebas
bunx playwright test # E2E
```
