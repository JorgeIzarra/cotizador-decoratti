# Modelo de datos

> Describe lo que `main` hace **hoy** (v1.x). Los cambios de la v2 están en [`docs/v2/diseno.md`](../docs/v2/diseno.md) y pasan aquí cuando se construyen.
> Fuente definitiva: el esquema Drizzle en `src/db/schema.ts`; este documento se actualiza con cada migración.
> Dinero en **centavos** (`integer`), medidas en **cm**/**cm²** (`integer`), porcentajes en **puntos básicos** (`integer`, 1 % = 100).

```mermaid
erDiagram
  discount_groups ||--o{ products : agrupa
  discount_groups ||--o{ accessories : agrupa
  products ||--o| price_grids : "tabla (si grid)"
  products ||--o{ product_variants : tiene
  users ||--o{ quotes : crea
  customers ||--o{ quotes : recibe
  zones ||--o{ quotes : aplica
  quotes ||--|{ quote_lines : contiene
  products ||--o{ quote_lines : "referencia"
  users ||--o{ catalog_changes : registra
  products ||--o{ catalog_changes : "cambios de precio"
  discount_groups ||--o{ catalog_changes : "cambios de descuento"

  discount_groups {
    uuid id PK
    text name "Rollers Económica/Paris/NY..."
    int standard_bp "cotizar con"
    int max_bp "descuento máximo"
  }
  products {
    uuid id PK
    text category "roller | roller_volume | curtain | awning | film | mesh"
    text name "Línea Paris, Velo Liso – Riel Grabber, Summer Glass AP0580..."
    text pricing_model "grid | per_m2 | fixed"
    int price_per_m2_cents "si per_m2"
    int list_price_cents "si fixed"
    int min_area_cm2 "si per_m2 (papel: 10000)"
    bool includes_installation "papel y mallas: true"
    text install_service_code "servicio por defecto (manual)"
    text install_service_motor_code "servicio si es motorizado"
    uuid discount_group_id FK
    text notes "ancho de rollo, garantía, tonalidades..."
    bool active
  }
  price_grids {
    uuid product_id PK, FK
    text unit "inch | cm"
    jsonb widths "ej. [30,35,40,...] (pulgadas) o [200, 250, 300,...] (cm enteros para toldos)"
    jsonb heights "idem"
    jsonb cells "matriz alto × ancho de centavos; null = no fabricable"
    text derived_from "product_id base (Ripple Fold = Hotelero)"
    int derived_markup_bp "recargo en bp sobre la tabla base"
    timestamptz updated_at
  }
  product_variants {
    uuid id PK
    uuid product_id FK
    text name "tela / color / tonalidad (sin efecto en precio)"
    bool active
  }
  accessories {
    uuid id PK
    text kind "valance | motor | control | charger | awning_motor | awning_control | profile | two_way_rail | baton"
    text name "Motor 6N con wifi — 1 lienzo, Cenefa 60 pulgadas..."
    text pricing "fixed | per_linear_m | tier_by_width"
    int list_price_cents
    int tier_max_width_cm "cenefas: límite superior del tramo"
    text applies_to "roller | curtain | awning"
    uuid discount_group_id FK
    bool active
  }
  install_services {
    text code PK "roller_manual, roller_motor, roller_uninstall, profiles, curtain_manual, curtain_motor, awning_manual, awning_motor"
    text name
    int price_cents
    text unit "piece | set"
  }
  zones {
    uuid id PK
    text name
    int surcharge_cents
  }
  settings {
    text key PK "itbms_bp=700, validity_days=15, visit_price_cents, next_quote_number, seller_name (vacío o [DEMO] → la pública de src/pdf/company.json, P-22), company_header {name,phones,email,taxId} (privado en producción, BR-14)..."
    jsonb value
  }
  users {
    uuid id PK
    text name
    text email UK
    text password_hash
    text role "admin | staff"
    boolean active "false = no entra; se desactiva, no se borra"
    boolean must_change_password "contraseña temporal pendiente"
    integer session_version "va en la cookie; subirla cierra sus sesiones (migración 0006)"
  }
  catalog_changes {
    uuid id PK
    uuid user_id FK "quién"
    uuid product_id FK "si el cambio es de un producto"
    uuid discount_group_id FK "si el cambio es de un grupo"
    text action "price | cell | markup | adjust | discount"
    jsonb detail "antes/después; celda; ajuste: bp y precios de antes"
    timestamptz created_at "cuándo"
  }
  customers {
    uuid id PK
    text name
    text phone
    text address "dirección o proyecto (PH...)"
    text tax_id "opcional"
  }
  quotes {
    uuid id PK
    int number UK "correlativo, 3056..."
    uuid user_id FK
    uuid customer_id FK
    uuid zone_id FK
    text status "draft | sent | accepted | rejected | expired"
    int extra_visits
    int lines_total_cents
    int zone_surcharge_cents
    int visits_cents
    int subtotal_cents
    int itbms_cents
    int total_cents
    text source_text "texto original de la dueña"
    date issued_at
    date valid_until
    timestamptz created_at
    timestamptz updated_at
  }
  quote_lines {
    uuid id PK
    uuid quote_id FK
    uuid product_id FK "nullable si es manual"
    int position
    text room "ambiente (opcional)"
    varchar100 fabric "tela/color (opcional, BR-14/BR-15; migración 0005)"
    text description "Suministro e instalación de ... — 180 × 210"
    text unit "piece | m2"
    int quantity "piezas"
    int area_cm2 "si unit = m2"
    int width_cm
    int height_cm
    bool motorized
    bool valance
    bool two_way
    int unit_price_cents
    int extra_discount_bp
    int extra_discount_cents
    int line_total_cents
    bool manual_price
    jsonb price_snapshot "{ input: entrada al motor, priced: componentes lista/estándar/neto, totales }"
    jsonb ai_flags "missing / uncertain"
  }
```

## Restricciones clave
- `CHECK (width_cm BETWEEN 1 AND 2000)`, `CHECK (products.list_price_cents >= 0)`, `CHECK (quantity > 0)`, `CHECK (total_cents >= 0)`, `CHECK (extra_discount_bp BETWEEN 0 AND 10000)`.
- Además (migraciones `0000_initial` y `0001_money_nonneg_checks`): **todos** los montos y precios en centavos `>= 0` (incluidos `quotes.*_cents` y `quote_lines.extra_discount_cents`); `discount_groups.standard_bp <= max_bp` y ambos en 0–10000 (BR-06); `valid_until >= issued_at`; un producto `per_m2` exige `price_per_m2_cents`; los campos enumerados (`category`, `pricing_model`, `status`, `role`, `unit`, `kind`…) llevan `CHECK ... IN (...)`.
- Migración `0002_fixed_price_grid_cm`: `products.list_price_cents` (obligatorio si `fixed`, `>= 0`) y `price_grids.unit IN ('inch','cm')` (toldos en cm enteros, D-11).
- Migración `0003_catalog_changes`: registro de cambios del catálogo hechos desde la interfaz (#18, AC-16): quién y cuándo; exige `product_id` o `discount_group_id`.
- Migración `0004_quotes_due_index`: índice parcial `quotes (status, valid_until) WHERE status IN ('draft','sent')` para el vencimiento automático (BR-11).
- Migración `0005_quote_line_fabric`: `quote_lines.fabric` `varchar(100)` (tela/color por línea, #60).
- Una migración ya aplicada no se edita: los cambios van en una migración nueva (Drizzle no reaplica una migración registrada).
- `jsonb` usa un tipo propio en `schema.ts` (cast `::text::jsonb`) porque con `Bun.SQL` el `jsonb` de Drizzle guarda los valores doblemente codificados.
- `quote_lines.quote_id` con `ON DELETE CASCADE`. Productos y accesorios se desactivan, no se borran.
- Cotización + líneas + avance de `next_quote_number` en **una transacción** (BR-13). Líneas `m2`: `quantity` = piezas, `area_cm2` = área cobrada; los m² × 100 quedan en `price_snapshot.priced.quantity`.
- Las tablas (`price_grids`) se validan con Zod al importar: anchos y altos crecientes, matriz rectangular, celdas ≥ 0 o null.

## Catálogo en JSON (importador, #15, AC-14)
- **Dónde:** `data/catalog-demo/*.json` (catálogo **[DEMO]** del repo, lo carga `bun run db:seed`) y `$PRIVATE_DATA_DIR/catalog/*.json` (catálogo real, lo carga `bun run catalog:import [carpeta]`). Se leen todos los `.json` de la carpeta en orden alfabético y se **unen** en un solo catálogo; las referencias se validan sobre el catálogo unido.
- **Formato** (camelCase, objetos estrictos: un campo desconocido es un error):
  ```jsonc
  {
    "discountGroups": [{ "key": "rollers", "name": "...", "standardBp": 4000, "maxBp": 5000 }],
    "installServices": [{ "code": "roller_manual", "name": "...", "priceCents": 1500, "unit": "piece" }],
    "products": [{
      "key": "roller-paris", "category": "roller", "name": "...", "pricingModel": "grid",
      "discountGroup": "rollers",                       // key del grupo
      "pricePerM2Cents": 2500, "minAreaCm2": 10000,     // si per_m2
      "listPriceCents": 2000,                           // si fixed
      "includesInstallation": false, "installServiceCode": "roller_manual", "installServiceMotorCode": "roller_motor",
      "notes": "...", "active": true, "variants": ["Blanco", "Gris"],
      "grid": { "unit": "inch", "widths": [30, 35], "heights": [36, 48], "cells": [[4000, 4500], [4400, null]] }
      // o derivada: "grid": { "derivedFrom": "curtain-hotelero", "derivedMarkupBp": 1500 }
    }],
    "accessories": [{ "key": "valance-48", "kind": "valance", "name": "...", "pricing": "tier_by_width",
      "listPriceCents": 3000, "tierMaxWidthCm": 122, "appliesTo": "roller", "discountGroup": "accesorios" }]
  }
  ```
- **Validación (Zod, antes de tocar la BD):** las mismas reglas que los CHECK: `per_m2` exige `pricePerM2Cents`, `fixed` exige `listPriceCents`, `grid` exige `grid` (y los demás modelos no la llevan), `standardBp ≤ maxBp` en 0–10000 (BR-06), `tier_by_width` exige `tierMaxWidthCm`, `film` y `mesh` exigen `minAreaCm2 > 0` (BR-03, D-06), montos y medidas enteros entre 0 y 2 147 483 647 (`integer` de PostgreSQL). Tablas: `unit` `inch` o `cm` (los toldos se digitalizan ya en **cm enteros**, D-11; no se aceptan metros ni decimales), anchos y altos enteros **estrictamente crecientes**, `cells` con una fila por alto y una celda por ancho, celdas enteras ≥ 0 o `null`. Una tabla derivada no lleva medidas ni celdas, su `derivedFrom` apunta a un producto con tabla propia (no derivada) y su recargo es ≥ 0. Keys y códigos únicos; las referencias (`discountGroup`, códigos de instalación, `derivedFrom`) deben existir.
- **Identidad:** el `id` de cada fila es un UUIDv5 de su `key` con el namespace fijo `6746298b-0a4f-486c-8f55-834bb9b3ea2b` (variantes: `<key del producto>/<nombre>`). Reimportar el mismo JSON no crea filas nuevas (**idempotente**).
- **Escritura:** una sola transacción, en este orden: grupos de descuento → servicios de instalación → productos → tablas → variantes → accesorios (upsert por `id`/`code`). `updated_at` de una tabla solo cambia si cambian sus medidas, celdas o derivación; si un producto deja de ser `grid` se borra su fila de `price_grids`. Un catálogo **sin productos se rechaza** (desactivaría todo, p. ej. si falta `products.json`). Si algo falla a mitad, la transacción no deja nada escrito.
- **Desactivar, no borrar:** `catalog:import` deja `active = false` en los productos, variantes y accesorios que ya no vienen en el JSON; las variantes heredan el `active` de su producto. Los grupos de descuento y los servicios de instalación no tienen `active`: los que sobran se quedan. `db:seed` carga el catálogo DEMO **solo si `products` está vacío** y nunca desactiva, para no apagar el catálogo real en producción; con `NODE_ENV=production` o `PRIVATE_DATA_DIR` definido no lo carga (avisa en consola).
- **Muestra contra el PDF (AC-14, solo local):** `$PRIVATE_DATA_DIR/golden/catalog-cells.json` = `{ cells: [{ product, width, height, cents | null, toleranceCents? }], prices: [{ kind: product | accessory | service, key, cents }] }`, con medidas en la unidad de la tabla y valores leídos a mano del PDF (no del JSON extraído). Va fuera de `catalog/` porque el importador lee todos los `.json` de esa carpeta. `toleranceCents` cubre las tablas Ripple Fold que la lista imprime redondeadas al dólar.
- **Lectura:** `loadCatalog(db)` (`src/db/catalog.ts`) devuelve el `Catalog` del motor de precios (ids = UUID de la BD): productos (con sus códigos de instalación) y accesorios activos, todos los grupos de descuento, todos los servicios de instalación y todas las tablas (una derivada activa puede apoyarse en una base inactiva).
