# Reglas de negocio (lista de precios de dic. 2026)

> Describe lo que `main` hace **hoy** (v1.x). Los cambios de la v2 están en [`docs/v2/diseno.md`](../docs/v2/diseno.md) y pasan aquí cuando se construyen.
> Fuente: lista de precios interna y cotizaciones reales de DECORATTI (estructura en `CONTEXTO_PROYECTO.md` §8).
> **Repo público:** todos los montos y porcentajes de este documento son **[DEMO]** o ejemplos. Los valores reales viven en el catálogo privado (`PRIVATE_DATA_DIR`) y en la BD de producción. **Nunca copies valores reales aquí.**
> `[[P-xx]]` = pendiente de confirmar con la dueña (tabla §5 del contexto). Mientras tanto se implementa la opción indicada como **provisional** y se deja configurable.
> **Todo el dinero en centavos enteros. Todos los porcentajes en puntos básicos (1 % = 100 bp).**

## BR-01 Catálogo
Cada **producto** es un ítem con precio propio y pertenece a una **categoría** y a un **grupo de descuento**:
| Categoría | Ejemplos de productos | Modelo de precio |
|---|---|---|
| `roller` | Línea Económica, Paris, New York, Sheer Elegance Traslúcidas, Sheer Elegance Blackout, Shangri-La | `grid` (pulgadas) |
| `roller_volume` | Unica 1 %, Unica 3 %, Fresno (Black Out), Quebec (Black Out)… | `per_m2` (sin instalación) |
| `curtain` | Velo Liso / Blackout Elite / Velo Nube e Hilo × Riel Grabber / Hotelero / Ripple Fold | `grid` (pulgadas) |
| `awning` | Toldo Extensible M1, Vertical Screen 5 %, Vertical Lona | `grid` (la lista viene en metros, salida × ancho; se guarda en **cm enteros**, ver BR-02 y D-11) |
| `film` | 3M Prestige PR40/PR70 (48"/60"/72"), Summer Glass AP0580…, Protemax HPC/HIR/Reflectivo, Vinil Esmerilado | `per_m2` (incluye instalación) |
| `mesh` | Malla Nylon, Polietileno Beige/Gris, Mascotas Mini Rombo | `per_m2` (incluye instalación) |
Los productos pueden tener **variantes** (tela/color/tonalidad) solo descriptivas, sin efecto en precio. Relación telas ↔ líneas de roller: [[P-20]].
Los productos no se borran: se desactivan.

## BR-02 Modelo `grid` (tabla ancho × alto)
- La tabla tiene una lista ordenada de **anchos** y de **altos** (en pulgadas o en **cm enteros**; las de toldos vienen en metros en la lista y se convierten a cm al importar) y una celda de **precio de lista** por combinación; una celda vacía = medida no fabricable.
- Las medidas de entrada son centímetros **enteros ≥ 1** (vienen de la dueña o de la IA); cero, negativos, decimales o NaN → error `INVALID_MEASURE` (aplica también a `per_m2`).
- Conversión desde cm: pulgadas = cm / 2.54; metros = cm / 100. Para evitar float se compara en enteros (`cm × 100` contra `pulgadas × 254`; en tablas en cm, `cm` contra `cm`). Los toldos también se ingresan en cm (D-11).
- Selección (P-16, confirmada por la dueña): se toma la **menor columna ≥ ancho** y la **menor fila ≥ alto**.
- Si la medida supera el máximo de la tabla → error `MEASURE_OUT_OF_RANGE`; si la celda está vacía → `MEASURE_NOT_AVAILABLE`. La dueña puede entonces cargar un precio manual en la línea (queda marcado `manual_price`).
- **Ripple Fold** = precio de la tabla **Hotelero** de la misma colección **+ recargo %** configurable (tabla derivada: `derived_from` + `derived_markup_bp`).

## BR-03 Modelo `per_m2`
- Una línea tiene una o más piezas: `area_cm2 = Σ ancho_cm × alto_cm` (las piezas del mismo producto **suman sus áreas**); `area_cobrada = max(area_cm2, area_minima_cm2)`.
- El mínimo se aplica sobre la **suma** de la línea (provisional [[P-25]]: falta confirmar si va por pieza). Una línea sin piezas → `INVALID_MEASURE`.
- Área mínima: **1 m² para papel solar y esmerilado**; **4 m² para mallas de seguridad** (D-06); rollers por volumen: sin mínimo (provisional).
- En la cotización la **cantidad se expresa en m²** con 2 decimales (redondeo half-up a 0.01 m²) y el precio unitario es el precio por m² (como en sus cotizaciones de malla).

## BR-04 Modelo `fixed` y accesorios
Un producto con modelo `fixed` cobra su `list_price_cents` (centavos enteros ≥ 0); los accesorios `fixed` también. Por tramo y por metro lineal no son fijos.

| Accesorio | Precio | Aplica a |
|---|---|---|
| Cenefa | **Por tramo del ancho del roller** (36", 48", 60" … 192"): se toma el menor tramo ≥ ancho; si el ancho supera el último tramo → `MEASURE_OUT_OF_RANGE` [[PENDIENTE: confirmar con la dueña]] | Rollers |
| Motor | Por tipo (6N, 10N, Doble Fuerza 20N, batería) y nº de lienzos (1–3) | Rollers, cortinas |
| Control, cargador de batería | Fijo | Motorizados |
| Motor y control para toldo | Fijo | Toldos |
| Perfil / canaleta lateral | Por metro lineal | Rollers |
| Riel dos vías (cortina de 2 paños, apertura desde el centro) | Fijo adicional | Cortinas |
| Bastones Irisol | Fijo por tamaño | Cortinas |

## BR-05 Instalación (servicios)
| Servicio (código) | Unidad |
|---|---|
| Instalación de roller manual, dentro de Ciudad de Panamá (`roller_manual`) | por pieza |
| Instalación de roller motorizado, incluye programación (`roller_motor`) | por pieza |
| Desinstalación de roller (`roller_uninstall`) | por pieza |
| Instalación de perfiles / canaletas (`profiles`) | por juego |
| Instalación de cortina manual / motorizada (`curtain_manual`, `curtain_motor`) | por cortina |
| Instalación de toldo manual / motorizado (`awning_manual`, `awning_motor`) | por toldo |
- Precios: en el catálogo (DEMO en el repo, reales en privado).
- Papel y mallas **no** llevan servicio de instalación: ya está incluido en su $/m².
- Rollers por volumen: la instalación se cobra aparte **por pieza** (nº de piezas de la línea), no por m².
- Los servicios **no llevan descuento**, ni el estándar ni el adicional por línea: se cobran a lista (decisión de Jorge, 2026-12-06).

## BR-06 Descuentos
Cada **grupo de descuento** tiene `standard_bp` ("cotizar con", descuento estándar sobre el precio de lista) y `max_bp` ("descuento máximo"). Grupos: rollers (dos grupos según línea), cortinas, toldos, cenefas/motores/controles, perfiles, papel, mallas, rollers por volumen. **Los porcentajes reales están en el catálogo privado.**
1. **Precio neto de un componente** = precio de lista × (1 − estándar), redondeado al centavo.
2. **Descuento adicional por línea** (opcional, ingresado por la dueña, visible en el PDF) se aplica sobre el neto.
3. **Tope** (fórmula provisional [[P-18]]: falta que la dueña confirme que el máximo se mide sobre la lista y los porcentajes reales): el descuento efectivo total sobre la lista no puede superar el máximo del grupo:
   `(1 − estándar) × (1 − adicional) ≥ (1 − máximo)` → ejemplo [DEMO] con estándar 40 % y máximo 50 %: adicional máximo ≈ 16.67 %.
   Si la línea mezcla grupos (roller + cenefa + motor), el tope se calcula por componente y se usa el **menor**.
4. Intentar superar el tope → error `DISCOUNT_ABOVE_MAX` con el máximo permitido. **La IA nunca propone descuentos.**
   En enteros: adicional máximo (bp) = ⌊(máximo − estándar) × 10000 / (10000 − estándar)⌋ (con estándar 100 % el tope es 100 %). Los servicios no tienen grupo y no entran en el cálculo del tope.
5. Un descuento adicional que no sea un entero entre 0 y 10000 bp → `INVALID_DISCOUNT`; una cantidad de piezas que no sea un entero ≥ 1 → `INVALID_QUANTITY` (en `per_m2` la cantidad son las piezas: solo se admite 1).
6. Accesorios: solo los activos de la categoría del producto y con precio fijo (la cenefa va por su tramo); si no, `ACCESSORY_NOT_APPLICABLE` (también cenefa o dos vías en un producto sin ese accesorio; las líneas `per_m2` no llevan accesorios). Una línea motorizada sin motor elegido → `MOTOR_REQUIRED`.

## BR-07 Cálculo de una línea
```
componentes   = producto (grid | per_m2 | fixed) + accesorios + servicio de instalación
neto_i        = round(lista_i × (1 − estándar_i))         # componentes con grupo (producto y accesorios)
base_desc     = Σ neto_i × piezas                          # per_m2: round(neto/m² × m²), m² con 2 decimales
servicios     = precio_servicio × piezas                   # a lista, sin descuento (BR-05)
unitario      = Σ neto_i + precio_servicio                 # precio único por pieza; per_m2: neto/m²
subtotal_lín  = base_desc + servicios
desc_adic     = min(round(base_desc × adicional),          # ≤ tope (BR-06); nunca sobre servicios
                    base_desc − Σ ⌈lista_i × piezas × (1 − máximo_i)⌉)
total_línea   = subtotal_lín − desc_adic
```
El desglose de componentes se guarda en `price_snapshot` (no se muestra al cliente).

## BR-08 Cálculo de la cotización
```
subtotal  = Σ total_línea + recargo_zona + visitas_extra × precio_visita
itbms     = round(subtotal × 7 %)
total     = subtotal + itbms
```
Casos de prueba: 100.00 → 7.00; 123.45 → 8.64; 50.50 → 3.54 [DEMO]. Se verificó contra cotizaciones reales (valores en `PRIVATE_DATA_DIR`).

**Contrato en el motor** (`src/domain/pricing`, puro, todo en enteros):
```ts
quoteTotals(
  lines: { totalCents: number }[],          // resultados de priceLine o de price_snapshot congelado
  settings: {
    zoneSurchargeCents: number;             // zones.surcharge_cents de la zona de la cotización; 0 sin zona
    extraVisits: number;                    // visitas además de la primera (quotes.extra_visits)
    visitPriceCents: number;                // settings.visit_price_cents
    itbmsBp: number;                        // settings.itbms_bp (700 = 7 %)
  },
): QuoteAmounts  // { linesTotalCents; zoneSurchargeCents; visitsCents; subtotalCents; itbmsCents; totalCents }
itbmsCents(subtotalCents, itbmsBp)          // round(subtotal × itbmsBp / 10 000) half-up
```
Los campos de `QuoteAmounts` son las columnas homónimas de `quotes`; el `QuoteTotals` de la API (`specs/api.md`) = `lines[]` + `QuoteAmounts`. `extraVisits` negativo o no entero → `PricingError("INVALID_QUANTITY")` (4xx). Montos o ajustes negativos o no enteros, `itbmsBp` > 10 000 o un monto (suma de líneas, visitas, subtotal o total) mayor que 2 147 483 647 (int4 de `quotes`) → `Error` genérico (dato inválido, 500), nunca `PricingError`. No hay descuento a nivel de cotización: zona y visitas se cobran completas. Quien llama lee la zona y los ajustes de la BD.

## BR-09 Zona y visitas
- Recargo **fijo por cotización** según zona: Ciudad de Panamá $0; Panamá Oeste, Colón, Interior: [DEMO] hasta [[P-06]].
- Primera visita de medición **gratis**; cada adicional: [DEMO] $15 hasta [[P-06]].

## BR-10 Redondeo
- **Al centavo, half-up**, en cada componente neto, en el descuento adicional y en el ITBMS. Nunca al dólar.
- Internamente todo en enteros (centavos, cm², puntos básicos). Prohibido float para dinero.
- El doble redondeo (neto y luego adicional) podría pasar el máximo por menos de un centavo: el descuento adicional en centavos se limita para que cada componente nunca quede por debajo de ⌈lista × (1 − máximo)⌉ (AC-12).
- **El máximo del grupo limita el descuento adicional**; el neto estándar se redondea half-up según BR-06.1 y no se ajusta al máximo (decisión de Jorge, 2026-12-06, P-18). Con estándar = máximo (o casi) esa diferencia de redondeo queda aceptada: en `grid`/`fixed` es < ½ centavo por componente y pieza; en `per_m2` es hasta ½ centavo por m² y componente más ½ centavo del redondeo de la línea, así que crece con el área. Ejemplos [DEMO] con 30 %/30 %: lista 0.13 → neto 0.09; malla 12.33/m² en 100 m² → 863.00 contra 863.10 (0.10 de diferencia).

## BR-11 Vigencia y congelado de precios
- Vigencia por defecto **15 días** desde la emisión (`settings.validity_days`, editable por cotización). Se muestra en el PDF.
- La fecha de emisión es la de **America/Panama** (el servidor corre en UTC). `valid_until` es el **último día válido**: vence cuando la fecha de Panamá es posterior (`valid_until < hoy`).
- Cada línea guarda copia de precios, descuentos y desglose (`price_snapshot`: la entrada al motor y su resultado). Cambiar el catálogo **no** altera cotizaciones existentes; solo editar un borrador recalcula sus líneas con el catálogo vigente.
- Vencida → estado `expired` (se aplica al leer o cambiar cotizaciones, sin tarea programada); se puede **re-cotizar** con precios vigentes (crea una nueva cotización, con número nuevo, una copia de los datos del cliente y las mismas líneas de entrada).

## BR-12 Estados
```
draft → sent → accepted
              ↘ rejected
draft / sent → expired (automático por fecha)
```
Solo `draft` es editable. `accepted`, `rejected` y `expired` son finales.

## BR-13 Numeración
Correlativa, entera, sin huecos por cotización emitida, continuando la de la dueña. Inicial configurable (provisional **3056**, [[P-22]]: falta confirmar el número; la vendedora ya está resuelta).
El número se asigna al **crear el borrador**: se toma y avanza `settings.next_quote_number` con bloqueo de fila en la misma transacción que la cotización y sus líneas (sin `SEQUENCE`, que deja huecos al deshacer). Una creación rechazada no consume número. Sin ese ajuste la creación falla (correr `bun run db:seed`).

## BR-14 Documento (PDF)
- Encabezado: "Cotización", nombre del negocio, teléfonos, correo, RUC, vendedora y logo, leídos de `settings.company_header` (cargado desde la configuración privada; en el repo: el encabezado público de `src/pdf/company.json`).
- Datos: cliente (nombre, proyecto/dirección), número, fecha, **vigencia**.
- Tabla: Artículo (descripción + medidas + tela) · Cantidad · Precio · Descuento (si hay) · Importe. Agrupación por ambiente opcional. La tela es `quote_lines.fabric` (#60) y se imprime en el detalle después de las medidas como "Tela: …".
- Totales: Total parcial · ITBMS (7 %) · Total General.
- Términos y condiciones (texto de D-13 en `CONTEXTO_PROYECTO.md`): abono 60 % no reembolsable, saldo 40 % al instalar, descargo de instalación, garantía 1 año, inspección $25, tiempos de entrega 7/15 días hábiles.
- Detalle (#24, ADR-0004):
  - `settings.company_header` = `{ name, phones, email, taxId, terms?, logo? }` (`terms`: lista de 1–30 párrafos con el texto exacto de los términos; si falta, el texto del repo, que cubre todos los puntos de D-13); la vendedora sale de `settings.seller_name`; si está vacía, ausente o es el valor [DEMO] del seed anterior («Vendedor DEMO»), el PDF usa la **vendedora pública** (`seller` de `src/pdf/company.json`; P-22, confirmada por Jorge el 2026-12-13), así la BD ya sembrada de Render no necesita re-seed; el seed DEMO guarda esa misma. `bun run db:seed` lo carga desde `$PRIVATE_DATA_DIR/company.json` (`{ name, phones, email, taxId, terms?, logo?, seller? }`; `seller` actualiza `seller_name` y manda sobre la pública) si existe, y lo actualiza; si no, deja el **encabezado público** de Decoratti versionado en `src/pdf/company.json` (público por decisión de Jorge, 2026-12-12; ADR-0003). Al generar el PDF, un `company_header` ausente, inválido o el [DEMO] del seed anterior (`name: "Negocio DEMO"`) se sustituye por el público (así la BD ya sembrada de Render no necesita re-seed). Logo (P-08): `logo` es solo el nombre de un archivo PNG/JPEG (p. ej. `logo.png`, sin rutas) que se busca primero en `$PRIVATE_DATA_DIR` y luego en `public/assets/` (el público es `logo-decoratti.png`), se lee al generar cada PDF y se dibuja a la izquierda del encabezado. Si el logo configurado falta o no está en ninguna de las dos carpetas (p. ej. el privado en Render), se usa el público. Sin logo (ni el público disponible, o imagen inválida) no se dibuja ningún marcador: el nombre del negocio va grande a la izquierda y los demás datos a la derecha.
  - Se imprimen los montos **congelados** de la cotización, nunca se recalculan. Fechas como "23 nov. 2026"; montos como "1.234,56 $".
  - Línea: la descripción guardada se parte en título ("Suministro e instalación de …") y detalle (ambiente · medidas · motorizado/cenefa/dos vías). Cantidad en piezas, o en m² con dos decimales si la unidad es `m2` (Precio = precio por m²).
  - La columna Descuento aparece solo si alguna línea tiene descuento adicional; en las demás líneas muestra "—".
  - Si hay recargo por zona o visitas adicionales (BR-09), van como filas propias antes del Total parcial, que es el subtotal (BR-08). La etiqueta del ITBMS usa `settings.itbms_bp`.
  - Se descarga en cualquier estado (también borrador o vencida); `Cache-Control: no-store`. Caracteres fuera de WinAnsi se reemplazan por `?`.

## BR-15 IA
- La IA **solo extrae**: ambiente, producto (texto tal como lo dijo, que incluye la colección/línea si la menciona), categoría, tela/color, riel, cantidad, ancho, alto, motorizado, tipo de motor si lo menciona, cenefa, dos vías, notas.
- **Nunca** precios ni descuentos: si los devuelve, se descartan.
- El **código** (no el LLM) resuelve el producto contra los productos activos del catálogo con el resolver de `src/ai/catalog.ts`, el mismo que usa la herramienta MCP `buscar_producto`; varias coincidencias → `candidates` para que la dueña elija (#53); sin coincidencia única → `uncertain`. Cambió en #21: el spec inicial decía que la IA llamaba a `buscar_producto` por MCP; la extracción web usa el resolver directamente y MCP queda para clientes externos. Campos ausentes → `missing`. La dueña siempre revisa y aprueba.
