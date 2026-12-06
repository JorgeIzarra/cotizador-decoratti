# API y herramientas MCP (borrador)

> Las vistas usan htmx: muchas rutas devuelven fragmentos HTML. Las rutas `/api/*` devuelven JSON (para Telegram, pruebas e integración).
> Todas requieren sesión salvo `/login` y `/health`. Entradas validadas con Zod.

## Web (HTML)
| Método | Ruta | Descripción |
|---|---|---|
| GET/POST | `/login`, `/logout` | Sesión |
| GET | `/` | Historial de cotizaciones (filtro por estado) |
| GET | `/quotes/new` | Formulario: cliente + texto libre |
| POST | `/quotes/extract` | Texto → líneas propuestas por la IA (fragmento htmx) |
| GET/POST | `/quotes/:id` | Ver / editar borrador, recalcular |
| POST | `/quotes/:id/status` | Cambiar estado (`sent`, `accepted`, `rejected`) |
| GET | `/quotes/:id/pdf` | Descargar PDF |
| GET/POST | `/catalog`, `/catalog/:id` | Productos, tablas (editar celda), accesorios, servicios, descuentos, zonas, ajustes (admin) |
| POST | `/catalog/:id/adjust` | Ajuste masivo ±X % de una línea (admin) |
| POST | `/catalog/import` | Importar lista digitalizada (JSON validado) (admin) |

## JSON
| Método | Ruta | Cuerpo / respuesta |
|---|---|---|
| GET | `/health` | `{ ok: true, db: "up" \| "down" \| "unknown" }` — `down` si la BD no responde; `unknown` sin `DATABASE_URL` |
| POST | `/api/extract` | `{ text }` (1–2000 caracteres) → `{ lines: ExtractedLine[] }`; 400 `VALIDATION_ERROR` si el cuerpo no es válido; 503 `AI_UNAVAILABLE` si el LLM falla, se agota el timeout (20 s) o devuelve dos respuestas inválidas (se reintenta 1 vez con el error de Zod) → carga manual. `productId` lo resuelve el código, nunca el LLM; `quantity`, `widthCm`, `heightCm` en `null` llevan flag `missing`. [[PENDIENTE: exigir sesión al llegar la auth (#16)]] |
| POST | `/api/quotes/preview` | `{ lines: LineInput[], zoneId, extraVisits }` → `QuoteTotals` (no guarda) |
| POST | `/api/quotes` | crea borrador → `Quote` |
| GET | `/api/quotes?status=` | lista |
| GET | `/api/quotes/:id` | detalle |
| PATCH | `/api/quotes/:id` | editar borrador |
| POST | `/api/quotes/:id/status` | `{ status }` |
| GET | `/api/catalog` | productos + variantes activos |

## Tipos clave
```ts
type ExtractedLine = {
  room: string | null;
  productQuery: string;              // texto tal como lo dijo la dueña ("roller blackout paris")
  category: "roller" | "roller_volume" | "curtain" | "awning" | "film" | "mesh" | null;
  productId: string | null;          // resuelto contra el catálogo (buscar_producto)
  fabric: string | null;             // tela / color / tonalidad mencionada
  rail: "grabber" | "hotelero" | "ripple_fold" | null;   // cortinas
  quantity: number | null;          // entero > 0
  widthCm: number | null;           // cm, entero > 0
  heightCm: number | null;          // cm, entero > 0
  motorized: boolean | null;
  motorHint: string | null;          // "batería", "wifi"... si lo menciona
  valance: boolean | null;           // cenefa
  twoWay: boolean | null;            // riel dos vías / 2 paños
  notes: string | null;             // si menciona precios/descuentos se descarta (null) con flag uncertain en "notes"
  flags: { field: string; kind: "missing" | "uncertain"; reason: string }[];
  // Producto sin coincidencia única en el catálogo → un solo flag { field: "productId", kind: "uncertain" },
  // puesto por el código; los flags del LLM sobre productQuery/productId se ignoran.
  // productQuery/room/fabric/motorHint con montos se conservan con flag uncertain; el reason de un
  // flag del LLM con montos se reemplaza por un motivo genérico (AC-25).
};  // Sin precios ni descuentos: si el LLM los devuelve, se descartan (BR-15)

type LineInput = {                   // lo que la dueña confirma y se envía al motor
  productId: string; quantity: number; widthCm: number; heightCm: number;
  motorId?: string; valance?: boolean; twoWay?: boolean; profileMeters?: number;
  uninstall?: boolean; extraDiscountBp?: number; manualPriceCents?: number; room?: string;
};

type QuoteTotals = {
  lines: {
    description: string; unit: "piece" | "m2"; quantity: number;
    unitPriceCents: number; extraDiscountCents: number; lineTotalCents: number;
    components: { kind: string; name: string; listCents: number; standardBp: number; netCents: number }[];
  }[];
  linesTotalCents: number; zoneSurchargeCents: number; visitsCents: number;
  subtotalCents: number; itbmsCents: number; totalCents: number;
};
```

## Errores
`{ error: { code: "VALIDATION_ERROR" | "NOT_FOUND" | "INVALID_STATE" | "INVALID_MEASURE" | "MEASURE_OUT_OF_RANGE" | "MEASURE_NOT_AVAILABLE" | "DISCOUNT_ABOVE_MAX" | "AI_UNAVAILABLE" | "UNAUTHORIZED", message, details? } }`

## Servidor MCP (`/mcp`, transporte HTTP streamable)
| Herramienta | Entrada | Salida |
|---|---|---|
| `buscar_producto` | `{ query }` | productos/variantes que coinciden |
| `calcular_cotizacion` | `{ lines: LineInput[] sin descuentos ni precios, zoneId?, extraVisits? }` | `QuoteTotals` |
| `crear_borrador` | `{ customer, lines, zoneId? }` | `{ quoteId, code, totals }` |
| `listar_cotizaciones` | `{ status? }` | resumen |
| `obtener_pdf` | `{ quoteId }` | URL de descarga |
Las herramientas **nunca** aceptan precios ni descuentos como entrada (los descuentos adicionales solo los aplica la dueña en la interfaz).
