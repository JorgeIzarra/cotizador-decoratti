# Arquitectura: original vs. final

Comparación entre la arquitectura que se entregó en la propuesta y la que quedó en el código de `main`. El detalle de la final está en [specs/architecture.md](../../specs/architecture.md).

| Original (propuesta) | Final (código de `main`) |
|:---:|:---:|
| [<img src="../../docs/original/arquitectura-original.png" alt="Arquitectura original: backend Rust con Axum, Askama, Typst y sqlx" width="420">](../../docs/original/arquitectura-original.png) | [<img src="../../docs/arquitectura-final.png" alt="Arquitectura final: app Bun + Hono con vistas JSX, API REST, servidor MCP, módulo IA, motor de precios, PDFKit y PostgreSQL 16 en Render" width="420">](../../docs/arquitectura-final.png) |
| [`Arquitectura_Cotizador_DECORATTI.drawio`](../../docs/original/Arquitectura_Cotizador_DECORATTI.drawio) | [`arquitectura-final.drawio`](../../docs/arquitectura-final.drawio) |

## Qué se mantuvo
- El principio: **la IA interpreta, el código calcula, la dueña aprueba**. La IA nunca pone precios ni descuentos (BR-15).
- Una sola aplicación web en la nube, usada desde el teléfono en la visita y desde la PC en la oficina, con htmx y sin SPA.
- Los mismos bloques: interfaz web, API de cotizaciones, motor de precios, módulo IA (texto libre → JSON validado), generador de PDF y administración del catálogo.
- LLM vía OpenRouter con salida estructurada.
- PostgreSQL con catálogo y cotizaciones de precios congelados, vigencia y estado.
- La dueña envía el PDF al cliente por WhatsApp, fuera del sistema.
- Ciclo de desarrollo con agentes de IA: ramas, PR, pruebas en CI y despliegue automático solo si pasan.

## Qué cambió y por qué
| Aspecto | Original | Final | Por qué / dónde se decidió |
|---|---|---|---|
| Lenguaje y servidor | Rust (Axum + Tokio) | Bun + TypeScript estricto + Hono | Plazo de 11 días, experiencia del director y SDKs maduros de MCP y Telegram en TypeScript: [ADR-0001](../../specs/adr/0001-typescript-en-lugar-de-rust.md) |
| Cliente | App web (PWA) | Web responsiva móvil primero en el navegador, sin PWA (no hay manifiesto ni service worker en `src/` ni `public/`) | No se implementó la PWA; el layout móvil primero es de #17 |
| Plantillas | Askama + htmx | Vistas Hono JSX + htmx | Consecuencia de ADR-0001 |
| Acceso a datos | sqlx | Drizzle ORM con el driver `Bun.SQL`, PostgreSQL 16 | ADR-0001; implementado en #6 |
| PDF | Typst | PDFKit | [ADR-0004](../../specs/adr/0004-pdf-con-pdfkit.md); implementado en #24 |
| Motor de precios | m², recargos, descuentos, ITBMS | Funciones puras sin E/S, en enteros, con modelos `grid`, `per_m2` y `fixed` | La lista real usa tablas ancho × alto: [ADR-0002](../../specs/adr/0002-modelo-de-precios-por-tabla.md); #10–#13 |
| Cotizaciones | Precios congelados en la BD | `price_snapshot` por línea; número correlativo sin huecos | #19 |
| Módulo IA | Texto libre → JSON | Igual, validado con Zod, más el resolver de catálogo y el selector de producto ambiguo | #21, #28, #53 |
| Servidor MCP | No existía | `POST /mcp` con 5 herramientas, solo para clientes externos; la web usa el resolver de catálogo directo, sin pasar por MCP | Se decidió en #21/#28 (la idea inicial era que la IA de la app llamara al núcleo por MCP); `obtener_pdf` se agregó en #28 |
| API | API de cotizaciones | API REST `/api/*` con sesión, CSRF y Zod | #16, #19 |
| Bot de Telegram | Extra «si da el tiempo» (teloxide) | Pendiente (grammY), fuera de la entrega; en gris punteado | #29, AC-31 |
| Nube | PaaS o VPS sin definir | Render: imagen Docker + PostgreSQL 16, deploy de `main` solo con el CI en verde | #25 |
| CI | «Pruebas (CI)» | GitHub Actions: `ci.yml`, `e2e.yml`, `security.yml`, `ai-evals.yml` | Los cuatro workflows vienen del commit inicial de planificación (`1ea8176`); el job E2E se activó en #26 |
| Desarrollo | Desarrollador + Claude Code | Jorge con Claude Code, OpenCode y Copilot coordinados en Orca; cada PR con dos revisiones | [AGENTS.md](../../AGENTS.md), [docs/ai-log-resumen.md](../../docs/ai-log-resumen.md) |
| Datos privados | No contemplado | Repo público; precios reales fuera del repo (`PRIVATE_DATA_DIR`) | [ADR-0003](../../specs/adr/0003-repositorio-publico-datos-privados-fuera.md) |

## Cómo regenerar los PNG
Con draw.io Desktop instalado:
```sh
draw.io -x -f png -s 2 -b 20 -o docs/arquitectura-final.png docs/arquitectura-final.drawio
draw.io -x -f png -s 2 -b 20 -o docs/original/arquitectura-original.png docs/original/Arquitectura_Cotizador_DECORATTI.drawio
```
