---
name: decoratti-pricing
description: Usar al tocar el motor de precios, el catálogo, totales, ITBMS, redondeo, descuentos o recargos del cotizador DECORATTI, o al escribir sus pruebas.
---
# Motor de precios DECORATTI

## Antes de empezar
Lee `specs/business-rules.md` (BR-01 a BR-15). Es la única fuente de las fórmulas. Si falta una regla, no la inventes: `[[PENDIENTE]]` + aviso en el PR.

## Reglas de implementación
- El motor vive en `src/domain/pricing/` y es **puro**: recibe líneas + catálogo/ajustes, devuelve totales. Sin BD, red, fecha actual ni `Math.random`.
- **Tres modelos** (BR-02 a BR-04): `grid` (tabla ancho × alto en pulgadas o metros), `per_m2` (con área mínima) y `fixed` (accesorios: cenefa por tramo de ancho, motores, controles, perfiles por ml, riel dos vías, bastones). Servicios de instalación según BR-05.
- Búsqueda en tabla: compara en enteros (`cm * 100` contra `pulgadas * 254`); menor columna/fila ≥ medida (provisional P-16); fuera de rango o celda null → errores `MEASURE_OUT_OF_RANGE` / `MEASURE_NOT_AVAILABLE`. Ripple Fold = Hotelero + recargo % del catálogo.
- Descuentos (BR-06): neto = lista × (1 − estándar) por componente; adicional por línea sobre el neto; **tope** = máximo del grupo (fórmula en BR-06); superar → `DISCOUNT_ABOVE_MAX`. Servicios sin descuento.
- Dinero en **centavos enteros**, porcentajes en **puntos básicos**. Prohibido `parseFloat` sobre montos y `toFixed` para calcular.
- Redondeo **al centavo, half-up** (BR-10) en cada componente neto, en el descuento adicional y en el ITBMS. Nunca al dólar.
- El orden de cálculo es el de BR-07 y BR-08. No lo cambies sin actualizar el spec.
- Devuelve `components` por línea (lista, estándar, neto) para `price_snapshot`; el cliente solo ve el precio unitario único.

## Pruebas obligatorias
1. Un caso por AC-01..AC-11 con el ID en el nombre, usando el **catálogo fixture [DEMO]** (`tests/fixtures/catalog.ts`). **Repo público: nunca copies valores reales** a pruebas, specs ni comentarios.
2. Bordes: medida exacta de columna, 1 cm por encima, máximo de tabla, celda null, área igual al mínimo, descuento exactamente en el tope y 1 bp por encima.
3. Propiedades (fast-check), AC-12: total ≥ 0; monotonía en ancho y alto; descuento efectivo ≤ máximo; determinismo.
4. Casos dorados (AC-13): `tests/golden/*.json` con el catálogo DEMO (CI) + suite real que lee `PRIVATE_DATA_DIR/golden/` y usa `test.skipIf(!process.env.PRIVATE_DATA_DIR)`. Si fallan, el spec o el catálogo están mal, no el caso: repórtalo a Jorge.
5. Pruebas de datos (AC-14) sobre la lista digitalizada: esquema, monotonía de cada tabla (una violación puede ser un error de la lista: repórtalo, no lo "corrijas").
6. Cobertura ≥ 95 % en `src/domain/pricing/`.
