# ADR-0002: Motor de precios con tablas ancho × alto, m² y precios fijos

- **Estado:** Aceptado — 2026-12-05
- **Decide:** Jorge Izarra, con el agente arquitecto (Claude)

## Contexto
La versión 1 del diseño suponía precio por m² para todo y dejaba las tablas por medida fuera del MVP. La lista de precios real de DECORATTI (dic. 2026) muestra que rollers, cortinas y toldos se cotizan con **tablas de precio de lista por ancho × alto**, más descuentos estándar/máximo por grupo, accesorios por tramo y servicios de instalación. Las cotizaciones reales usan montos al centavo y descuento por línea.

## Decisión
- Tres modelos de precio: `grid`, `per_m2`, `fixed` (BR-02 a BR-04).
- Política de descuentos en dos niveles con tope por grupo (BR-06).
- Redondeo al centavo (BR-10). Numeración correlativa (BR-13).
- La lista se digitaliza con un agente (PDF → JSON validado) y se importa; el motor sigue siendo **puro** (sin BD).

## Consecuencias
- (+) El sistema reproduce cómo cotiza realmente el negocio; la regla del descuento máximo protege el margen.
- (+) La digitalización asistida por IA es un caso de uso fuerte para el AI Log.
- (−) Más datos que cargar y validar (≈ 21 tablas); se mitiga con importación y pruebas de datos.
- (−) Dependemos de respuestas de la dueña (P-16, P-18, P-20); se implementan opciones provisionales configurables.
