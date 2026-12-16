# 2. Issues

36 issues (31 cerrados, 5 abiertos). Etiquetas `agent:*`/`human` (quién lo hace), `area:*` y `fase:*`; cada uno con criterios de aceptación AC-xx. En GitHub: <https://github.com/JorgeIzarra/cotizador-decoratti/issues?q=is%3Aissue>.

| # | Título | Estado | Etiquetas |
|---|---|---|---|
| [#5](https://github.com/JorgeIzarra/cotizador-decoratti/issues/5) | Scaffolding del proyecto Bun + Hono + TypeScript estricto | cerrado | `agent:opencode`, `area:devops`, `fase:1` |
| [#6](https://github.com/JorgeIzarra/cotizador-decoratti/issues/6) | PostgreSQL local + Drizzle + migración inicial del modelo de datos | cerrado | `agent:claude`, `area:devops`, `fase:1` |
| [#7](https://github.com/JorgeIzarra/cotizador-decoratti/issues/7) | Configurar entorno de agentes: MCP de desarrollo y skills en ambos agentes | abierto | `human`, `area:devops`, `fase:1` |
| [#8](https://github.com/JorgeIzarra/cotizador-decoratti/issues/8) | Proteger main y configurar secretos del repo | cerrado | `human`, `area:devops`, `fase:1` |
| [#9](https://github.com/JorgeIzarra/cotizador-decoratti/issues/9) | Digitalizar la lista de precios real (PDF → JSON validado) con IA | cerrado | `agent:claude`, `area:catalog`, `fase:2` |
| [#10](https://github.com/JorgeIzarra/cotizador-decoratti/issues/10) | Motor de precios: tablas ancho × alto, precio por m² y precios fijos (AC-01, AC-02, AC-03, AC-07, AC-08) | cerrado | `agent:claude`, `area:pricing`, `fase:2` |
| [#11](https://github.com/JorgeIzarra/cotizador-decoratti/issues/11) | Motor de precios: descuento estándar, descuento adicional con tope, accesorios e instalación (AC-04, AC-05, AC-06, AC-09) | cerrado | `agent:claude`, `area:pricing`, `fase:2` |
| [#12](https://github.com/JorgeIzarra/cotizador-decoratti/issues/12) | Motor de precios: totales de la cotización — zona, visitas, ITBMS (AC-10, AC-11) | cerrado | `agent:claude`, `area:pricing`, `fase:2` |
| [#13](https://github.com/JorgeIzarra/cotizador-decoratti/issues/13) | Pruebas de propiedades del motor de precios (AC-12) | cerrado | `agent:opencode`, `area:qa`, `fase:2` |
| [#14](https://github.com/JorgeIzarra/cotizador-decoratti/issues/14) | Casos dorados con cotizaciones reales recalculadas (AC-13) | abierto | `agent:claude`, `human`, `blocked`, `area:qa`, `fase:2` |
| [#15](https://github.com/JorgeIzarra/cotizador-decoratti/issues/15) | Catálogo: esquema Drizzle, repositorio e importador de la lista digitalizada (AC-14) | cerrado | `agent:claude`, `area:catalog`, `fase:2` |
| [#16](https://github.com/JorgeIzarra/cotizador-decoratti/issues/16) | Autenticación con sesión y roles admin/staff (AC-17, AC-22) | cerrado | `agent:claude`, `area:auth`, `fase:2` |
| [#17](https://github.com/JorgeIzarra/cotizador-decoratti/issues/17) | Layout base responsivo y dirección de diseño (Impeccable init) | cerrado | `agent:opencode`, `area:ui`, `fase:3` |
| [#18](https://github.com/JorgeIzarra/cotizador-decoratti/issues/18) | Vistas de administración del catálogo: editar precios/celdas, ajuste masivo ±X %, descuentos (AC-15, AC-16) | cerrado | `agent:opencode`, `area:ui`, `fase:3` |
| [#19](https://github.com/JorgeIzarra/cotizador-decoratti/issues/19) | Cotizaciones: borrador, congelado de precios, estados, vigencia y numeración correlativa (AC-18 a AC-21) | cerrado | `agent:claude`, `area:quotes`, `fase:3` |
| [#20](https://github.com/JorgeIzarra/cotizador-decoratti/issues/20) | Vistas de cotización e historial: líneas, descuento adicional con tope, estados (AC-22) | cerrado | `agent:opencode`, `area:ui`, `fase:3` |
| [#21](https://github.com/JorgeIzarra/cotizador-decoratti/issues/21) | Módulo IA: texto libre → líneas validadas con Zod (AC-23 a AC-26) | cerrado | `agent:claude`, `area:ai`, `fase:4` |
| [#22](https://github.com/JorgeIzarra/cotizador-decoratti/issues/22) | UI de extracción: texto → líneas propuestas con datos faltantes marcados | cerrado | `agent:opencode`, `area:ui`, `fase:4` |
| [#23](https://github.com/JorgeIzarra/cotizador-decoratti/issues/23) | Evals de IA: 20 casos realistas y comparación de modelos | cerrado | `agent:claude`, `area:qa`, `fase:4` |
| [#24](https://github.com/JorgeIzarra/cotizador-decoratti/issues/24) | Generador de PDF con el formato de sus cotizaciones (AC-27) | cerrado | `agent:claude`, `area:pdf`, `fase:5` |
| [#25](https://github.com/JorgeIzarra/cotizador-decoratti/issues/25) | Dockerfile y despliegue en Render | cerrado | `agent:opencode`, `area:devops`, `fase:5` |
| [#26](https://github.com/JorgeIzarra/cotizador-decoratti/issues/26) | Pruebas E2E con Playwright en teléfono y PC (AC-28) | cerrado | `agent:opencode`, `area:qa`, `fase:5` |
| [#27](https://github.com/JorgeIzarra/cotizador-decoratti/issues/27) | Prueba con la dueña: cotización cronometrada en visita real o simulada (AC-29) | abierto | `human`, `area:qa`, `fase:6` |
| [#28](https://github.com/JorgeIzarra/cotizador-decoratti/issues/28) | Servidor MCP del núcleo del cotizador (AC-30) | cerrado | `agent:claude`, `area:mcp`, `fase:7` |
| [#29](https://github.com/JorgeIzarra/cotizador-decoratti/issues/29) | Bot de Telegram para crear cotizaciones (AC-31) | abierto | `agent:claude`, `area:telegram`, `fase:7` |
| [#30](https://github.com/JorgeIzarra/cotizador-decoratti/issues/30) | Documentación final: diagrama de arquitectura final, README, CHANGELOG, resumen del AI log | cerrado | `agent:opencode`, `human`, `area:docs`, `fase:8` |
| [#31](https://github.com/JorgeIzarra/cotizador-decoratti/issues/31) | Presentación: 5 láminas + demo + ensayo de 4 minutos | abierto | `human`, `area:docs`, `fase:8` |
| [#32](https://github.com/JorgeIzarra/cotizador-decoratti/issues/32) | Incorporar GitHub Copilot CLI como tercer agente (revisor 2 y QA de apoyo) | cerrado | `agent:claude`, `area:docs`, `fase:1` |
| [#35](https://github.com/JorgeIzarra/cotizador-decoratti/issues/35) | Setup de worktrees de Orca: copiar .env automáticamente | cerrado | `agent:claude`, `area:devops`, `fase:1` |
| [#37](https://github.com/JorgeIzarra/cotizador-decoratti/issues/37) | Usar merge commits en lugar de squash merge | cerrado | `agent:claude`, `area:docs`, `fase:1` |
| [#43](https://github.com/JorgeIzarra/cotizador-decoratti/issues/43) | Módulo IA: completar AC-25 y AC-24 tras la revisión del PR #42 | cerrado | `agent:claude`, `area:ai`, `fase:4` |
| [#45](https://github.com/JorgeIzarra/cotizador-decoratti/issues/45) | Merges ejecutados por el coordinador con aprobación explícita de Jorge | cerrado | `agent:claude`, `area:docs`, `fase:1` |
| [#48](https://github.com/JorgeIzarra/cotizador-decoratti/issues/48) | Pulir layout base: 404 en el shell, pestaña activa, htmx local y foco al navegar | cerrado | `agent:claude`, `area:ui`, `fase:3` |
| [#53](https://github.com/JorgeIzarra/cotizador-decoratti/issues/53) | Selector de producto ambiguo en la UI de extracción | cerrado | `agent:claude`, `area:ui`, `fase:4` |
| [#60](https://github.com/JorgeIzarra/cotizador-decoratti/issues/60) | Guardar la tela de cada línea y mostrarla en el detalle y en el PDF (BR-14) | cerrado | `agent:claude`, `area:pdf` |
| [#63](https://github.com/JorgeIzarra/cotizador-decoratti/issues/63) | Docs: primera puesta en producción en Render y registro de la tanda | cerrado | `agent:claude`, `area:docs` |
