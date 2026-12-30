# Arquitectura

> Describe lo que `main` hace **hoy** (v1.x). Los cambios de la v2 están en [`docs/v2/diseno.md`](../docs/v2/diseno.md) y pasan aquí cuando se construyen.

## Principio
**La IA interpreta, el código calcula, la dueña aprueba.**

## Decisiones
- Stack TypeScript/Bun: [ADR-0001](adr/0001-typescript-en-lugar-de-rust.md).
- El núcleo se expone además como **servidor MCP** (`POST /mcp`, con sesión) para clientes externos (otros agentes). La extracción web usa el resolver de catálogo (`src/ai/catalog.ts`) directamente, sin pasar por MCP (#21/#28).
- El PDF se genera con PDFKit, no con Typst ([ADR-0004](adr/0004-pdf-con-pdfkit.md)).

## Diagrama (igual al del README)
```mermaid
flowchart LR
  D["Dueña<br/>teléfono / PC"] -->|HTTPS| WEB
  D -->|HTTPS| API
  MC["Cliente MCP<br/>(otro agente)"] -->|"POST /mcp<br/>con sesión"| MCP
  D -.->|PDF por WhatsApp| C[Cliente final]

  subgraph APP["App Bun + Hono · Docker en Render"]
    WEB["Vistas JSX + htmx"] --> EXT["Módulo IA<br/>texto → líneas (Zod)"]
    WEB --> Q["Cotizaciones<br/>estados, vigencia, snapshot"]
    API["API REST /api/*"] --> Q
    API --> EXT
    MCP["Servidor MCP<br/>5 herramientas"] --> Q
    MCP --> CAT
    EXT --> CAT["Catálogo<br/>resolver de productos"]
    Q --> PRICE["Motor de precios<br/>puro, sin E/S"]
    Q --> PDF["PDF<br/>PDFKit"]
  end

  EXT -->|prompt / JSON| LLM["LLM vía OpenRouter"]
  Q -->|Drizzle| DB[("PostgreSQL 16")]
  CAT -->|Drizzle| DB
```
El bot de Telegram (#29, AC-31) sigue en la visión del producto, pero **no está implementado**; por eso no aparece en el diagrama.

## Componentes
| Componente | Responsabilidad | Notas |
|---|---|---|
| Vistas (Hono JSX + htmx) | UI responsiva, sin SPA (`src/web/`) | Móvil primero |
| API | Autenticación, validación de entrada, orquestación (`src/api/`) | Zod en cada entrada |
| Motor de precios | Funciones **puras**: líneas + catálogo → totales. Modelos `grid`, `per_m2`, `fixed`, descuentos con tope (ADR-0002) (`src/domain/pricing/`) | Sin BD ni red; 95 % cobertura |
| Cotizaciones | Crear, editar, congelar precios, estados, vigencia (`src/db/quotes.ts`) | Transacciones |
| Catálogo | Productos, tablas por medida, accesorios, servicios, descuentos; importación de la lista digitalizada (`bun run catalog:import`) y ajuste masivo ±X % en `/catalog` | Solo admin |
| Módulo IA | Texto libre → `ExtractedLine[]` validado con Zod vía OpenRouter; resuelve el producto con el resolver de catálogo (sin MCP); marca faltantes (`src/ai/`) | Nunca devuelve precios |
| Servidor MCP | `POST /mcp` (HTTP streamable sin estado, misma sesión que `/api/*`): `buscar_producto`, `calcular_cotizacion`, `crear_borrador`, `listar_cotizaciones`, `obtener_pdf` (`src/mcp/`) | Para clientes MCP externos. Cambió en #28: eran 4 herramientas (se agregó `obtener_pdf`) |
| PDF | Cotización → PDF con PDFKit (`src/pdf/`, `GET /quotes/:id/pdf`) | Cambió en #24: Typst descartado (ADR-0004) |
| Bot Telegram | Adaptador delgado sobre el núcleo (grammY) | **Pendiente (#29)** |

## Flujo principal
1. La dueña escribe: "sala: 2 roller blackout paris 180x210 motorizados con cenefa".
2. Módulo IA → LLM → JSON → validación Zod → el código resuelve el producto contra el catálogo → líneas con flags `missing`/`uncertain`.
3. La dueña revisa y corrige las líneas y guarda el borrador; el motor de precios busca en la tabla, aplica el descuento estándar, suma accesorios e instalación, y calcula ITBMS con el catálogo vigente. La cotización guarda los precios congelados (`price_snapshot`).
4. Ajusta el borrador (descuento adicional dentro del máximo, visitas, vigencia) y cambia su estado.
5. Descarga el PDF → lo envía por WhatsApp.

## Calidad
CI en GitHub Actions (`ci.yml`, `e2e.yml`, `security.yml`, `ai-evals.yml`; ver `CONTEXTO_PROYECTO.md` §7). Despliegue de `main` en Render con Docker, solo con el CI en verde (#25).
