# Pruebas manuales de la v1 en producción (Render)

Pruebas de Jorge en <https://cotizador-decoratti.onrender.com> desde el 2026-12-13, con el texto de cada cotización pegado en **Nueva cotización → Pedido**. Clientes, teléfonos y direcciones son **ficticios**. Los montos no se anotan aquí (el repo es público).

> **Historial.** Pausadas el 2026-12-30; los fallos nuevos van a issues ([proceso de QA](qa.md#6-registro-de-fallos)). Los 10 pedidos sirven también como base para probar la v2.

Cómo se hacen: pegar el texto, «Interpretar pedido», revisar cada línea (modelo, accionamiento, motor, cenefa), «Aprobar líneas», escribir el cliente y «Guardar borrador». Anotar el resultado en la tabla del final.

## Las 10 cotizaciones de prueba

| # | Cliente (ficticio) | Qué prueba | Texto del pedido |
|---|---|---|---|
| 1 | María Castillo · 6123-4501 · Costa del Este | Un producto simple | `Sala: 1 roller blackout de 180 de ancho por 220 de alto, color gris.` |
| 2 | José Rodríguez · 6234-5602 · Condado del Rey | Varios ambientes + motor | `Cuarto principal: roller blackout 160 x 210, motorizado. Cuarto de los niños: 2 rollers screen de 120 x 150 cada uno. Cocina: roller screen 90 x 100.` |
| 3 | Ana Gómez · 6345-6703 · San Francisco | Cortinas con riel y dos vías | `Sala comedor: cortina de tela lino color beige, riel ripple fold, ancho 350 alto 260, que abra hacia los dos lados. Estudio: cortina con riel hotelero de 200 x 240.` |
| 4 | Oficinas Pacífico · 6456-7804 · Obarrio | Papel solar por m² | `Papel solar para 6 ventanas de la oficina, cada una de 150 x 120. Puerta de vidrio de la entrada: papel solar 90 x 210.` |
| 5 | Luis Herrera · 6567-8905 · Brisas del Golf | Toldo motorizado | `Terraza: toldo de 400 de ancho y 250 de proyección, motorizado con control remoto.` |
| 6 | Patricia Vargas · 6678-9006 · Clayton | Mezcla de productos + cenefa | `Sala: roller dúo (volumen) 200 x 230 con cenefa. Cuarto 1: cortina blackout riel grabber 180 x 240. Cuarto 2: roller blackout 140 x 200. Ventana del baño: papel solar 60 x 80. Patio: toldo 300 x 200 manual.` |
| 7 | Roberto Sánchez · 6789-0107 · El Cangrejo | Metros y pulgadas → cm | `Sala: roller blackout de 2.10 m por 2.40 m. Cuarto: roller screen de 48 pulgadas de ancho por 60 de alto.` |
| 8 | Gabriela Ruiz · 6890-1208 · Villa de las Fuentes | Datos faltantes marcados | `Sala: unas cortinas bonitas para el ventanal grande, todavía no tengo la medida. Cuarto: roller blackout de ancho 150.` |
| 9 | Fernando Díaz · 6901-2309 · Coco del Mar | Malla + motor pedido por marca | `Balcón: malla mosquitera 220 x 230. Cuarto principal: roller blackout 170 x 220, la señora quiere que sea motorizado con Alexa. Terraza: toldo 350 x 250.` |
| 10 | Sofía Morales · 6012-3410 · Punta Pacífica | Texto dictado, desordenado | `bueno en la sala son 3 ventanas iguales de 120 por 180 quiere roller screen blanco, en el cuarto grande una cortina ripple fold que abra al centro de 300 x 260 y motor, y el baño papel solar 50x70, ah y en el cuarto chico otro roller blackout 100 x 150` |

Qué esperar: en la 7, 210 × 240 cm y ~122 × 152 cm; en la 8, alto y medidas marcados como faltantes; en la 10, la sala como **una** línea de cantidad 3. Una cortina o un roller por volumen «motorizado» pide ponerlo manual: el catálogo no tiene motores para esas categorías.

## Resultados

| Fecha | # | Resultado | Hallazgo → arreglo |
|---|---|---|---|
| 2026-12-13 | 1 | ❌ → ✅ | «roller blackout» no nombraba la línea del catálogo y no había forma de elegir el modelo → sugerencias de la categoría con selector (#90). Después, «la medida está fuera de la tabla» con 180 × 220: el catálogo real cubre esa medida (comprobado en local); probable catálogo DEMO en Render (ver pendientes). Finalmente se guardó. |
| 2026-12-13 | 2 | ❌ → arreglado, falta re-probar | Línea motorizada sin dónde elegir el motor; al guardar, «es motorizada y falta elegir el motor» → selects de accionamiento/cenefa/dos vías y bloque de motor en la revisión (#92). |
| 2026-12-13 | — | ✅ | Estados borrador → enviada → aceptada / rechazada funcionan. |
| 2026-12-13 | — | ❌ → ✅ | Sin botón para cerrar sesión → «Cerrar sesión» en el encabezado (#88). |
| 2026-12-13 | — | ❌ → ✅ | Parpadeo sin estilos al cambiar de sección/filtro → hojas de estilo en el `<head>` (#91). |
| — | 3–10 | Pendiente | |

## Lo que quedó sin comprobar en la v1
- Re-probar la #2 con el motor (después del deploy de #92) y seguir con la 3 a la 10.
- Confirmar en Render → **Catálogo** que está el catálogo real (si los productos dicen «Demo», cargarlo con `catalog:import`, ver `docs/despliegue.md`).
- Descargar un PDF en Render y revisar logo, encabezado y vendedora.
