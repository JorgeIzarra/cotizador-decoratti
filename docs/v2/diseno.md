# Diseño de la versión 2

- **Estado:** dirección aprobada por Jorge el 2026-12-30. Los puntos marcados como *propuesta* se confirman en el spec de su etapa.
- **Código:** todavía nada. Lo que la app hace hoy está en [`specs/`](../../specs/); ver [versiones](../versiones.md).

## Objetivo
Que la dueña de DECORATTI use la app en su trabajo real. Hoy cotiza chateando con Claude, que también hace las cuentas, y con muchas cotizaciones puede equivocarse. En la v2 **Claude conversa y la app calcula**: precios, descuentos, ITBMS, numeración y PDF salen siempre de la app.

**Se logra si:**
- La app da el mismo total que el método de la dueña en sus ejemplos resueltos, al centavo.
- Ella crea, corrige y comparte una cotización desde el teléfono sin que nadie le ayude.
- Ningún monto de un PDF viene de Claude.

## Cómo funciona
```mermaid
flowchart LR
  D["Dueña"] -->|chatea| CL["Claude<br/>en el teléfono"]
  D -->|administra| P["Panel React<br/>teléfono y computadora"]
  CL -->|"MCP con clave personal"| S["App (Hono)"]
  P -->|API con sesión| S
  S --> M["Motor de precios"]
  S --> DB[("PostgreSQL")]
  S --> PDF["PDF"]
  PDF -.->|enlace privado| D
```
1. Ella describe el pedido. Claude lo convierte en líneas y pide el cálculo.
2. La app devuelve un **resumen**: área, producto, medidas, extras, precio por línea y total.
3. Ella confirma. La app crea la cotización con su número y entrega el enlace al PDF.
4. Si pide un ajuste, la app recalcula y entrega otro PDF: **mismo número, versión siguiente**.

El chat y el panel usan los mismos datos. En el panel también se puede cotizar a mano, por si Claude no está disponible.

## Qué se conserva y qué cambia
- **Se conserva:** motor de precios, base de datos, login y usuarios, servidor MCP y generador de PDF. Mismo repo.
- **Se hace nuevo:** la interfaz completa en React, la sección de clientes, el acceso de Claude y el diseño del PDF.
- **Se retira:** cada pantalla htmx, cuando su reemplazo pase las mismas pruebas E2E.
- **Datos actuales:** son de prueba y no se migran. El catálogo se vuelve a importar.

## Reglas de precio que faltan
Fuente: el método de la dueña (diciembre de 2026), en `PRIVATE_DATA_DIR`. Aquí van las reglas sin sus valores.

| Regla | Hoy | v2 |
|---|---|---|
| Roller que no cabe en la tabla | Error | Precio de la mitad del ancho × 2; un motor y una instalación; cenefa y perfiles con el ancho completo |
| Cenefa metálica | No existe | Por metro lineal del ancho |
| Perfiles | En el catálogo, pero no se cobran | Por metro lineal (laterales y, si se pide, inferior) más una instalación por juego |
| Roller doble | Cobra dos cenefas en una línea de 2 | Dos rollers, una cenefa y dos instalaciones |
| Control remoto | Accesorio con descuento | Línea aparte, precio fijo, con cantidad |
| Cargador y riel de dos vías | Con descuento | Precio fijo |
| Toldos | Sin descuento estándar | Con descuento estándar |
| Cortinas | Descuento anterior | Descuento vigente desde el 2026-12-12 |
| Desinstalación | En el catálogo, pero no se cobra | Servicio que se puede agregar |
| Descuento especial | Por línea | Sobre el subtotal, en su propia fila y antes del ITBMS |
| Medida entre dos columnas | Sube a la siguiente | Igual: confirmado por la dueña |

## PDF
Con el formato que ella usa: descripción con producto y área, **sin medidas**, cantidad y precio; subtotal, descuento especial, ITBMS y total; formas de pago y vigencia de 30 días. Los datos de pago se leen de la configuración, nunca del repo.

Como el PDF no lleva medidas, un error de medida no se ve ahí. Por eso el resumen del paso 2 siempre las muestra.

## Conexión con Claude
- **Clave personal** por usuario: se muestra una vez, se guarda cifrada con hash y se puede anular. Solo sirve para cotizar: no cambia precios, catálogo ni usuarios.
- **Lo que se confirma es lo que se crea** *(propuesta)*: el cálculo devuelve un identificador y la cotización se crea con él, no con líneas reenviadas. Así Claude no puede cambiar nada entre el resumen y el PDF.
- **Claude nunca envía montos.** El descuento especial sí lo podría transmitir como porcentaje, con un tope que valida la app *(propuesta)*.
- **PDF por enlace** privado, difícil de adivinar, que vence y se puede anular. Siempre muestra la versión para la que se creó.
- **Primero, una prueba corta** de conexión desde el teléfono de la dueña, antes de construir el resto.

## Datos
- **Clientes** como entidad propia, con todas sus cotizaciones. Cada cotización guarda además una copia congelada de los datos del cliente: corregir un teléfono no altera un PDF ya entregado.
- **Versiones de cotización:** un borrador se edita libremente. Desde que se entrega el PDF, cada corrección crea una versión nueva y la anterior no se modifica.
- **Numeración** correlativa con el formato `COT-0001`; el número inicial está por confirmar.

## Panel
- **Secciones:** inicio, cotizaciones, clientes, productos y precios, ajustes.
- **Estilo:** herramienta precisa y moderna: limpia, rápida y con los números como protagonistas. Sin fotos de telas, porque la dueña enseña sus catálogos físicos. Se conservan la letra grande, el contraste y los botones amplios.
- **Tecnología:** Vite, React y TypeScript; Hono queda como API. Se puede instalar como ícono en el teléfono.
- **Maquetas:** Jorge eligió la dirección el 2026-12-30, con una maqueta interactiva de datos inventados. Falta probarla con la dueña antes de la etapa 4.

### Distribución
- **Computadora:** tres columnas a la vista: menú, lista y detalle. Al elegir algo en la lista cambia solo el detalle.
- **Teléfono:** una columna con menú inferior. La lista abre el detalle y «volver» regresa a la sección de origen.
- Franja de color con el nombre y el monto arriba de cada detalle; el resto, blanco y con líneas finas.

### Pantallas
| Pantalla | Qué resuelve |
|---|---|
| **Inicio** | Dar seguimiento: cotizaciones por vencer, sin respuesta y borradores, primero lo más urgente. En el teléfono van agrupadas |
| **Cotizaciones** | Buscar por cliente, número o lugar y filtrar por estado |
| **Detalle** | Mensaje sugerido para el cliente, compartir el PDF, marcar la respuesta, líneas con medidas y versiones |
| **Clientes** | Datos, todas sus cotizaciones y cuánto ha aceptado |
| **Productos y precios** | Escribir una medida, ver el precio que le toca y corregirlo. En la computadora, además, la tabla completa. Subir o bajar una tabla en un porcentaje, con un ejemplo antes de aplicarlo |
| **Cotizar a mano** | Agregar productos con el total a la vista. También termina los borradores |
| **Ajustes** | Conexión con Claude, plazos de seguimiento, datos del PDF, usuarios y cuenta |

- **Filtro de estado:** en el teléfono, cuatro botones con su cantidad: Todas, En curso (borrador y enviada), Aceptadas y Perdidas (rechazada y vencida). En la computadora, un selector con cada estado por separado y su cantidad.
- **Respuesta del cliente:** la marca la dueña; la app no lee WhatsApp. «Recordar en 3 días» la quita de Inicio hasta entonces.
- **Plazos de seguimiento** *(propuesta)*: avisar 7 días antes de vencer y 7 días después de enviar sin respuesta. Se cambian en Ajustes.
- Los cambios de precio valen para cotizaciones nuevas y se pueden deshacer.

## Alojamiento
Azure for Students: contenedor en Container Apps y PostgreSQL administrado. Riesgos aceptados y cómo se cuidan:
- La suscripción se desactiva si se acaba el crédito → alertas de gasto.
- Podrían perderse los datos → respaldo automático **fuera** de Azure y restauración probada.
- El contenedor se apaga sin uso → la primera respuesta puede tardar; se mide con Claude antes de decidir si se deja encendido.
- La oferta está orientada a aprender y demostrar → la app usa Docker y PostgreSQL normales para poder mudarse.

## Etapas
Cada una tiene su spec aprobado antes de programar. Antes de la primera se pone en marcha el [proceso de QA](../qa.md).
1. **Motor y clientes.** La app cotiza igual que la dueña.
2. **Claude.** Prueba de conexión, clave, crear, corregir, versiones y PDF nuevo.
3. **Azure.** Publicación, respaldos y unos días cotizando en paralelo con el método actual.
4. **Panel en React.** Maquetas, pantallas nuevas y retiro de las actuales.

## Pruebas
- Los ejemplos reales de la dueña son casos dorados en `PRIVATE_DATA_DIR` y corren en local (AC-13). El repo lleva casos equivalentes con valores [DEMO], que corren en el CI.
- Todo cambio del motor empieza por una prueba que falla.

## Por confirmar
**Con la dueña**
- Precio del motor en cortinas y toldos: el método solo suma la instalación.
- Papel solar, mallas y rollers por volumen: el método no los menciona.
- Si sigue habiendo un descuento máximo y si aplica al descuento especial.
- Precio definitivo de la cenefa metálica y de las visitas adicionales; recargos por zona.
- Cómo se cotiza el Shutter Box, que no tiene lista.
- Número con el que empieza la numeración.
- Cómo identifica cada tela en sus catálogos físicos.
- Si las maquetas del panel le resultan claras y si los plazos de seguimiento le sirven.

**Con Jorge**
- Bot de Telegram (#29): en pausa, porque Claude cubre ese uso.
- Interpretación con IA dentro de la app: se decide al diseñar el panel.
