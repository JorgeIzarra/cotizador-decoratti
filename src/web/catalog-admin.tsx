// Administración del catálogo (#18, AC-15, AC-16, AC-17; specs/api.md). Solo admin: la guardia
// de rol y el CSRF están en createApp. Fragmentos htmx con 200 también en error (htmx no muestra 4xx).
import { asc, count, desc, eq } from "drizzle-orm";
import { type Context, Hono } from "hono";
import { html } from "hono/html";
import type { Child } from "hono/jsx";
import { z } from "zod";
import type { AuthDeps, AuthEnv } from "../api/auth";
import { catalogChanges, discountGroups, priceGrids, products, users } from "../db/schema";
import { adjustCents } from "../domain/pricing";
import { PageHeader } from "./components";
import { categoryLabels } from "./extract-view";
import { Layout } from "./layout";

type Db = AuthDeps["db"];
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
type ProductRow = typeof products.$inferSelect;
type GridRow = typeof priceGrids.$inferSelect;
type GroupRow = typeof discountGroups.$inferSelect;
type Cells = (number | null)[][];

const MAX_CENTS = 2_147_483_647; // integer de PostgreSQL
const ADJUST_MIN_BP = -9000; // [[PENDIENTE: confirmar el rango con la dueña]] (specs/api.md)
const ADJUST_MAX_BP = 10_000;

// Entradas como texto, sin float

/**
 * "$1,234.5" → 123450 centavos; null si no es un monto válido (≥ 0, hasta 2 decimales).
 * La coma solo vale como separador de miles bien formado: "45,50" (coma decimal) se rechaza.
 */
export function parseMoney(raw: string): number | null {
  const m = raw.replace(/[\s$]/g, "").match(/^(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/);
  const whole = m?.[1]?.replaceAll(",", "") ?? "";
  if (!m || whole.length > 8) return null;
  const cents = Number(whole) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return cents <= MAX_CENTS ? cents : null;
}

/** "-2.5 %" → −250 bp; null si no es un porcentaje con hasta 3 enteros y 2 decimales. */
export function parsePercent(raw: string): number | null {
  const m = raw.replace(/[\s%]/g, "").match(/^([+-]?)(\d{1,3})(?:\.(\d{1,2}))?$/);
  if (!m) return null;
  const bp = Number(m[2]) * 100 + Number((m[3] ?? "").padEnd(2, "0"));
  return m[1] === "-" ? -bp : bp;
}

export function formatCents(cents: number): string {
  const whole = Math.floor(cents / 100).toLocaleString("en-US");
  return `$${whole}.${String(cents % 100).padStart(2, "0")}`;
}

/** 1650 → "16.5"; con sign, "+16.5". */
export function formatPercent(bp: number, sign = false): string {
  const abs = Math.abs(bp);
  const frac = String(abs % 100)
    .padStart(2, "0")
    .replace(/0+$/, "");
  const text = `${Math.floor(abs / 100)}${frac ? `.${frac}` : ""}`;
  return bp < 0 ? `−${text}` : sign ? `+${text}` : text;
}

const moneyError = "Escribe el monto en dólares con punto decimal, por ejemplo 45.50";

const moneyInput = (cents: number | null | undefined) =>
  cents == null ? "" : formatCents(cents).slice(1).replaceAll(",", "");

const fieldValue = (body: Record<string, unknown>, key: string) =>
  typeof body[key] === "string" ? body[key] : "";

// Vistas

const Alert = ({ children }: { children: Child }) => (
  <p class="alert" role="alert">
    {children}
  </p>
);
const Done = ({ children }: { children: Child }) => (
  <p class="notice" role="status">
    {children}
  </p>
);

const page = (title: string, children: Child) =>
  html`<!DOCTYPE html>${(
    <Layout title={title} current="catalog">
      {children}
    </Layout>
  )}`;

const modelLabel = { grid: "Tabla por medida", per_m2: "Precio por m²", fixed: "Precio fijo" };

type GroupFormProps = {
  group: GroupRow;
  alert?: string;
  done?: string;
  /** Lo que escribió la usuaria, para no perderlo si la validación falla. */
  values?: { standard: string; max: string };
};

/** Un grupo cerrado muestra sus valores; abierto, el formulario (auditoría UX P2-8). */
const GroupForm = ({ group, alert, done, values }: GroupFormProps) => (
  <details class="group" open={!!(alert || done)}>
    {/* Tras guardar, htmx enfoca el autofocus del swap: el foco no cae al <body>. */}
    <summary autofocus={!!(alert || done)}>
      <span class="group-name">{group.name}</span>
      <span class="group-values">
        estándar {formatPercent(group.standardBp)} % · máximo {formatPercent(group.maxBp)} %
      </span>
    </summary>
    <form
      class="group-form"
      hx-post={`/catalog/groups/${group.id}`}
      hx-target="closest details"
      hx-swap="outerHTML"
    >
      {alert ? <Alert>{alert}</Alert> : null}
      {done ? <Done>{done}</Done> : null}
      <div class="pair">
        <div class="field">
          <label for={`std-${group.id}`}>Estándar (%)</label>
          <input
            id={`std-${group.id}`}
            name="standard"
            value={values?.standard ?? formatPercent(group.standardBp)}
            inputmode="decimal"
            required
          />
        </div>
        <div class="field">
          <label for={`max-${group.id}`}>Máximo (%)</label>
          <input
            id={`max-${group.id}`}
            name="max"
            value={values?.max ?? formatPercent(group.maxBp)}
            inputmode="decimal"
            required
          />
        </div>
      </div>
      <button class="button button-secondary" type="submit">
        Guardar descuentos
      </button>
    </form>
  </details>
);

const DISCOUNTS = "descuentos";

/** Una sola sección a la vez (`?ver=`): una categoría o los descuentos por grupo. */
const CatalogList = ({
  list,
  groups,
  view,
}: {
  list: ProductRow[];
  groups: GroupRow[];
  view: string | undefined;
}) => {
  const sections = Object.entries(categoryLabels)
    .map(([category, label]) => ({
      category,
      label,
      // Los inactivos (p. ej. los DEMO tras importar el catálogo real) no se listan.
      items: list.filter((p) => p.active && p.category === category),
    }))
    .filter((s) => s.items.length);
  const current =
    view === DISCOUNTS || sections.some((s) => s.category === view)
      ? view
      : (sections[0]?.category ?? DISCOUNTS);
  const chip = (key: string, label: string, count?: number) => (
    <a
      class="chip"
      href={`/catalog?ver=${key}`}
      aria-current={key === current ? "true" : undefined}
    >
      {label}
      {count === undefined ? null : <small>{count}</small>}
    </a>
  );
  return (
    <>
      <PageHeader
        title="Catálogo"
        lead="Elige una categoría y toca una línea para cambiar sus precios."
      />
      <nav class="chips" aria-label="Secciones del catálogo">
        {sections.map((s) => chip(s.category, s.label, s.items.length))}
        {chip(DISCOUNTS, "Descuentos")}
      </nav>
      {sections.map(({ category, label, items }) =>
        category === current ? (
          <section class="catalog-section">
            <h2>{label}</h2>
            <ul class="product-list">
              {items.map((p) => (
                <li>
                  <a href={`/catalog/${p.id}`}>
                    <span>{p.name}</span>
                    <small>{modelLabel[p.pricingModel]}</small>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null,
      )}
      {current === DISCOUNTS ? (
        <section class="catalog-section">
          <h2>Descuentos por grupo</h2>
          <p class="page-lead">
            «Estándar» es el descuento con que se cotiza; «máximo», el tope del descuento total.
          </p>
          <div class="group-list">
            {groups.map((g) => (
              <GroupForm group={g} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
};

const gridUnit = (grid: GridRow) => (grid.unit === "inch" ? '"' : " cm");

/** Tabla de precios; con `before` muestra la vista previa (no editable). */
const GridTable = ({
  productId,
  grid,
  cells,
  before,
}: {
  productId: string;
  grid: GridRow;
  cells: Cells;
  before?: Cells;
}) => {
  const u = gridUnit(grid);
  return (
    <div class="grid-scroll">
      <table class="price-grid">
        <caption class="visually-hidden">
          Precio de lista por alto (filas) y ancho (columnas)
        </caption>
        <thead>
          <tr>
            <th scope="col">Alto \ Ancho</th>
            {grid.widths.map((w) => (
              <th scope="col">{`${w}${u}`}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grid.heights.map((h, r) => (
            <tr>
              <th scope="row">{`${h}${u}`}</th>
              {grid.widths.map((w, col) => {
                const cell = cells[r]?.[col] ?? null;
                const text = cell === null ? "—" : formatCents(cell);
                if (before) {
                  const old = before[r]?.[col] ?? null;
                  return (
                    <td>
                      {text}
                      {old === null ? null : <small>antes {formatCents(old)}</small>}
                    </td>
                  );
                }
                return (
                  <td>
                    <button
                      type="button"
                      class="cell"
                      hx-get={`/catalog/${productId}/cell?row=${r}&col=${col}`}
                      hx-target="#cell-editor"
                      hx-swap="innerHTML show:top"
                      aria-label={`Alto ${h}${u}, ancho ${w}${u}: ${cell === null ? "no fabricable" : text}`}
                    >
                      {text}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

type Change = {
  action: (typeof catalogChanges.$inferSelect)["action"];
  detail: unknown;
  createdAt: Date;
  userName: string;
};

const describeChange = (c: Change): string => {
  const d = (c.detail ?? {}) as Record<string, number | null>;
  const money = (v: number | null | undefined) => (v == null ? "no fabricable" : formatCents(v));
  if (c.action === "adjust") return `Ajuste masivo ${formatPercent(d.bp ?? 0, true)} %`;
  if (c.action === "markup")
    return `Recargo ${formatPercent(d.from ?? 0)} % → ${formatPercent(d.to ?? 0)} %`;
  if (c.action === "cell")
    return `Celda (fila ${(d.row ?? 0) + 1}, columna ${(d.col ?? 0) + 1}): ${money(d.from)} → ${money(d.to)}`;
  return `Precio ${money(d.from)} → ${money(d.to)}`;
};

const when = (date: Date) =>
  date.toLocaleString("es-PA", {
    timeZone: "America/Panama",
    dateStyle: "short",
    timeStyle: "short",
  });

type PanelProps = {
  product: ProductRow;
  grid?: GridRow;
  base?: ProductRow;
  changes: Change[];
  alert?: string;
  done?: string;
  percent?: string;
  preview?: Child;
};

/** Todo lo editable de un producto: cada POST de esta página devuelve el panel completo. */
const ProductPanel = (p: PanelProps) => {
  const { product, grid } = p;
  const derived = !!grid?.derivedFrom;
  const target = { "hx-target": "#product", "hx-swap": "outerHTML" };
  return (
    <div id="product" class="product-panel">
      {p.alert ? <Alert>{p.alert}</Alert> : null}
      {p.done ? <Done>{p.done}</Done> : null}
      <section class="catalog-section">
        <h2>Precio de lista</h2>
        {grid && !derived ? (
          <>
            <p class="page-lead">Toca una celda para cambiar su precio.</p>
            <div id="cell-editor" />
            <GridTable productId={product.id} grid={grid} cells={grid.cells} />
          </>
        ) : (
          <form class="price-form" hx-post={`/catalog/${product.id}/price`} {...target}>
            {derived ? (
              <div class="field">
                <label for="markup">
                  Recargo sobre la tabla de {p.base?.name ?? "su base"} (%)
                </label>
                <input
                  id="markup"
                  name="markup"
                  value={formatPercent(grid?.derivedMarkupBp ?? 0)}
                  inputmode="decimal"
                  required
                />
              </div>
            ) : (
              <div class="field">
                <label for="price">
                  {product.pricingModel === "per_m2"
                    ? "Precio por m² (USD)"
                    : "Precio de lista (USD)"}
                </label>
                <input
                  id="price"
                  name="price"
                  value={moneyInput(
                    product.pricingModel === "per_m2"
                      ? product.pricePerM2Cents
                      : product.listPriceCents,
                  )}
                  inputmode="decimal"
                  required
                />
              </div>
            )}
            <button class="button button-primary" type="submit">
              Guardar
            </button>
          </form>
        )}
      </section>
      <section class="catalog-section">
        <h2>Ajuste masivo</h2>
        {derived ? (
          <p class="page-lead">
            Esta tabla sale de la de {p.base?.name ?? "su base"} más el recargo: ajusta la base y
            esta cambia con ella.
          </p>
        ) : (
          <>
            <form class="adjust-form" hx-post={`/catalog/${product.id}/adjust/preview`} {...target}>
              <div class="field">
                <label for="percent">Subir o bajar todos los precios (%)</label>
                <input
                  id="percent"
                  name="percent"
                  value={p.percent ?? ""}
                  placeholder="5 o -3.5"
                  aria-describedby="percent-help"
                  required
                />
                <p id="percent-help" class="help">
                  Usa el signo menos para bajar. Se redondea al centavo. Antes de aplicar verás cómo
                  queda.
                </p>
              </div>
              <button class="button button-secondary" type="submit">
                Ver cómo queda
              </button>
            </form>
            {p.preview}
          </>
        )}
      </section>
      <section class="catalog-section">
        <h2>Últimos cambios</h2>
        {p.changes.length ? (
          <ul class="change-list">
            {p.changes.map((c) => (
              <li>
                <span>{describeChange(c)}</span>
                <small>
                  {c.userName} · {when(c.createdAt)}
                </small>
              </li>
            ))}
          </ul>
        ) : (
          <p class="page-lead">Sin cambios desde la interfaz.</p>
        )}
      </section>
    </div>
  );
};

// Datos

/**
 * Huella de lo que se vio en la vista previa: producto, porcentaje, precios y nº de cambios
 * registrados. Aplicar la exige igual; cualquier cambio (incluido un ajuste que no movió
 * ningún precio) suma un registro y la invalida, así un mismo token nunca aplica dos veces.
 */
async function fingerprint(
  database: Db | Tx,
  product: ProductRow,
  grid: GridRow | undefined,
  bp: number,
) {
  const [row] = await database
    .select({ n: count() })
    .from(catalogChanges)
    .where(eq(catalogChanges.productId, product.id));
  const prices = [product.pricePerM2Cents, product.listPriceCents, grid?.cells ?? null];
  return Bun.hash(JSON.stringify([product.id, bp, prices, row?.n ?? 0])).toString(36);
}

const adjustable = (product: ProductRow, grid: GridRow | undefined, bp: number) => {
  const cells = grid?.cells.map((row) => row.map((c) => (c === null ? null : adjustCents(c, bp))));
  const price = (v: number | null) => (v === null ? null : adjustCents(v, bp));
  return {
    cells,
    pricePerM2Cents: price(product.pricePerM2Cents),
    listPriceCents: price(product.listPriceCents),
  };
};

export function createCatalogAdmin(db: Db) {
  const route = new Hono<AuthEnv>();
  const productId = z.uuid();

  async function load(database: Db | Tx, id: string, lock = false) {
    if (!productId.safeParse(id).success) return undefined;
    const pq = database.select().from(products).where(eq(products.id, id));
    const [product] = await (lock ? pq.for("update") : pq);
    if (!product) return undefined;
    const gq = database.select().from(priceGrids).where(eq(priceGrids.productId, id));
    const [grid] = await (lock ? gq.for("update") : gq);
    return { product, grid };
  }

  async function panel(
    id: string,
    extra: Omit<PanelProps, "product" | "grid" | "changes" | "base">,
  ) {
    const loaded = await load(db, id);
    if (!loaded) return undefined;
    const { product, grid } = loaded;
    const [base] = grid?.derivedFrom
      ? await db.select().from(products).where(eq(products.id, grid.derivedFrom))
      : [];
    const changes = await db
      .select({
        action: catalogChanges.action,
        detail: catalogChanges.detail,
        createdAt: catalogChanges.createdAt,
        userName: users.name,
      })
      .from(catalogChanges)
      .innerJoin(users, eq(users.id, catalogChanges.userId))
      .where(eq(catalogChanges.productId, id))
      .orderBy(desc(catalogChanges.createdAt))
      .limit(10);
    return <ProductPanel product={product} grid={grid} base={base} changes={changes} {...extra} />;
  }

  /** Responde el panel con un aviso; si el producto no existe, 404. */
  const reply = async (c: Context, id: string, extra: Parameters<typeof panel>[1]) => {
    const body = await panel(id, extra);
    return body ? c.html(body) : c.notFound();
  };

  route.get("/catalog", async (c) => {
    const [list, groups] = await Promise.all([
      db.select().from(products).orderBy(asc(products.name)),
      db.select().from(discountGroups).orderBy(asc(discountGroups.name)),
    ]);
    return c.html(
      page("Catálogo", <CatalogList list={list} groups={groups} view={c.req.query("ver")} />),
    );
  });

  route.post("/catalog/groups/:id", async (c) => {
    const id = c.req.param("id");
    if (!productId.safeParse(id).success) return c.notFound();
    const body = await c.req.parseBody();
    const values = { standard: fieldValue(body, "standard"), max: fieldValue(body, "max") };
    const standardBp = parsePercent(values.standard);
    const maxBp = parsePercent(values.max);
    const result = await db.transaction(async (tx) => {
      const [group] = await tx
        .select()
        .from(discountGroups)
        .where(eq(discountGroups.id, id))
        .for("update");
      if (!group) return undefined;
      const invalid = (alert: string) => ({ group, alert });
      if (standardBp === null || maxBp === null || standardBp < 0 || maxBp > 10_000)
        return invalid("Usa porcentajes entre 0 y 100, con hasta 2 decimales.");
      if (standardBp > maxBp) return invalid("El estándar no puede ser mayor que el máximo.");
      await tx.insert(catalogChanges).values({
        userId: c.get("user").id,
        discountGroupId: id,
        action: "discount",
        detail: {
          from: { standardBp: group.standardBp, maxBp: group.maxBp },
          to: { standardBp, maxBp },
        },
      });
      const [saved] = await tx
        .update(discountGroups)
        .set({ standardBp, maxBp })
        .where(eq(discountGroups.id, id))
        .returning();
      return { group: saved ?? group, alert: undefined };
    });
    if (!result) return c.notFound();
    return c.html(
      result.alert ? (
        <GroupForm group={result.group} alert={result.alert} values={values} />
      ) : (
        <GroupForm group={result.group} done="Descuentos guardados." />
      ),
    );
  });

  route.get("/catalog/:id", async (c) => {
    const id = c.req.param("id");
    const loaded = await load(db, id);
    const body = loaded && (await panel(id, {}));
    if (!loaded || !body) return c.notFound();
    const { product } = loaded;
    return c.html(
      page(
        product.name,
        <>
          <a class="back-link" href={`/catalog?ver=${product.category}`}>
            ← Catálogo
          </a>
          <PageHeader
            title={product.name}
            lead={`${categoryLabels[product.category]} · ${modelLabel[product.pricingModel]}${product.active ? "" : " · Inactivo"}`}
          />
          {body}
        </>,
      ),
    );
  });

  const cellSchema = z.object({
    row: z.coerce.number().int().min(0),
    col: z.coerce.number().int().min(0),
  });
  const cellOf = (grid: GridRow | undefined, raw: unknown) => {
    const pos = cellSchema.safeParse(raw);
    if (!grid || grid.derivedFrom || !pos.success) return undefined;
    const { row, col } = pos.data;
    if (row >= grid.heights.length || col >= grid.widths.length) return undefined;
    return { row, col };
  };

  route.get("/catalog/:id/cell", async (c) => {
    const loaded = await load(db, c.req.param("id"));
    if (!loaded) return c.notFound();
    const { product, grid } = loaded;
    const pos = cellOf(grid, c.req.query());
    if (!grid || !pos) return c.html(<Alert>Esa celda no existe.</Alert>);
    const u = gridUnit(grid);
    return c.html(
      <form
        class="cell-form"
        hx-post={`/catalog/${product.id}/cell`}
        hx-target="#product"
        hx-swap="outerHTML"
      >
        <input type="hidden" name="row" value={String(pos.row)} />
        <input type="hidden" name="col" value={String(pos.col)} />
        <div class="field">
          <label for="cell-price">
            Alto {grid.heights[pos.row]}
            {u} × ancho {grid.widths[pos.col]}
            {u} (USD)
          </label>
          <input
            id="cell-price"
            name="price"
            value={moneyInput(grid.cells[pos.row]?.[pos.col])}
            inputmode="decimal"
            aria-describedby="cell-help"
            autofocus
          />
          <p id="cell-help" class="help">
            Déjalo vacío si esa medida no se fabrica.
          </p>
        </div>
        <button class="button button-primary" type="submit">
          Guardar celda
        </button>
      </form>,
    );
  });

  route.post("/catalog/:id/cell", async (c) => {
    const id = c.req.param("id");
    const body = await c.req.parseBody();
    const raw = fieldValue(body, "price").trim();
    const price = raw === "" ? null : parseMoney(raw);
    const error = await db.transaction(async (tx) => {
      const loaded = await load(tx, id, true);
      if (!loaded) return "missing";
      const { grid } = loaded;
      const pos = cellOf(grid, body);
      if (!grid || !pos) return "Esa celda no existe.";
      if (raw !== "" && price === null) return `${moneyError}, o déjalo vacío.`;
      const from = grid.cells[pos.row]?.[pos.col] ?? null;
      const cells = grid.cells.map((r, i) =>
        i === pos.row ? r.map((v, j) => (j === pos.col ? price : v)) : r,
      );
      await tx
        .update(priceGrids)
        .set({ cells, updatedAt: new Date() })
        .where(eq(priceGrids.productId, id));
      await tx.insert(catalogChanges).values({
        userId: c.get("user").id,
        productId: id,
        action: "cell",
        detail: { row: pos.row, col: pos.col, from, to: price },
      });
      return undefined;
    });
    if (error === "missing") return c.notFound();
    return reply(c, id, error ? { alert: error } : { done: "Celda guardada." });
  });

  route.post("/catalog/:id/price", async (c) => {
    const id = c.req.param("id");
    const body = await c.req.parseBody();
    const error = await db.transaction(async (tx) => {
      const loaded = await load(tx, id, true);
      if (!loaded) return "missing";
      const { product, grid } = loaded;
      const userId = c.get("user").id;
      if (grid?.derivedFrom) {
        const bp = parsePercent(fieldValue(body, "markup"));
        if (bp === null || bp < 0 || bp > 10_000)
          return "El recargo va de 0 % a 100 %, con hasta 2 decimales.";
        await tx
          .update(priceGrids)
          .set({ derivedMarkupBp: bp, updatedAt: new Date() })
          .where(eq(priceGrids.productId, id));
        await tx.insert(catalogChanges).values({
          userId,
          productId: id,
          action: "markup",
          detail: { from: grid.derivedMarkupBp, to: bp },
        });
        return undefined;
      }
      if (product.pricingModel === "grid") return "Esta línea tiene tabla: cambia sus celdas.";
      const cents = parseMoney(fieldValue(body, "price"));
      if (cents === null) return `${moneyError}.`;
      const column = product.pricingModel === "per_m2" ? "pricePerM2Cents" : "listPriceCents";
      await tx
        .update(products)
        .set({ [column]: cents })
        .where(eq(products.id, id));
      await tx.insert(catalogChanges).values({
        userId,
        productId: id,
        action: "price",
        detail: { from: product[column], to: cents },
      });
      return undefined;
    });
    if (error === "missing") return c.notFound();
    return reply(c, id, error ? { alert: error } : { done: "Precio guardado." });
  });

  const parseAdjust = (raw: string) => {
    const bp = parsePercent(raw);
    return bp === null || bp === 0 || bp < ADJUST_MIN_BP || bp > ADJUST_MAX_BP ? null : bp;
  };
  const adjustRangeError =
    "Escribe un porcentaje distinto de 0, entre −90 y +100, con hasta 2 decimales.";
  const tooBig = (a: ReturnType<typeof adjustable>) =>
    [a.pricePerM2Cents, a.listPriceCents, ...(a.cells?.flat() ?? [])].some(
      (v) => v !== null && v > MAX_CENTS,
    );

  route.post("/catalog/:id/adjust/preview", async (c) => {
    const id = c.req.param("id");
    const percent = fieldValue(await c.req.parseBody(), "percent");
    const loaded = await load(db, id);
    if (!loaded) return c.notFound();
    const { product, grid } = loaded;
    if (grid?.derivedFrom)
      return reply(c, id, { alert: "Ajusta la tabla base: esta cambia con ella." });
    const bp = parseAdjust(percent);
    if (bp === null) return reply(c, id, { alert: adjustRangeError, percent });
    const after = adjustable(product, grid, bp);
    if (tooBig(after))
      return reply(c, id, { alert: "El ajuste deja precios fuera de rango.", percent });
    const sign = formatPercent(bp, true);
    const derived = await db
      .select({ name: products.name, markupBp: priceGrids.derivedMarkupBp })
      .from(priceGrids)
      .innerJoin(products, eq(products.id, priceGrids.productId))
      .where(eq(priceGrids.derivedFrom, id))
      .orderBy(asc(products.name));
    const token = await fingerprint(db, product, grid, bp);
    const preview = (
      <div class="adjust-preview">
        <h3>Vista previa: {sign} %</h3>
        {grid && after.cells ? (
          <GridTable productId={id} grid={grid} cells={after.cells} before={grid.cells} />
        ) : (
          <p>
            {formatCents(product.pricePerM2Cents ?? product.listPriceCents ?? 0)} →{" "}
            {formatCents(after.pricePerM2Cents ?? after.listPriceCents ?? 0)}
          </p>
        )}
        {derived.length ? (
          <p class="notice">
            También cambian las tablas que salen de esta:{" "}
            {derived
              .map((d) => `${d.name} (recargo ${formatPercent(d.markupBp ?? 0)} %)`)
              .join(", ")}
            .
          </p>
        ) : null}
        <form hx-post={`/catalog/${id}/adjust`} hx-target="#product" hx-swap="outerHTML">
          <input type="hidden" name="percent" value={percent} />
          <input type="hidden" name="token" value={token} />
          <div class="actions">
            <button class="button button-primary" type="submit">
              Aplicar {sign} %
            </button>
            <a class="button button-secondary" href={`/catalog/${id}`}>
              Cancelar
            </a>
          </div>
        </form>
      </div>
    );
    return reply(c, id, { percent, preview });
  });

  route.post("/catalog/:id/adjust", async (c) => {
    const id = c.req.param("id");
    const body = await c.req.parseBody();
    const bp = parseAdjust(fieldValue(body, "percent"));
    const result = await db.transaction(async (tx) => {
      const loaded = await load(tx, id, true);
      if (!loaded) return "missing";
      const { product, grid } = loaded;
      if (grid?.derivedFrom) return "Ajusta la tabla base: esta cambia con ella.";
      if (bp === null) return adjustRangeError;
      // Otro cambio o un segundo toque desde la misma vista previa: no se aplica dos veces.
      if (fieldValue(body, "token") !== (await fingerprint(tx, product, grid, bp)))
        return "Los precios cambiaron desde la vista previa. Revisa de nuevo antes de aplicar.";
      const after = adjustable(product, grid, bp);
      if (tooBig(after)) return "El ajuste deja precios fuera de rango.";
      if (grid && after.cells)
        await tx
          .update(priceGrids)
          .set({ cells: after.cells, updatedAt: new Date() })
          .where(eq(priceGrids.productId, id));
      else
        await tx
          .update(products)
          .set({ pricePerM2Cents: after.pricePerM2Cents, listPriceCents: after.listPriceCents })
          .where(eq(products.id, id));
      await tx.insert(catalogChanges).values({
        userId: c.get("user").id,
        productId: id,
        action: "adjust",
        detail: {
          bp,
          before:
            grid && after.cells
              ? { cells: grid.cells }
              : {
                  pricePerM2Cents: product.pricePerM2Cents,
                  listPriceCents: product.listPriceCents,
                },
        },
      });
      return { bp };
    });
    if (result === "missing") return c.notFound();
    return typeof result === "string"
      ? reply(c, id, { alert: result })
      : reply(c, id, {
          done: `Ajuste aplicado: ${formatPercent(result.bp, true)} % a toda la línea.`,
        });
  });

  return route;
}
