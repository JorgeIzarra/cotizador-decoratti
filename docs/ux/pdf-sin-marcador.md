# PDF sin marcador (auditoría UX P0-2)

Primera página del PDF de una cotización [DEMO], rasterizada a 390 px (lo que ve el cliente en el teléfono por WhatsApp) y a 1440 px.

| | 390 px | 1440 px |
|---|---|---|
| Antes: recuadro punteado «LOGO» | ![](pdf-antes-390.png) | ![](pdf-antes-1440.png) |
| Después, sin logo configurado | ![](pdf-despues-390.png) | ![](pdf-despues-1440.png) |
| Después, con `logo` en `company.json` (logo [DEMO]) | ![](pdf-despues-con-logo-390.png) | ![](pdf-despues-con-logo-1440.png) |

Sin logo, el nombre del negocio ocupa el bloque de la izquierda y no se repite a la derecha. Con logo, el nombre vuelve a la columna de datos, como en sus cotizaciones. El formato de montos (`303,00 $`) no cambia.
