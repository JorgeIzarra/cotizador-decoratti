# Criterios de aceptación

> Describe lo que `main` hace **hoy** (v1.x). Los cambios de la v2 están en [`docs/v2/diseno.md`](../docs/v2/diseno.md) y pasan aquí cuando se construyen.
> Formato Dado/Cuando/Entonces. Cada AC necesita al menos una prueba con su ID en el nombre (`test("AC-07: ...")`).
> Estado: ⬜ sin prueba · 🟨 prueba escrita · ✅ pasa en CI. Las pruebas del motor usan un **catálogo fixture [DEMO]**, nunca la lista real (repo público).

## Motor de precios
| ID | Criterio | Estado |
|---|---|---|
| AC-01 | **Dado** un roller de una línea `grid` con medida exacta de columna y fila (ej. 50" × 60"), **entonces** el precio de lista es el de esa celda. | ✅ |
| AC-02 | **Dado** una medida entre columnas/filas (ej. 139 cm = 54.7"), **entonces** se usa la siguiente medida mayor (55"). *(P-16, confirmada)* | ✅ |
| AC-03 | **Dado** una medida mayor al máximo de la tabla o en celda vacía, **entonces** se obtiene `MEASURE_OUT_OF_RANGE` / `MEASURE_NOT_AVAILABLE` y se permite precio manual marcado. | 🟨 errores probados; el precio manual no está implementado |
| AC-04 | **Entonces** el precio neto de cada componente = lista × (1 − descuento estándar de su grupo), al centavo. | ✅ |
| AC-05 | **Dado** un roller con cenefa, **entonces** se suma la cenefa del menor tramo ≥ ancho; **dado** motorizado, se suma el motor elegido. | ✅ |
| AC-06 | **Entonces** se suma el servicio de instalación correcto según categoría y si es motorizado (roller, cortina, toldo); papel y mallas no suman instalación. | ✅ |
| AC-07 | **Dado** papel solar de 50 × 60 cm, **entonces** se cobra 1.00 m²; **dado** malla de 5.35 m², la cantidad es 5.35 y el importe 5.35 × precio/m²; **dado** malla de 2.35 m², se cobran 4.00 m² (mínimo de mallas); **dado** varias piezas en una línea, se suman sus áreas y el mínimo se aplica a la suma *(provisional P-25)*. | ✅ |
| AC-08 | **Dado** cortina Ripple Fold, **entonces** el precio = tabla Hotelero de la misma colección + el recargo configurado; **dado** dos vías, se suma su cargo fijo. | ✅ |
| AC-09 | **Dado** un descuento adicional por línea dentro del tope, **entonces** se aplica sobre el neto y aparece en la línea; **si** supera el tope del grupo, `DISCOUNT_ABOVE_MAX` con el máximo permitido. | ✅ |
| AC-10 | **Entonces** ITBMS = round(7 % × subtotal) al centavo (casos: 100.00 → 7.00; 123.45 → 8.64; 50.50 → 3.54 [DEMO]). | ✅ |
| AC-11 | **Dado** zona con recargo, se suma una vez por cotización; **dado** 2 visitas extra, se suman 2 × precio de visita y la primera no se cobra. | ✅ |
| AC-12 | Propiedades: total ≥ 0; una medida mayor nunca da un precio menor; mismo input → mismo output; el descuento adicional nunca lleva la línea bajo lista × (1 − máximo), medido sobre el neto estándar redondeado (BR-10); los servicios van a lista; más descuento adicional nunca sube el total; el precio de lista coincide con una búsqueda independiente en la tabla; entradas inválidas → `PricingError`. fast-check con semilla fija (500 casos por propiedad, grupos y precios aleatorios). | ✅ `tests/pricing/properties.test.ts` (líneas con `priceLine`; `quoteTotals` de #12 no tiene propiedades propias) |
| AC-13 | **Dado** los casos dorados, **entonces** el sistema reproduce sus totales: versión pública con el catálogo DEMO (CI) y versión real con `PRIVATE_DATA_DIR` (solo local, se salta si no existe). *(P-17)* | ⬜ |

## Catálogo
| ID | Criterio | Estado |
|---|---|---|
| AC-14 | **Dado** un catálogo JSON (DEMO en el repo o real en privado), **cuando** se importa, **entonces** pasa la validación (tablas rectangulares y crecientes); para el real, una muestra de celdas coincide con el PDF (prueba local). | ✅ #15 importador y validación con el DEMO (CI); #9 lista real digitalizada en `PRIVATE_DATA_DIR/catalog/` y prueba local que compara ≥ 20 celdas y precios sueltos contra valores leídos del PDF en `PRIVATE_DATA_DIR/golden/catalog-cells.json` (se salta sin `PRIVATE_DATA_DIR`) |
| AC-15 | **Cuando** la dueña edita un precio o una celda, **entonces** se refleja en cotizaciones **nuevas** de inmediato (< 1 min). | ✅ #18: celda, precio por m²/fijo y recargo; `loadCatalog` sin caché |
| AC-16 | **Cuando** aplica "+X %" a una línea completa, **entonces** todas sus celdas suben X % (al centavo) y queda registrado quién y cuándo. | ✅ #18: vista previa + transacción, `catalog_changes` |
| AC-17 | Solo `admin` edita catálogo, descuentos estándar/máximo y ajustes. | 🟨 #18: catálogo y descuentos solo admin (403 a staff, probado); faltan accesorios, servicios, zonas y ajustes generales |

## Cotizaciones
| ID | Criterio | Estado |
|---|---|---|
| AC-18 | **Dado** una cotización existente, **cuando** cambia el catálogo, **entonces** sus montos no cambian. | ✅ |
| AC-19 | Vigencia de 15 días por defecto; al pasar la fecha queda `expired`; re-cotizar crea una nueva con precios vigentes. | ✅ |
| AC-20 | Solo las transiciones de BR-12 son válidas; editar una no-borrador → `INVALID_STATE`. | ✅ |
| AC-21 | La numeración continúa desde el valor configurado (3056, 3057…) sin duplicados, incluso con dos creaciones simultáneas. | ✅ |
| AC-22 | El historial lista todas las cotizaciones y filtra por estado; requiere sesión. | ✅ API `GET /api/quotes?status=&limit=` (#19) y vista `/` con filtro por estado (#20; muestra las 200 más recientes con aviso, [[PENDIENTE: paginación si hace falta]]), pruebas en `tests/web/quote-views.integration.test.ts` |

## IA
| ID | Criterio | Estado |
|---|---|---|
| AC-23 | **Dado** "3 roller blackout de 1.80 x 2.10 para los cuartos", **entonces** una línea: cantidad 3, 180 × 210 cm, ambiente "cuartos", categoría roller. | ✅ |
| AC-24 | **Dado** un texto sin medidas o con producto ambiguo, **entonces** se marcan `missing` / `uncertain`. | ✅ |
| AC-25 | **Si** el LLM devuelve precios o descuentos, se descartan. | ✅ |
| AC-26 | **Si** el LLM falla o devuelve JSON inválido, error claro y carga manual posible. | ✅ |
| AC-34 | **Dado** el pedido en texto libre en `/quotes/new`, **cuando** se envía, **entonces** se muestran las líneas propuestas editables (medidas en cm) con cada campo `missing`/`uncertain` marcado y su motivo; si la IA falla, el error y una línea vacía para cargarla a mano; al aprobar, las líneas sin producto, cantidad, ancho o alto válidos se devuelven marcadas. Requiere sesión. Los flags de la IA se conservan al corregir; topes en el servidor: 50 líneas, cantidad ≤ 1000, medidas ≤ 10 000 cm, textos acotados. Si varios productos coinciden, la línea muestra un selector accesible con los candidatos del catálogo; al elegir uno, la línea queda con ese `productId` y sin el flag `uncertain` de producto. El servidor vuelve a consultar el catálogo al aprobar (un id que no es candidato se descarta; sin modelo elegido la línea vuelve marcada) y al guardar (producto inexistente, inactivo, sin categoría o de otra categoría → aviso con el número de línea; la línea sin producto se rechaza) (#53). | 🟨 |

## PDF y experiencia
| ID | Criterio | Estado |
|---|---|---|
| AC-27 | El PDF reproduce su formato: encabezado con datos del negocio, cliente, número, fecha, **vigencia**, líneas con descripción y medidas, columna de descuento si aplica, total parcial, ITBMS, total general y términos y condiciones. | ✅ |
| AC-28 | Flujo completo (texto → revisar → aprobar → PDF) en viewport de teléfono (390 × 844). | ✅ `e2e/quote-flow.e2e.ts` (teléfono 390 × 844 y PC, LLM falso; CI E2E) |
| AC-29 | Flujo completo en < 10 min con la dueña (prueba manual cronometrada). | ⬜ |
| AC-33 | **Dado** el layout base y una sesión válida (admin para `/catalog`), **cuando** se solicitan `/`, `/quotes/new` o `/catalog`, **entonces** responden 200 con el shell móvil (viewport, navegación Cotizaciones/Nueva/Catálogo con la sección activa, htmx cargado y hoja de estilos servida) y enlazan entre sí; sin sesión redirigen a `/login`, y `/assets/*` se sirve sin sesión. La sección activa se distingue sin depender del color, htmx se sirve desde `/assets/` con `integrity`, al navegar con `hx-boost` el foco pasa al `main` y se anuncia la página, una ruta inexistente responde 404 dentro del shell (JSON bajo `/api` y `/mcp`) y login/sin permiso usan el shell sin navegación (#48). | 🟨 |

## MCP y Telegram
| ID | Criterio | Estado |
|---|---|---|
| AC-30 | Cada herramienta MCP responde según el contrato de `api.md` y rechaza precios o descuentos como entrada. | ✅ |
| AC-31 | Desde Telegram, un mensaje con el pedido devuelve un borrador con total y enlace al PDF. | ⬜ Pendiente (#29) |

## Infraestructura
| ID | Criterio | Estado |
|---|---|---|
| AC-32 | **Dado** el servidor en marcha, **cuando** se solicita `GET /health` sin sesión, **entonces** responde 200 con `{ ok: true, db }`: `db` = `up` si PostgreSQL responde, `down` si no responde y `unknown` si no hay `DATABASE_URL` (#6). | ✅ |
