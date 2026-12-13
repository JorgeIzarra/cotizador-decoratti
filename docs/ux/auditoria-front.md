# Auditoría visual y de UX del front — previa a la demo (16 dic 2026)

> Alcance: solo diagnóstico. No se cambió código de la app. Datos y precios: catálogo **[DEMO]** (`data/catalog-demo`), BD aislada `decoratti_uxaudit_e2e`, `LLM_MODE=fake`.
> Método: skill *impeccable* (`critique` + `audit`) contra `PRODUCT.md` y `DESIGN.md`, recorrido completo con Playwright a **390×844** (teléfono, iPhone 13) y **1440×900**, más el detector `detect.mjs` sobre `src/web` y `public/assets`.
> Capturas en [`capturas/`](capturas/) con sufijo `-390` o `-1440`. Las de página completa muestran la cabecera y la barra inferior en su sitio natural (se desactivó `position: fixed/sticky` solo para la foto); las `*-viewport` son lo que ve la dueña sin desplazarse.

## Resumen

| | |
|---|---|
| **Salud de diseño (Nielsen)** | **26/40** — aceptable: base sólida, fallan la recuperación de errores y la consistencia entre pantallas |
| **Salud técnica (audit)** | **15/20** — buena: a11y y rendimiento bien; responsive con dos roturas reales en el teléfono |
| **¿Parece hecho por IA?** | No en conjunto. La identidad de DESIGN.md (blanco muro, ciruela, sistema) se respeta. Dos *tells*: bordes laterales de color en avisos (detector: `extract.css:93`, `quotes.css:145`) |
| **P0** (rompe la demo) | 2 |
| **P1** (se nota) | 7 |
| **P2** (pulido) | 8 |

**Lo que funciona y hay que conservar**
- La barra inferior de 3 destinos con «Nueva» rellena en la zona del pulgar, iconos siempre con texto y subrayado en la pestaña activa (no depende del color). Exactamente lo que pide DESIGN.md.
- Tipografía de 18 px, cifras tabulares en montos y objetivos táctiles ≥ 48 px: el sondeo no encontró ningún botón, enlace o campo visible por debajo de 48 px.
- El estado vacío del historial enseña el siguiente paso con una sola acción (`03-historial-vacio`). La frase «Los precios los calcula el sistema, no la IA» refuerza la regla de oro en el momento justo.

---

## Hallazgos priorizados

### P0 — rompen la demo

#### P0-1 · Detalle de cotización: «Vigente hasta» y «Visitas extra» se montan en el teléfono
- **Pantalla:** `/quotes/:id` (borrador), 390 px. ![](capturas/10b-detalle-borrador-viewport-390.png)
- **Qué pasa:** las etiquetas se pegan («Vigente hastaVisitas extra») y el campo de fecha (37→228 px) queda debajo del de visitas (145→245 px). Es la pantalla central de la demo y se ve en el primer desplazamiento.
- **Por qué:** `.line-measures` es una rejilla de **3** columnas (pensada para cantidad/ancho/alto) reutilizada con **2** hijos; el `input[type=date]` tiene un ancho mínimo propio mayor que 1/3 de la columna.
- **Cambio:** clase propia `.pair` de 2 columnas (`grid-template-columns: repeat(2, minmax(0, 1fr))`) con `min-width: 0` en los inputs, y en < 360 px una sola columna. No reutilizar `.line-measures` fuera de la línea.

#### P0-2 · El PDF del cliente sale con un recuadro punteado que dice «LOGO»
- **Pantalla:** PDF (`/quotes/:id/pdf`). ![](capturas/22-pdf.png)
- **Por qué importa:** es lo único que ve el cliente final. `src/pdf/render.ts:23-29` dibuja **siempre** el marcador, aunque haya encabezado privado; con P-08 todavía pendiente, en la demo se verá un hueco de plantilla.
- **Cambio:** si no hay logo configurado, no dibujar el recuadro y poner el nombre del negocio grande a la izquierda (mismo bloque). Cuando llegue P-08, cargar la imagen desde `PRIVATE_DATA_DIR`. No tocar el formato de montos del PDF (`303,00 $`): es el de sus cotizaciones, a propósito.

### P1 — se notan

#### P1-1 · Catálogo en el teléfono: la página se desborda a lo ancho (515 px en un viewport de 390)
- **Pantalla:** `/catalog`, 390 px. ![](capturas/17-catalogo-390.png)
- **Por qué:** `catalog-admin.tsx` no carga `extract.css`, que es donde vive `.field input { width: 100% }`. En `.pair` (1fr 1fr) los inputs toman su ancho intrínseco y empujan la página. La dueña puede abrir el catálogo desde el teléfono y toda la pantalla se mueve de lado.
- **Cambio:** mover `.field`, `.field input/select/textarea` a `app.css` (una sola fuente) y `min-width: 0` en los hijos de `.pair`.

#### P1-2 · Selector de producto ambiguo: se marca el campo equivocado
- **Pantalla:** nueva cotización con «velo». ![](capturas/06-selector-ambiguo-390.png) ![](capturas/07-validacion-faltan-datos-390.png)
- **Qué pasa:** la marca («Revisar» en ámbar y luego «Falta» en rojo) cae en **Producto**, que ya está bien escrito, mientras que **Modelo del catálogo**, que es lo que hay que tocar, queda neutro. La dueña corrige el texto en vez de elegir el modelo.
- **Cambio:** en `ProductChoice` mostrar el flag de `productId` **en el select** (borde, `aria-invalid`, mensaje «Elige uno de los N modelos») y dejar Producto sin marca cuando el único problema es la ambigüedad. Opcional y mejor en el teléfono: radios grandes con el nombre de cada modelo en lugar del `<select>` (son 2-4 opciones, ≤ 4).

#### P1-3 · Descuento por encima del máximo: el error sale arriba y el valor escrito se pierde
- **Pantalla:** detalle, descuento 90 %. ![](capturas/11-descuento-sobre-maximo-390.png)
- **Qué pasa:** el aviso aparece encima de la página, lejos del campo, y el campo vuelve a `0`: la dueña no ve qué número estaba mal. Es justo el momento de la demo en que se muestra la regla BR-06.
- **Cambio:** volver a pintar el valor enviado en el input, `aria-invalid` + mensaje bajo el campo («Máximo 14.28 %: escribiste 90 %»). El aviso de arriba puede quedarse como resumen.

#### P1-4 · Detalle de cotización: el total está al fondo, detrás de un formulario de cliente
- **Pantalla:** detalle a 390 px. ![](capturas/10b-detalle-borrador-viewport-390.png) ![](capturas/10-detalle-borrador-390.png)
- **Por qué:** el primer viewport es título + ayuda + nombre/teléfono/dirección vacíos. El monto (lo que el cliente pregunta) aparece tras ~2 pantallas de desplazamiento. Contradice el principio 3 de PRODUCT.md («Los números se leen, no se descubren»).
- **Cambio:** bajo el título, un resumen compacto: estado + cliente + **Total grande con cifras tabulares**. Los datos de cliente y vigencia en un `<details>` («Datos del cliente») cerrado si el nombre ya existe. Quitar la frase de ayuda del encabezado o acortarla.

#### P1-5 · Avisos y errores con tres estilos distintos, dos con borde lateral
- **Pantallas:** `.alert` en nueva cotización (`21-pedido-vacio`), `.notice` en detalle (`12-recalculada`, `13-detalle-enviada`), `.alert` en catálogo.
- **Qué pasa:** `extract.css` y `quotes.css` usan banda izquierda de 4 px (prohibido en DESIGN.md/impeccable; el detector lo marca), `catalog.css` usa borde completo rojo con texto rojo. Tres lenguajes para lo mismo.
- **Cambio:** un único `.alert` / `.notice` en `app.css`: borde de 1 px del color de estado, fondo lavado, icono + texto en tinta (el color no es la única señal), sin banda lateral.

#### P1-6 · Campos de captura casi invisibles al sol
- **Pantallas:** nueva cotización y detalle (comparar con login). ![](capturas/05-lineas-propuestas-390.png) ![](capturas/01-login-390.png)
- **Por qué:** en `extract.css` el borde de los inputs es `--line` (L 0.88 sobre lino ≈ 1.3:1). WCAG 1.4.11 pide ≥ 3:1 para el contorno de un control. El login usa `--ink-muted` y se ve bien: es otra inconsistencia.
- **Cambio:** borde de input `--ink-muted` (o un nuevo `--line-strong` ≥ 3:1) en todas las vistas, desde `app.css`.

#### P1-7 · Fechas en ISO (`2026-12-26`) en historial y detalle
- **Pantallas:** `14-historial-390`, `13-detalle-enviada-390`.
- **Por qué:** la dueña no lee ISO; además parte la línea a mitad de fecha («2026-12-» / «11») en 390 px, y el PDF ya dice «26 dic. 2026».
- **Cambio:** formatear igual que el PDF (`11 dic 2026`) con un helper compartido y `white-space: nowrap` en la fecha.

### P2 — pulido

| # | Pantalla | Qué | Cambio |
|---|---|---|---|
| P2-1 | Login (`01-login`) | El `h1` queda pegado a «Correo», no hay contexto de qué app es, botón estrecho a la izquierda | `PageHeader` con una línea («Cotizador de persianas y cortinas»), botón a todo el ancho en el teléfono |
| P2-2 | Nueva cotización (`05`, `06`) | Hueco grande entre «Interpretar pedido» y «Líneas propuestas» (el indicador ocupa espacio aunque esté oculto) | indicador dentro del botón (texto «Interpretando…») o `display:none` hasta que actúe; `hx-swap="innerHTML show:#review:top"` para llevar la vista a las líneas |
| P2-3 | Línea propuesta (`05`) | «Cantidad (u)» se parte en dos renglones y desalinea los tres campos | etiqueta «Cant.» o `align-items: end` en `.line-measures` |
| P2-4 | Línea propuesta (`05`) | Texto suelto «Manual» al final de la tarjeta | «Accionamiento: manual» (y así con riel/cenefa) |
| P2-5 | Historial (`14-historial`) | Solo «Borrador» tiene color; Enviada/Aceptada/Rechazada/Vencida son el mismo gris | un tono por estado con el texto siempre presente (aceptada = verde oscuro, rechazada/vencida = óxido lavado, enviada = latón lavado con texto en tinta) |
| P2-6 | Detalle enviada (`13`) | «Descargar PDF», la acción que cierra la visita, es secundaria y queda al fondo | fuera del borrador, «Descargar PDF» como primaria; los cambios de estado como secundarios |
| P2-7 | Detalle a 1440 (`10-detalle-borrador-1440`) | Campos de 860 px de ancho para un nombre o un teléfono | en ≥ 1024 px, dos columnas: formulario a la izquierda, resumen y total *sticky* a la derecha |
| P2-8 | Catálogo (`17-catalogo`) | 8 bloques de descuentos por grupo, cada uno con su botón «Guardar descuentos»: lista larguísima | tabla compacta grupo / estándar / máximo con un solo botón, o un `<details>` por grupo |

### No capturado (y por qué)
- **«La IA no está disponible»**: con `LLM_MODE=fake` no se puede forzar; por código usa el mismo `.alert` (P1-5 aplica).
- **403 «No tienes permiso»**: requiere un usuario no admin; por código es `h1` + párrafo sin `PageHeader` (mismo problema que P2-1).
- Sin prueba con lector de pantalla real; la revisión de a11y es de código (landmarks, `aria-current`, `aria-live`, foco tras `hx-boost`: correctos).

---

## Puntuaciones

**Nielsen (critique)**

| # | Heurística | Nota | Clave |
|---|---|---|---|
| 1 | Visibilidad del estado | 3 | indicador de IA y avisos de guardado; falta llevar la vista al resultado (P2-2) |
| 2 | Lenguaje del usuario | 3 | buen español de la dueña; fechas ISO (P1-7), «u», «Manual» suelto |
| 3 | Control y libertad | 2 | «Quitar línea» sin deshacer; el error de descuento borra lo escrito (P1-3) |
| 4 | Consistencia | 2 | tres estilos de aviso, dos de borde de input, estilos repartidos por página (P1-5, P1-6) |
| 5 | Prevención de errores | 3 | máximo visible bajo el descuento, fecha mínima, topes |
| 6 | Reconocer antes que recordar | 3 | iconos con texto, filtros visibles |
| 7 | Flexibilidad | 2 | sin atajos; una línea a la vez |
| 8 | Estética minimalista | 3 | limpio; el detalle prioriza el formulario sobre el total (P1-4) |
| 9 | Recuperación de errores | 2 | marca en el campo equivocado (P1-2), error lejos del campo (P1-3) |
| 10 | Ayuda | 3 | ayudas en línea útiles («Déjalo vacío si esa medida no se fabrica») |
| | **Total** | **26/40** | aceptable |

**Audit técnico**

| Dimensión | Nota | Clave |
|---|---|---|
| Accesibilidad | 3 | contorno de inputs < 3:1 (P1-6); el resto AA |
| Rendimiento | 4 | fuentes del sistema, htmx local, CSS pequeño |
| Responsive | 2 | dos desbordes reales a 390 px (P0-1, P1-1) |
| Tokens/tema | 3 | tokens en `app.css`, pero `.field`/`.alert` duplicados por hoja y un `oklch` suelto en `extract.css` |
| Anti-patrones | 3 | bandas laterales (2, detector) |
| **Total** | **15/20** | bueno |

**Causa raíz común:** cada vista trae su hoja (`extract.css`, `quotes.css`, `catalog.css`) y redefine `.field`, `.alert` y `.notice`. Lo que una página no carga, se rompe (P1-1) y lo que todas redefinen, diverge (P1-5, P1-6). Mover los componentes compartidos a `app.css` arregla tres hallazgos de una vez.

---

## Dirección visual (dentro de DESIGN.md, sin cambiar la identidad)

DESIGN.md ya fija la identidad («La cinta métrica al sol»: blanco muro, ciruela de muestrario, latón, sistema). No se propone cambiarla; se propone **cumplirla en todas las pantallas** y darle un poco más de oficio:

- **Tipografía:** se queda la pila del sistema. Hacer que el **total** sea el elemento display de la pantalla de detalle (2 rem, 700, tabular) y no solo el título. Etiquetas de campo a 1 rem/600 en tarjetas de línea para que la tarjeta respire (hoy todo es 18 px y compite).
- **Color:** ciruela solo para la acción primaria y lo activo (ya es así). Añadir una escala de **estados** con nombre: `--ok` (verde oscuro), `--warn` (latón oscurecido, el `oklch(0.55 0.12 70)` que ya está suelto en `extract.css`, pasado a token) y `--danger` ya existente; cada uno con su versión lavada para fondos. Nunca color solo: siempre texto o icono.
- **Contorno:** nuevo `--line-strong` (≥ 3:1) para inputs; `--line` queda para separadores.
- **Espaciado:** ritmo 8/16/24 de DESIGN.md; quitar el `margin-bottom: 20px` de `.field` dentro de rejillas con `gap` (hoy se suman y la tarjeta de línea se alarga).
- **Tono:** frases cortas en las palabras de la dueña. Errores con el dato concreto («Máximo 14.28 %: escribiste 90 %»), confirmaciones en pasado («Guardada»), nada de «registro» ni «campo inválido».
- **Marca:** el marcador de 34 px y «DECORATTI» bastan. Un detalle de oficio permitido: la línea fina de latón (2 px) bajo el total en el detalle, como la cinta métrica. Nada más.

---

## Plan de implementación: 4 PRs pequeños e independientes

Cada PR se puede revisar y fusionar por separado; el orden recomendado es 1 → 2 → 3 → 4 (1 y 2 resuelven los P0).

### PR 1 · «Formularios y avisos compartidos» (P0-1, P1-1, P1-5, P1-6, P2-1)
- `public/assets/app.css`: `.field` + inputs/select/textarea, `.pair`, `.alert`, `.notice`, `--line-strong`, tokens de estado.
- `public/assets/extract.css`, `quotes.css`, `catalog.css`: borrar las definiciones duplicadas y las bandas laterales.
- `src/web/quote-views.tsx`: «Vigente hasta / Visitas extra» con `.pair` en vez de `.line-measures`.
- `src/web/auth/login.tsx`: `PageHeader` + botón a todo el ancho.
- Verificación: capturas 390/1440 de detalle, catálogo y login; `document.documentElement.scrollWidth === 390` en las tres.

### PR 2 · «El PDF sin marcador» (P0-2)
- `src/pdf/render.ts`: sin logo configurado, no dibujar el recuadro; nombre del negocio como bloque principal.
- `tests/pdf/`: prueba de que el PDF sin logo no contiene el texto «LOGO».

### PR 3 · «Detalle: el total manda» (P1-3, P1-4, P1-7, P2-5, P2-6, P2-7)
- `src/web/quote-views.tsx`: resumen con total arriba, `<details>` de cliente, error de descuento junto al campo conservando el valor, PDF primario fuera de borrador.
- `src/web/pages/quotes.tsx` + helper de fecha (o reutilizar el formateador del PDF en `src/pdf/document.ts`): fechas «11 dic 2026».
- `public/assets/quotes.css`: estados con color, layout de 2 columnas ≥ 1024 px.
- `tests/quotes/`, `e2e/quote-flow.e2e.ts`: ajustar textos de fecha si alguna aserción los usa.

### PR 4 · «Revisión de líneas» (P1-2, P2-2, P2-3, P2-4, P2-8)
- `src/web/extract-view.tsx`: flag de ambigüedad en el select (o radios), «Accionamiento: manual», `hx-swap … show:#review:top`.
- `src/web/pages/new-quote.tsx`: indicador dentro del botón.
- `public/assets/extract.css`: alineación de `.line-measures`.
- `src/web/catalog-admin.tsx` + `catalog.css`: descuentos por grupo en tabla compacta (puede ir en un PR aparte si se prefiere).
- `tests/web/`: la prueba del selector (#53) debe comprobar `aria-invalid` en el select y no en Producto.

### PR 5 · «Identidad Decoratti» (fuera del plan original)
La app usaba un ciruela provisional (`oklch(0.40 0.11 340)`) que no era de la marca. Con el logo real de la dueña (público por decisión de Jorge, 2026-12-12; addendum de ADR-0003) toda la paleta se deriva de sus tres colores: tinta `#4a463b`, beige `#d0cdbc` y celeste `#b2dce8`. No queda ningún matiz 340.
- `public/assets/app.css`: neutros con el matiz de la tinta (h 90, croma ≤ 0.019, gris oliva y no crema); `--ink` = la tinta del logo tal cual (9.4:1 sobre blanco, ≥ 7.9:1 sobre cualquier superficie); `--primary` = celeste oscurecido a L 0.45 (texto blanco 7.2:1); el celeste puro solo en la selección de texto y el beige solo en la franja de 2 px bajo el encabezado; `--sun`, `--warn`, `--danger` y, tras el merge de #75, `--ok` (verde de «Aceptada») y `--sun-wash` (beige lavado de «Enviada») con la luz y el croma de la tinta; sombra de la barra con la tinta. Tabla completa y contrastes en `DESIGN.md` § Colors.
- Encabezado: el logo real (`public/assets/logo-decoratti.png`, 640 × 134 px, 12 KB, sin metadatos) a 30 px de alto en el teléfono y 34 px en escritorio, `alt="Decoratti"`; se borró el glifo SVG y el texto «DECORATTI». Favicon y `theme-color` en `#115f70`.
- PDF: cabecera de la tabla y total general en `--primary`, cebra y caja del total en las superficies, líneas y texto secundario con los neutros de la tinta. Con el encabezado público (`src/pdf/company.json`) y el logo de `public/assets/` el PDF de Render sale con la marca sin `PRIVATE_DATA_DIR`.

| Par (texto / fondo) | Contraste | Mínimo |
|---|---|---|
| `--ink` / `--bg` | 9.40:1 | 7:1 (objetivo) |
| `--ink` / `--surface` | 8.62:1 | 7:1 |
| `--ink` / `--surface-strong` | 7.89:1 | 7:1 |
| `--ink` / `--primary-wash` | 8.29:1 | 7:1 |
| `--ink` / `--danger-wash` | 8.45:1 | 7:1 |
| `--ink-muted` / `--bg` | 6.00:1 | 4.5:1 |
| `--ink-muted` / `--surface` | 5.50:1 | 4.5:1 |
| `--ink-muted` / `--surface-strong` | 5.03:1 | 4.5:1 |
| `--ink-muted` / `--primary-wash` | 5.29:1 | 4.5:1 |
| blanco / `--primary` (botón) | 7.24:1 | 4.5:1 |
| blanco / `--primary-deep` (hover) | 9.79:1 | 4.5:1 |
| `--primary` / `--bg` (enlace, foco) | 7.24:1 | 4.5:1 / 3:1 |
| `--primary` / `--surface` (foco) | 6.64:1 | 3:1 |
| `--primary` / `--primary-wash` (pestaña activa) | 6.38:1 | 4.5:1 |
| `--primary-deep` / `--primary-wash` (píldora) | 8.63:1 | 4.5:1 |
| blanco / `--danger` (icono de alerta) | 6.46:1 | 4.5:1 |
| `--danger` / `--surface` («Falta») | 5.92:1 | 4.5:1 |
| `--line-strong` / `--bg` (contorno de campo) | 3.94:1 | 3:1 |
| `--line-strong` / `--surface` | 3.62:1 | 3:1 |
| `--warn` / `--surface` (borde «Revisar») | 4.48:1 | 3:1 |
| `--sun` / `--surface-strong` (punto de estado) | 3.05:1 | 3:1 |
| `--ink` / `--celeste` (selección de texto) | 6.40:1 | 4.5:1 |
| `--ink` / `--sun-wash` (píldora «Enviada») | 8.14:1 | 4.5:1 |
| blanco / `--ok` (píldora «Aceptada») | 8.15:1 | 4.5:1 |
| `--ink` / `--danger-wash` (píldora «Rechazada»/«Vencida») | 8.45:1 | 4.5:1 |
| `--sun` / `--bg` (línea bajo el total) | 3.64:1 | 3:1 |

Capturas antes/después (catálogo [DEMO]) en [`capturas-pr5/`](capturas-pr5/): inicio (`inicio-*`, lo que se ve sin desplazarse), nueva cotización (`nueva-*`), detalle (`detalle-*`) a 390 y 1440 px, y el PDF (`pdf-antes.png`, `pdf-despues.png`).

---

## Cómo se reprodujo

1. BD aislada `decoratti_uxaudit_e2e` sembrada con `e2e/seed.ts` (catálogo DEMO + admin DEMO).
2. `bun src/index.ts` con `LLM_MODE=fake` en el puerto 3177.
3. Script Playwright (fuera del repo) que recorre login → historial vacío → nueva cotización (roller y velo ambiguo) → validación → aprobar → guardar → detalle → descuento sobre el máximo → recalcular → enviada → PDF → historial con filtro vacío → 404 → catálogo → producto → celda.
4. Detector impeccable: `detect.mjs --json src/web public/assets` → 2 avisos `side-tab`.
