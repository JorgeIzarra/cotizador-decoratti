# Arquitectura

## Principio
**La IA interpreta, el código calcula, la dueña aprueba.**

## Original vs. final
- **Original** (enviada al profesor): `docs/original/Arquitectura_Cotizador_DECORATTI.drawio` — backend Rust (Axum + Tokio), Askama + htmx, sqlx, Typst, OpenRouter directo.
- **Final** (esta): TypeScript/Bun — ver [ADR-0001](adr/0001-typescript-en-lugar-de-rust.md). Se agrega **MCP** como capa entre la IA/Telegram y el núcleo.
- [[PENDIENTE día 10: exportar el diagrama final a `docs/arquitectura-final.drawio` + PNG]]

## Diagrama (final, borrador)
```mermaid
flowchart LR
  D[Dueña<br/>teléfono / PC] -->|HTTPS| WEB
  D -.->|mensaje| TG[Bot Telegram<br/>grammY]
  D -.->|PDF por WhatsApp| C[Cliente final]

  subgraph APP[App Bun + Hono — Render]
    WEB[Vistas JSX + htmx] --> API[Rutas / API]
    API --> CORE
    subgraph CORE[Núcleo de dominio]
      PRICE[Motor de precios<br/>puro, sin E/S]
      QUOTE[Cotizaciones<br/>estados, vigencia, congelado]
      CAT[Catálogo]
    end
    API --> AI[Módulo IA<br/>texto → JSON Zod]
    MCP[Servidor MCP<br/>herramientas del núcleo] --> CORE
    AI -->|tool calls| MCP
    TG --> AI
    API --> PDF[Generador PDF]
  end

  AI -->|prompt / JSON| LLM[LLM vía OpenRouter]
  CORE -->|Drizzle| DB[(PostgreSQL)]
```

## Componentes
| Componente | Responsabilidad | Notas |
|---|---|---|
| Vistas (Hono JSX + htmx) | UI responsiva, sin SPA | Móvil primero |
| API | Autenticación, validación de entrada, orquestación | Zod en cada entrada |
| Motor de precios | Funciones **puras**: líneas + catálogo → totales. Modelos `grid`, `per_m2`, `fixed`, descuentos con tope (ADR-0002) | Sin BD ni red; 95 % cobertura |
| Cotizaciones | Crear, editar, congelar precios, estados, vigencia | Transacciones |
| Catálogo | Productos, tablas por medida, accesorios, servicios, descuentos; importación de la lista digitalizada y ajuste masivo ±X % | Solo admin |
| Módulo IA | Texto libre → `ExtractedLine[]` validado con Zod; marca faltantes | Nunca devuelve precios |
| Servidor MCP | Expone `buscar_producto`, `crear_borrador`, `calcular_cotizacion`, `listar_cotizaciones` | Lo consumen la IA y Telegram |
| PDF | Cotización aprobada → PDF | Typst CLI o librería JS [[decidir en el issue]] |
| Bot Telegram | Adaptador delgado sobre IA + MCP | Fase 4 |

## Flujo principal
1. La dueña escribe/dicta: "sala: 2 roller blackout paris 180x210 motorizados con cenefa".
2. Módulo IA → LLM → JSON → validación Zod → líneas con campos `faltante`/`dudoso`.
3. El motor de precios busca en la tabla, aplica el descuento estándar, suma accesorios e instalación, y calcula ITBMS con el catálogo vigente.
4. La dueña revisa, corrige y **aprueba** → la cotización se guarda con precios congelados.
5. Genera el PDF → lo envía por WhatsApp.

## Calidad
CI en GitHub Actions (ver `CONTEXTO_PROYECTO.md` §12). Despliegue automático de `main` en Render.
