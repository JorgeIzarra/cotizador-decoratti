# Outcome

## Problema
DECORATTI cotiza a mano: la dueña mide en la visita, transcribe en la oficina, calcula y envía la cotización **al día siguiente**.
- ~30 min de trabajo duplicado por cotización, 10–15 cotizaciones por semana.
- El cliente espera 1 día y tiene tiempo de cotizar con la competencia.
- Riesgo de errores al transcribir medidas y calcular.
- Sin historial organizado ni seguimiento.

## Resultado esperado
La dueña **entrega la cotización durante la misma visita**, desde su teléfono, y gestiona todo desde su PC.

## Usuarios
| Usuario | Necesidad |
|---|---|
| Dueña (admin) | Cotizar rápido en la visita, administrar el catálogo y los precios, ver el historial |
| Colaborador (futuro, ej. Jorge) | Mismo flujo, con permisos según rol |
| Cliente final | Recibe un PDF claro y profesional por WhatsApp |

## Indicadores de éxito
| Indicador | Antes | Meta | Cómo se mide |
|---|---|---|---|
| Tiempo hasta entregar la cotización | ~1 día | **< 10 min**, en la visita | Prueba con la dueña (día 7), cronometrada |
| Cálculos manuales | Todos | **0** | Todo total sale del motor de precios (pruebas + casos dorados) |
| Cotizaciones registradas | Sin historial | **100 %** consultables | Historial con estados |
| Actualizar un precio (o una línea completa ±X %) | N/A | **< 1 min**, reflejado en cotizaciones nuevas | `AC-15`, `AC-16` + prueba con la dueña |
| Descuentos fuera de política | Posibles | **0** (el sistema no deja superar el máximo) | `AC-09`, `AC-12` |
| Extracción correcta por IA | N/A | **≥ 95 %** de verificaciones por campo (`deepseek/deepseek-v4.1-flash`: 99.0 % en 20 casos × 2 pasadas, 2026-12-11) | `ai-evals.yml` (`scripts/evals/run.ts`) |

## Alcance
**Incluye:** catálogo administrable con la lista de precios real (tablas por medida, m², accesorios, política de descuentos), cotizaciones con vigencia y estados, generación con IA desde texto libre, PDF, web responsiva, despliegue, servidor MCP del núcleo.
**Si da el tiempo:** bot de Telegram (prioridad alta tras el MVP). Estado al cierre: no implementado (#29, AC-31 ⬜); queda fuera de la entrega.
**No incluye:** facturación, inventario, pagos en línea, WhatsApp Business, voz.
