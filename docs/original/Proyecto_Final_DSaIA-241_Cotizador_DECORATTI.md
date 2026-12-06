# Proyecto Final DSaIA-241 — Cotizador inteligente para negocio de persianas y cortinas
**Estudiante:** Jorge Izarra

## Problema
DECORATTI es un emprendimiento que vende e instala persianas, cortinas,
papel de protección solar y servicios relacionados. Hoy el proceso de cotización es manual:

1. La dueña visita al cliente y anota las medidas y requerimientos a mano.
2. De regreso en la oficina, transcribe esas notas.
3. Calcula y arma la cotización, y recién entonces se la envía al cliente.

Consecuencias:
- **Tiempo perdido:** cada cotización se trabaja dos veces (en la visita y en la oficina),
  aprox. 30 minutos por cotización y 10 a 15 cotizaciones por semana.
- **Espera del cliente:** la cotización llega 1 día después de la visita,
  lo que baja la satisfacción y da tiempo a que el cliente cotice con la competencia.
- **Errores:** riesgo de equivocarse al transcribir medidas o al calcular precios.
- **Sin historial:** las cotizaciones no quedan organizadas para darles seguimiento.

## Outcome (resultado para el usuario)
Que la dueña pueda **entregar la cotización al cliente durante la misma visita**, desde su teléfono,
y gestionar todas sus cotizaciones desde su PC.

Para lograrlo, una aplicación web (accesible desde PC y teléfono, sin app nativa) donde:
- Escribe o dicta en lenguaje natural lo que pide el cliente
  (ej. "3 roller blackout de 1.80 x 2.10 para los cuartos") y la **IA generativa lo convierte
  en líneas de cotización estructuradas**, marcando datos faltantes o dudosos.
- **El sistema calcula los precios** a partir de su catálogo (la IA nunca define precios).
  El catálogo es **administrable por la dueña desde la misma aplicación**: puede agregar productos,
  actualizar precios por m², costos de instalación, recargos y descuentos cuando cambie el mercado,
  sin depender de un programador.
- Cada cotización **guarda los precios vigentes al momento de crearla** y tiene una **fecha de vigencia**,
  de modo que un cambio de precios no altera las cotizaciones ya enviadas.
- Ella revisa y corrige antes de confirmar (siempre hay aprobación humana).
- Genera un **PDF profesional** listo para enviar al cliente por WhatsApp.
- Consulta el historial y el estado de cada cotización (borrador, enviada, aceptada, rechazada).

## Indicadores de éxito
- Tiempo de cotización: de 1 día a **menos de 10 minutos**, en la misma visita.
- Cero cálculos manuales: todos los totales salen del sistema.
- 100 % de las cotizaciones registradas y consultables.
- Actualizar un precio del catálogo toma menos de 1 minuto y se refleja de inmediato en las nuevas cotizaciones.

## Alcance
**Incluye:** catálogo de productos y precios administrable por la dueña, creación y gestión de cotizaciones
con vigencia, generación con IA desde texto libre, PDF, acceso web responsivo (PC y teléfono),
despliegue en la nube.
**Extra si el tiempo lo permite:** bot de Telegram como segundo canal para crear cotizaciones.
**No incluye:** facturación, inventario, pagos en línea ni integración con WhatsApp Business.

## Enfoque de desarrollo
Backend en Rust, construido con apoyo de agentes de IA (Claude Code) para acelerar el desarrollo,
con pruebas automatizadas sobre la lógica de precios como control de calidad.
