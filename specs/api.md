# API y herramientas MCP

> Describe lo que `main` hace **hoy** (v1.x). Los cambios de la v2 están en [`docs/v2/diseno.md`](../docs/v2/diseno.md) y pasan aquí cuando se construyen.
> Las vistas usan htmx: muchas rutas devuelven fragmentos HTML. Las rutas `/api/*` devuelven JSON (para pruebas, integración y, a futuro, el bot de Telegram, pendiente en #29).
> Todas requieren sesión salvo `/login`, `/health` y los estáticos de `/assets/*` (CSS, favicon; sin datos). Entradas validadas con Zod.

## Web (HTML)
| Método | Ruta | Descripción |
|---|---|---|
| GET/POST | `/login` | Formulario e inicio de sesión (`email`, `password`) |
| POST | `/logout` | Cierra la sesión y redirige a `/login` |
| GET | `/` | Historial de cotizaciones (`?status=` filtra; un estado desconocido muestra todas) |
| GET | `/quotes/new` | Formulario: cliente + texto libre |
| POST | `/quotes/new/extract` | Texto → líneas propuestas por la IA (fragmento htmx; si la IA falla, carga manual). Cambió en #22: antes `/quotes/extract` |
| GET | `/quotes/new/line?n=` | Tarjeta de línea vacía para agregar a mano (fragmento htmx) |
| POST | `/quotes/new/line/refresh` | Una tarjeta al cambiar el modelo o el accionamiento: devuelve las opciones de ese modelo, sin validar (fragmento htmx) |
| POST | `/quotes/new/edit` | «Editar líneas»: devuelve lo aprobado a las tarjetas y lo vuelve a comprobar contra el catálogo (fragmento htmx) |
| POST | `/quotes/new/review` | Líneas editadas → validación en el servidor y líneas aprobadas (fragmento htmx) |
| POST | `/quotes/new/save` | `customerName` + `lines` (JSON de las líneas aprobadas) → crea el borrador y responde `HX-Redirect: /quotes/:id`; sin cliente o con una línea sin producto del catálogo, aviso y no crea nada |
| GET/POST | `/quotes/:id` | Ver / editar borrador (cliente, vigencia, visitas extra y descuento adicional por línea con su máximo permitido), recalcular y guardar; las líneas se recalculan desde su `price_snapshot.input` |
| POST | `/quotes/:id/status` | Cambiar estado (`sent`, `accepted`, `rejected`) |
| GET | `/quotes/:id/pdf` | Descargar PDF |
| GET | `/catalog` | Productos por categoría y grupos de descuento (admin) |
| GET | `/catalog/:id` | Producto: precio o tabla, ajuste masivo y últimos cambios (admin) |
| POST | `/catalog/:id/price` | `price` (dólares, hasta 2 decimales) en `per_m2`/`fixed`; `markup` (%) en una tabla derivada (admin) |
| GET/POST | `/catalog/:id/cell` | Editor de una celda (`row`, `col`) / guardar `price` (vacío = no fabricable) (admin) |
| POST | `/catalog/:id/adjust/preview` | `percent` → vista previa del ajuste masivo, no guarda (admin) |
| POST | `/catalog/:id/adjust` | `percent` + `token` de la vista previa → aplica el ajuste masivo ±X % (admin) |
| POST | `/catalog/groups/:id` | `standard` y `max` (%) del grupo de descuento (admin) |

Cambió en #15/#18: la importación de la lista digitalizada no tiene ruta web (`POST /catalog/import` no existe); se hace por consola con `bun run catalog:import [carpeta]` (ver `data-model.md`).

## Sesión y roles (#16)
- Contraseñas con `Bun.password` (argon2id). Correo sin distinguir mayúsculas. Credenciales malas → 401 con un mensaje genérico (no revela si el correo existe).
- Sesión: cookie `session` **firmada** (HMAC-SHA256 con `SESSION_SECRET`, mínimo 32 caracteres; p. ej. `openssl rand -base64 32`) con id de usuario, vencimiento (7 días, verificado en el servidor) y `users.session_version` (una cookie sin versión cuenta como 0); `HttpOnly`, `SameSite=Lax`, `Secure` en producción. El usuario, su rol, si está activo y su versión se leen de la BD en cada petición.
- Revocación: la cookie solo sirve si su versión coincide con `users.session_version`. Suben la versión (y cierran **todas** las sesiones del usuario): `POST /logout`, cambiar la contraseña (el dispositivo que la cambia recibe una cookie nueva), resetearla y desactivar la cuenta. No se cierra un dispositivo suelto. Rotar `SESSION_SECRET` cierra las de todos.
- Contraseñas: al menos 12 caracteres (máximo 200) y un símbolo (un carácter que no sea letra, número ni espacio). Se aplica al admin del seed, al cambio de contraseña y a las temporales.
- Cuenta desactivada (`users.active = false`): el login responde el mismo 401 genérico (después de verificar la contraseña) y su sesión abierta deja de servir.
- Contraseña temporal (`users.must_change_password`): tras el login va a `/account`; hasta cambiarla solo se permiten `/account`, `/account/password` y `/logout`. Lo demás → 302 a `/account` (htmx: 403 con `HX-Redirect: /account`; `/api/*` y `/mcp`: 403 `PASSWORD_CHANGE_REQUIRED`).
- Sin sesión: `/api/*` y `/mcp` → 401 `UNAUTHORIZED`; el resto → 302 a `/login` (peticiones htmx: 401 con `HX-Redirect: /login`).
- Roles: `/catalog` y `/catalog/*` solo `admin`; `staff` → 403 (página HTML; JSON `FORBIDDEN` solo bajo `/api/*` y `/mcp`).
- Los formularios `POST` de otro origen se rechazan con 403 (CSRF). El origen público se toma de `APP_ORIGIN` o, si está vacío, de `RENDER_EXTERNAL_URL`; sin ninguno se compara con la URL de la petición (desarrollo local).
- Límite de intentos: tras 5 intentos en 15 minutos para un mismo correo, `POST /login` responde 429 hasta que pase la ventana; un acierto reinicia el contador. Además, 20 intentos en 15 minutos desde una misma IP (cualquier correo; se cuentan antes de verificar, así las peticiones en paralelo no se cuelan, y un acierto no reinicia la cuenta) frenan esa IP con 429, también para contraseñas correctas: una oficina detrás de la misma IP comparte el límite. La IP sale de `CF-Connecting-IP` (Cloudflare, delante de Render); `X-Forwarded-For` no se usa porque Render agrega al valor del cliente y se puede falsificar. Sin esa cabecera (local) no hay límite por IP. Todo en memoria (una sola instancia).
- Cabeceras de seguridad (`secureHeaders` de Hono) en toda respuesta: `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin` (con `no-referrer` el navegador manda `Origin: null` y el CSRF rechazaría los formularios), `Cross-Origin-Opener-Policy`/`-Resource-Policy: same-origin`; HSTS de 1 año solo en producción. Las respuestas HTML llevan además CSP: `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'` (sin `unsafe-inline` ni `unsafe-eval`: htmx con `allowEval: false` e `includeIndicatorStyles: false`, sin código en atributos). El PDF no lleva CSP para no bloquear el visor del navegador.
- Tamaño: un cuerpo de más de 1 MB → 413 (`PAYLOAD_TOO_LARGE` en JSON bajo `/api` y `/mcp`).
- Cuota de IA: 30 interpretaciones por usuario y hora, compartidas entre `POST /api/extract` (429 `RATE_LIMITED`) y `POST /quotes/new/extract` (200 con la carga manual y el aviso). Cuenta antes de validar el cuerpo.
- Usuario admin inicial: `bun run db:seed` lo crea desde `ADMIN_EMAIL`, `ADMIN_PASSWORD` (regla de contraseñas de arriba) y `ADMIN_NAME` (opcional). Si el correo ya existe no lo modifica.

## Mi cuenta y Usuarios
- `GET /account` (toda sesión): nombre, correo y rol; formulario de contraseña; con contraseña temporal, la vista «Elige tu contraseña» sin navegación. Admin ve el enlace a `/users`.
- `POST /account/password` `{ current, password, confirm }`: valida la regla, que coincidan y que la nueva sea distinta; verifica la actual (5 fallos en 15 minutos → 429, en memoria como el login). Éxito: guarda el hash, quita `must_change_password`, sube la versión, emite cookie nueva y redirige a `/` (si era temporal) o a `/account?listo=1`. Errores → 400 con la página y el aviso.
- `/users` y `/users/*`: solo `admin` (staff → 403, como el catálogo). Fragmentos htmx con 200 también en error.
  - `GET /users`: lista (activas primero) con rol y estado; la propia cuenta sin acciones.
  - `POST /users` `{ name, email, role }`: crea la cuenta con una **contraseña temporal** generada (`xxxx-xxxx-xxxx`, alfabeto sin 0/o/1/l/i, ≈ 59 bits) y `must_change_password`. La temporal se muestra **una sola vez** en la respuesta (`Cache-Control: no-store`), nunca se guarda en claro ni se registra. Correo repetido o inválido, nombre vacío → aviso y conserva lo escrito.
  - `POST /users/:id/role` `{ role }`, `POST /users/:id/active` `{ active: "true" | "false" }`, `POST /users/:id/reset` (nueva temporal, `must_change_password`, cierra sesiones). Desactivar también cierra sesiones. Ninguna acción sobre la propia cuenta (se usa Mi cuenta).
  - Siempre queda al menos una cuenta admin activa: la transacción bloquea (`FOR UPDATE`) las cuentas admin activas antes de quitar un rol o desactivar, así dos cambios simultáneos no las dejan en cero.
  - No se borran usuarios: sus cotizaciones y cambios de catálogo los referencian; se desactivan.

## Administración del catálogo (#18, AC-15, AC-16, AC-17)
- Solo `admin` (guardia en `/catalog/*`), formularios con CSRF. Los fragmentos htmx responden **200** también con errores de validación (`role="alert"`): htmx no muestra 4xx.
- Entradas como texto, sin float: montos en dólares con hasta 2 decimales (`45.50` → 4550 centavos; se aceptan `$` y comas de miles bien formadas, `1,234.50`; la coma decimal `45,50` se rechaza con un aviso que pide el punto), porcentajes con hasta 2 decimales (`16.67` → 1667 bp). Montos entre 0 y 2 147 483 647 centavos.
- Celda vacía = medida no fabricable (`null`). `row`/`col` se validan contra la tabla. Una tabla derivada (Ripple Fold) no tiene celdas: se edita su recargo y el ajuste masivo se hace en su base (que también la mueve).
- Ajuste masivo de una línea (un producto): cada celda (o el precio por m² / fijo) pasa a `round_half_up(actual × (10000 + bp) / 10000)` (BR-10); las celdas `null` siguen `null`. Rango −90 % a +100 %, distinto de 0 [[PENDIENTE: confirmar el rango con la dueña]].
  - Primero **vista previa** (no guarda) con antes → después, las tablas derivadas que también cambian (p. ej. Ripple Fold) y un `token`: huella del producto, el porcentaje, los precios actuales y el nº de cambios registrados del producto. Aplicar recalcula en el servidor desde la BD, en **una transacción** con `SELECT … FOR UPDATE`; si el `token` no coincide (otro porcentaje, otro producto, otro cambio o un segundo toque, aunque el ajuste no haya movido ningún precio) no aplica y pide revisar de nuevo.
  - El registro del ajuste guarda `bp` y los precios de antes (celdas, o precio por m² y fijo).
- Grupos de descuento: `standard ≤ max`, ambos entre 0 % y 100 % (BR-06); se leen y escriben en una transacción con `FOR UPDATE`. Si la validación falla, el formulario conserva lo escrito.
- Cada cambio (precio, celda, recargo, ajuste, descuento) se registra en `catalog_changes` con usuario y fecha; la página del producto muestra los últimos. `loadCatalog` lee la BD sin caché: una cotización nueva usa el precio editado de inmediato (AC-15).
- Fuera de alcance de #18: accesorios, servicios de instalación, zonas y ajustes generales. `catalog:import` sobrescribe los precios editados a mano con los del JSON y avisa en consola si hay filas en `catalog_changes`.

## JSON
| Método | Ruta | Cuerpo / respuesta |
|---|---|---|
| GET | `/health` | `{ ok: true, db: "up" \| "down" \| "unknown" }` — `down` si la BD no responde; `unknown` sin `DATABASE_URL` |
| POST | `/api/extract` | `{ text }` (1–2000 caracteres) → `{ lines: ExtractedLine[] }`; 400 `VALIDATION_ERROR` si el cuerpo no es válido; 503 `AI_UNAVAILABLE` si el LLM falla, se agota el timeout (20 s) o devuelve dos respuestas inválidas (se reintenta 1 vez con el error de Zod) → carga manual. `productId` lo resuelve el código, nunca el LLM; `quantity`, `widthCm`, `heightCm` en `null` llevan flag `missing`. Requiere sesión. |
| POST | `/api/quotes` | `{ customer, lines: QuoteLineInput[], zoneId?, extraVisits?, sourceText?, validUntil? }` → 201 `Quote` (borrador con número, ver "Cotizaciones (#19)") |
| GET | `/api/quotes?status=&limit=` | `{ quotes: QuoteSummary[] }` (más reciente primero; `limit` 1–200, por defecto 50) |
| GET | `/api/quotes/:id` | `Quote` |
| PATCH | `/api/quotes/:id` | `{ customer?, lines?, zoneId?, extraVisits?, sourceText?, validUntil? }` → `Quote`; solo `draft`, si no 409 `INVALID_STATE` |
| POST | `/api/quotes/:id/status` | `{ status: "sent" \| "accepted" \| "rejected" }` → `Quote`; transición inválida → 409 `INVALID_STATE` |
| POST | `/api/quotes/:id/requote` | solo `expired` → 201 `Quote` nueva con precios vigentes. Sin botón en la web |

No implementadas (estaban en el borrador): `POST /api/quotes/preview` (la vista previa sin guardar existe solo como herramienta MCP `calcular_cotizacion`, #28) y `GET /api/catalog` (los productos activos se consultan con `buscar_producto` o en `/catalog`, solo admin). [[PENDIENTE: agregarlas solo si las pide el bot de Telegram (#29)]]

## Cotizaciones (#19)
- **El servidor nunca confía en el cliente:** los esquemas Zod son estrictos (un campo desconocido como `unitPriceCents`, `description` o `manualPriceCents` → 400 `VALIDATION_ERROR`); cada `productId` y `accessoryIds` se vuelve a buscar en el catálogo **activo** (`loadCatalog`) y todo monto sale de `priceLine`. Un id inexistente o inactivo → 400 `VALIDATION_ERROR` con `details.line`. La descripción la arma el servidor. El usuario sale de la sesión.
- `QuoteLineInput` = `LineInput` del motor (`src/domain/pricing`) + `room` + `fabric`: `{ productId, quantity?, widthCm?, heightCm?, pieces?, motorized?, valance?, twoWay?, accessoryIds?, extraDiscountBp?, room?, fabric? }`; `room` y `fabric` (tela/color, BR-14) son texto de 1–100 caracteres tras recortar espacios, no entran al motor y se copian en `price_snapshot.input`, así se conservan al recalcular el borrador y al re-cotizar; medidas enteras 1–2000 cm, 1–50 líneas. Producto `per_m2` sin `pieces`: se toman `quantity` piezas de `widthCm × heightCm`. Difiere del `LineInput` de abajo (`motorId`, `profileMeters`, `uninstall`, `manualPriceCents` no existen aún) [[PENDIENTE: precio manual (AC-03) y perfiles/desinstalación]].
- `customer`: `{ name, phone?, address?, taxId? }`. En `PATCH` todos son opcionales: un campo **omitido se conserva** y `null` lo **borra** (`phone`, `address`, `taxId`; el nombre no se puede borrar). `validUntil` en `PATCH` no puede quedar antes de la emisión ni de hoy (Panamá). Errores del motor → 422 con su código; un área o monto que no cabe en `integer` de PostgreSQL (2 147 483 647) → 422 `AMOUNT_OUT_OF_RANGE` (con `details.line` si es una línea, sin él si es la suma) (`DISCOUNT_ABOVE_MAX` lleva `details.maxAllowedBp` y `details.line`).
- Totales (BR-08, BR-09): `quoteTotals` del motor con `zones.surcharge_cents` de `zoneId` (`null` = sin zona; inexistente → 400 `VALIDATION_ERROR`), `extraVisits` (entero 0–100) y `settings.itbms_bp` / `settings.visit_price_cents` leídos de la BD. Editar zona o visitas de un borrador recalcula los totales sin tocar las líneas congeladas; el `PATCH` lee zona, visitas y líneas con la fila bloqueada (`FOR UPDATE`), así dos ediciones simultáneas no se pisan. Re-cotizar conserva zona y visitas.
- Vencimiento y numeración: BR-11 y BR-13. Índice parcial `quotes_due_idx (status, valid_until) WHERE status IN ('draft','sent')` para el vencimiento en cada lectura.
- [[PENDIENTE: permisos por rol o propietario sobre las cotizaciones; hoy cualquier usuario con sesión ve y edita todas.]]
- [[PENDIENTE: re-cotizar dos veces la misma cotización vencida crea dos cotizaciones nuevas; no hay enlace `requoted_from` ni bloqueo.]]

## Tipos clave
```ts
type ExtractedLine = {
  room: string | null;
  productQuery: string;              // texto tal como lo dijo la dueña ("roller blackout paris")
  category: "roller" | "roller_volume" | "curtain" | "awning" | "film" | "mesh" | null;
  productId: string | null;          // lo resuelve el código contra el catálogo (mismo resolver que buscar_producto)
  candidates: { id: string; name: string }[]; // varias coincidencias en el catálogo (#53); [] si no.
                                     // Los pone el código con el ProductResolver, nunca el LLM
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
  productId: string; quantity?: number; widthCm?: number; heightCm?: number;
  pieces?: Piece[];                  // per_m2: medidas de cada pieza
  motorized?: boolean; valance?: boolean; twoWay?: boolean;
  accessoryIds?: string[];           // motor, control, cargador… (solo los de precio fijo)
  extraDiscountBp?: number;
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
`{ error: { code: "VALIDATION_ERROR" | "NOT_FOUND" | "INVALID_STATE" | "INVALID_MEASURE" | "MEASURE_OUT_OF_RANGE" | "MEASURE_NOT_AVAILABLE" | "INVALID_QUANTITY" | "INVALID_DISCOUNT" | "ACCESSORY_NOT_APPLICABLE" | "MOTOR_REQUIRED" | "DISCOUNT_ABOVE_MAX" | "AMOUNT_OUT_OF_RANGE" | "AI_UNAVAILABLE" | "UNAUTHORIZED" | "FORBIDDEN" | "PASSWORD_CHANGE_REQUIRED" | "PAYLOAD_TOO_LARGE" | "RATE_LIMITED" | "INTERNAL" (solo MCP), message, details? } }`

## Servidor MCP (`/mcp`, transporte HTTP streamable)
| Herramienta | Entrada | Salida |
|---|---|---|
| `buscar_producto` | `{ query }` (1–200 caracteres) | `{ products: { id, name, category, partial? }[] }`: productos **activos** cuyo nombre aparece completo en `query` (mismo resolver que `/api/extract`); sin coincidencia exacta, sugerencias con `partial: true`, que no se usan sin que la dueña confirme |
| `calcular_cotizacion` | `{ lines: QuoteLineInput[] sin extraDiscountBp, zoneId?, extraVisits? }` | `QuoteTotals` (no guarda) |
| `crear_borrador` | `{ customer, lines: QuoteLineInput[] sin extraDiscountBp, zoneId? }` | `{ quoteId, code, totals }`: `code` = número correlativo; `totals` = montos de la cotización (sin líneas); el usuario sale de la sesión. No acepta `extraVisits`: las visitas extra se agregan al editar el borrador en la app |
| `listar_cotizaciones` | `{ status? }` | `{ quotes: QuoteSummary[] }` (las 50 más recientes) |
| `obtener_pdf` | `{ quoteId }` | `content`: texto JSON `{ quoteId, code, url }` + recurso `{ uri: "/quotes/:id/pdf", mimeType: "application/pdf", blob }` (PDF en base64, el mismo de `GET /quotes/:id/pdf`); inexistente → `NOT_FOUND` |
Las herramientas **nunca** aceptan precios ni descuentos como entrada (los descuentos adicionales solo los aplica la dueña en la interfaz): los esquemas son estrictos y una clave desconocida (`extraDiscountBp`, `unitPriceCents`…) se rechaza con un error de validación MCP.
- Transporte sin estado (un servidor por petición, respuestas JSON): solo `POST /mcp`; `GET` y `DELETE` → 405 (no hay stream SSE ni sesión MCP). Misma sesión que `/api/*` (cookie `session`): sin sesión 401 `UNAUTHORIZED`. Ningún rol se restringe hoy en `/mcp`.
- Resultado: JSON en `content[0].text`. Un error del dominio vuelve con `isError: true` y `{ error: { code, message, details? } }` (mismos códigos que la API); un error inesperado → `INTERNAL` genérico (el detalle solo va al log del servidor).
