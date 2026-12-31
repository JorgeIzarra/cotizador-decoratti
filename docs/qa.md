# Proceso de QA

- **Estado:** diseño aprobado por Jorge el 2026-12-30; este documento espera su revisión. Hasta completar la [puesta en marcha](#puesta-en-marcha) mandan las reglas actuales de `AGENTS.md`.
- **Alcance:** cómo se comprueba un cambio, desde la idea hasta después del merge. Vale para la v1.x y la v2.

## Por qué
En diciembre de 2026, con todas las pruebas automáticas en verde, dos pedidos probados a mano destaparon varios fallos: no se podía elegir el modelo ni el motor, y las pantallas parpadeaban sin estilos ([resultados](pruebas-manuales.md#resultados)). Las pruebas cubrían bien el cálculo, pero nadie recorría la app como la dueña.

## Qué se exige según el cambio
| Cambio | CI en verde | Revisión de otro agente | Evidencia visual | Exploración | Ejemplos reales en local |
|---|---|---|---|---|---|
| Solo documentación | Sí | No | No | No | No |
| Código sin efecto visible | Sí | Sí | No | No | No |
| Pantallas, PDF o flujo | Sí | Sí | Sí | Sí | No |
| Motor de precios o catálogo | Sí | Sí | Si cambia lo que se ve | Si cambia el flujo | Sí |
| Herramientas de Claude (MCP) | Sí | Sí | Si cambia el PDF | Sí, conversando | Si cambia el cálculo |

Las pruebas, los workflows y las dependencias cuentan como código. Un cambio que entra en varias filas cumple todas.

## 1. Antes de programar
- El spec de cada etapa lleva **una meta medible** y cómo se mide.
- La primera es el tiempo para cotizar. Se cronometra a la dueña con su método actual y con la app, con el mismo pedido. El límite vigente es de 10 minutos (AC-29); se ajusta cuando haya medición.
- Una pantalla nueva empieza por una maqueta aprobada por Jorge.

## 2. Código y revisión
**El linter bloquea** `any` y las funciones con más de 4 parámetros. Hoy no hay ningún caso.

Las funciones demasiado complejas no bloquean. Las del motor y las cotizaciones se simplifican cuando la etapa 1 las toque, con sus pruebas en verde antes y después.

**Todo PR con código lo revisa un agente que no lo escribió**, sin el contexto del autor. Lee el cambio completo y responde:
1. ¿Cumple el spec y las reglas de negocio?
2. ¿Las pruebas fallarían si el código estuviera mal?
3. ¿Puede exponer datos privados o romper algo que ya funciona?

Deja un comentario en el PR que termina en `Veredicto: aprobado` o `Veredicto: requiere cambios`. Si después cambia el código, revisa también lo nuevo. El merge lo sigue decidiendo Jorge.

## 3. Pruebas automáticas
- **Para hacer merge deben pasar** `check`, `datos-privados`, `e2e`, `secrets` y `codeql`. Hoy GitHub solo exige los dos primeros.
- **Cobertura:** el CI falla si el motor (`src/domain/pricing`) baja del 95 % de líneas o de funciones.
- **E2E:** solo flujos críticos: entrar, cotizar, aprobar y descargar el PDF. Los detalles se prueban con pruebas más rápidas.
- **Ejemplos reales de la dueña (AC-13):** no corren en el CI porque el repo es público. Se corren en la PC de Jorge y en el PR se anota solo «pasan» o «fallan», **sin montos**. El CI corre equivalentes [DEMO].

## 4. Evidencia visual
- Las E2E guardan capturas de las pantallas clave, en teléfono y en PC, y el PDF generado. Quedan como archivo descargable del PR.
- Pantallas: inicio de sesión, lista de cotizaciones, nueva cotización, revisión de líneas, detalle y catálogo.
- **El autor las abre y las mira** antes de pedir revisión: textos cortados, elementos montados, alineación y datos correctos. En el PR anota qué miró.
- Solo datos [DEMO]: cualquiera puede ver los archivos de un repo público.

## 5. Exploración con agente
Un agente levanta la app en local y la usa como la dueña, con la base aislada de las E2E y la IA simulada. Nunca con datos reales ni en producción. La hace un agente con entorno local; los revisores de terceros siguen sin él (regla 7b de `AGENTS.md`).

1. **Recorrido normal:** los pedidos de [pruebas-manuales.md](pruebas-manuales.md) que toquen el cambio. La IA simulada no interpreta texto libre: las líneas se completan a mano. La interpretación se mide aparte con las evals.
2. **Uso errático:** doble clic en guardar, volver atrás, recargar a mitad, dos pestañas, sesión vencida, campos vacíos, textos larguísimos y medidas en cero, negativas o enormes.
3. **Comprobación:** lo que muestra la pantalla coincide con la base de datos y con el PDF.

Desde la etapa 2 se explora también la conversación con Claude: corregir una línea, repetir la misma orden, cambiar de opinión y pedir un descuento por encima del tope.

En el PR se anota qué se recorrió y qué se encontró. Lo que rompe el cambio se arregla antes del merge; lo demás va a un issue.

## 6. Registro de fallos
Cada fallo encontrado fuera del PR que lo causó, por una persona o un agente, sigue este camino:
1. **Issue** con la plantilla de error, etiqueta `bug` y su `area:*`.
2. **Prueba que falla** y reproduce el problema.
3. **Arreglo** en un PR que cierra el issue.

Si el mismo tipo de fallo aparece **dos veces**, el segundo arreglo agrega una protección general: regla del linter, prueba o punto de este documento.

Los issues son públicos: sin precios reales ni datos de clientes. Un fallo de seguridad no se publica; se le avisa a Jorge directamente.

## Lo que queda fuera
- **Modo oscuro:** la app no lo tiene.
- **Comparación de capturas píxel a píxel:** las pantallas actuales se reemplazan en la v2.
- **Detector de código duplicado:** lo cubre la revisión.
- **Agentes que arreglan fallos solos:** Jorge decide qué se trabaja.

## Puesta en marcha
Un PR antes de la etapa 1 de la v2:
- [ ] Reglas del linter como error.
- [ ] Mínimo de cobertura del motor en el CI.
- [ ] Capturas y PDF de las E2E en cada PR.
- [ ] `AGENTS.md`, `CONTEXTO_PROYECTO.md`, la skill `git-agent-workflow` y la plantilla de PR apuntan a este proceso, sin copiarlo.
- [ ] Los resultados nuevos van a issues; la tabla de `pruebas-manuales.md` queda como historial.
- [ ] Primera exploración completa de la app, con sus hallazgos en issues.
- [ ] `e2e`, `secrets` y `codeql` obligatorios en la protección de `main`. Es un ajuste de GitHub, no un archivo.

**Está listo cuando** un `any` de prueba y una cobertura del motor bajo 95 % hacen fallar el CI, las capturas se descargan desde el PR y GitHub impide el merge con `e2e` en rojo.
