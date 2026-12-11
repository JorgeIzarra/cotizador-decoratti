import { inArray } from "drizzle-orm";
import { type Context, Hono } from "hono";
import { html } from "hono/html";
import type { Child } from "hono/jsx";
import { z } from "zod";
import { categories } from "../ai/schema";
import type { AuthEnv } from "../api/auth";
import type { db as defaultDb } from "../db/client";
import {
  changeStatus,
  createQuote,
  getQuote,
  listQuotes,
  MAX_LIST,
  QuoteError,
  statusSchema,
  updateQuote,
} from "../db/quotes";
import { products } from "../db/schema";
import type { LineInput, PricedLine } from "../domain/pricing";
import { canTransition, todayInPanama } from "../domain/quotes";
import { formatCents, formatPercent, parsePercent } from "./catalog-admin";
import { PageHeader } from "./components";
import { Layout } from "./layout";
import { notFoundPage } from "./pages/not-found";
import { QuotesPage, statusLabels } from "./pages/quotes";

type Db = typeof defaultDb;
type Quote = Awaited<ReturnType<typeof getQuote>>;
type Snapshot = { input: LineInput & { room?: string; fabric?: string }; priced: PricedLine };

// `expired` no se elige: lo pone el sistema por fecha (BR-11).
const actions = [
  { to: "sent", label: "Marcar como enviada" },
  { to: "accepted", label: "Marcar como aceptada" },
  { to: "rejected", label: "Marcar como rechazada" },
] as const;
const actionSchema = z.enum(["sent", "accepted", "rejected"]);

const codeText: Record<string, string> = {
  MEASURE_OUT_OF_RANGE: "la medida está fuera de la tabla del producto",
  MEASURE_NOT_AVAILABLE: "esa medida no se fabrica",
  MOTOR_REQUIRED: "es motorizada y falta elegir el motor",
  ACCESSORY_NOT_APPLICABLE: "lleva un accesorio que no aplica a este producto",
  INVALID_STATE: "esta cotización ya no se puede cambiar",
};
/** Mensaje para la dueña; el número de línea sale de `details.line` (base 0). */
const errorText = (e: QuoteError) => {
  const line = typeof e.details?.line === "number" ? `Línea ${e.details.line + 1}: ` : "";
  const max = e.details?.maxAllowedBp;
  if (e.code === "DISCOUNT_ABOVE_MAX" && typeof max === "number")
    return `${line}el descuento supera el máximo permitido (${formatPercent(max)} %).`;
  if (e.code === "INVALID_STATE") return `${e.message}.`;
  return `${line}${codeText[e.code] ?? e.message}.`;
};

const Alert = ({ children }: { children: Child }) => (
  <p class="alert" role="alert">
    {children}
  </p>
);

const page = (title: string, children: Child) =>
  html`<!DOCTYPE html>${(
    <Layout title={title} current="quotes">
      <link rel="stylesheet" href="/assets/extract.css" />
      <link rel="stylesheet" href="/assets/quotes.css" />
      {children}
    </Layout>
  )}`;

const lineAmount = (l: Quote["lines"][number]) =>
  l.unit === "m2" ? `${formatPercent((l.areaCm2 ?? 0) / 100)} m²` : `${l.quantity} u`;

const LineHead = ({ line }: { line: Quote["lines"][number] }) => (
  <>
    <p class="quote-line-desc">{line.description}</p>
    <p class="quote-line-meta">
      {line.room ? `${line.room} · ` : ""}
      {line.fabric ? `Tela: ${line.fabric} · ` : ""}
      {lineAmount(line)} × {formatCents(line.unitPriceCents)}
    </p>
  </>
);

const Editor = ({ quote, today }: { quote: Quote; today: string }) => (
  <form
    class="quote-editor"
    hx-post={`/quotes/${quote.id}`}
    hx-target="#quote"
    hx-swap="outerHTML"
    hx-disabled-elt="find button[type=submit]"
  >
    <fieldset class="line-card">
      <legend>Cliente y vigencia</legend>
      <div class="field">
        <label for="customer-name">Nombre</label>
        <input
          id="customer-name"
          name="customerName"
          value={quote.customer.name}
          maxlength={200}
          required
        />
      </div>
      <div class="field">
        <label for="customer-phone">Teléfono</label>
        <input
          id="customer-phone"
          name="customerPhone"
          type="tel"
          value={quote.customer.phone ?? ""}
          maxlength={50}
        />
      </div>
      <div class="field">
        <label for="customer-address">Dirección</label>
        <input
          id="customer-address"
          name="customerAddress"
          value={quote.customer.address ?? ""}
          maxlength={300}
        />
      </div>
      <div class="line-measures">
        <div class="field">
          <label for="valid-until">Vigente hasta</label>
          <input
            id="valid-until"
            name="validUntil"
            type="date"
            value={quote.validUntil}
            min={today}
          />
        </div>
        <div class="field">
          <label for="extra-visits">Visitas extra</label>
          <input
            id="extra-visits"
            name="extraVisits"
            type="number"
            inputmode="numeric"
            min="0"
            max="100"
            step="1"
            value={String(quote.extraVisits)}
          />
        </div>
      </div>
    </fieldset>
    {quote.lines.map((line, i) => {
      const max = (line.priceSnapshot as Snapshot).priced.maxExtraDiscountBp;
      const id = `discount-${i}`;
      return (
        <fieldset class="line-card">
          <legend>Línea {i + 1}</legend>
          <LineHead line={line} />
          <div class="field">
            <label for={id}>Descuento adicional (%)</label>
            <input
              id={id}
              name="discount"
              value={formatPercent(line.extraDiscountBp)}
              inputmode="decimal"
              aria-describedby={`${id}-max`}
            />
            <p class="quote-hint" id={`${id}-max`}>
              Máximo {formatPercent(max)} %
            </p>
          </div>
          <p class="quote-line-total">{formatCents(line.lineTotalCents)}</p>
        </fieldset>
      );
    })}
    <button type="submit" class="button button-primary">
      Recalcular y guardar
    </button>
  </form>
);

const Lines = ({ quote }: { quote: Quote }) => (
  <ol class="quote-lines">
    {quote.lines.map((line) => (
      <li>
        <LineHead line={line} />
        {line.extraDiscountBp ? (
          <p class="quote-line-meta">
            Descuento {formatPercent(line.extraDiscountBp)} %: −
            {formatCents(line.extraDiscountCents)}
          </p>
        ) : null}
        <p class="quote-line-total">{formatCents(line.lineTotalCents)}</p>
      </li>
    ))}
  </ol>
);

const Totals = ({ quote }: { quote: Quote }) => (
  <dl class="quote-totals">
    <dt>Líneas</dt>
    <dd>{formatCents(quote.linesTotalCents)}</dd>
    {quote.zoneSurchargeCents ? (
      <>
        <dt>Recargo por zona</dt>
        <dd>{formatCents(quote.zoneSurchargeCents)}</dd>
      </>
    ) : null}
    {quote.visitsCents ? (
      <>
        <dt>Visitas extra</dt>
        <dd>{formatCents(quote.visitsCents)}</dd>
      </>
    ) : null}
    <dt>Subtotal</dt>
    <dd>{formatCents(quote.subtotalCents)}</dd>
    <dt>ITBMS</dt>
    <dd>{formatCents(quote.itbmsCents)}</dd>
    <dt class="quote-total">Total</dt>
    <dd class="quote-total">{formatCents(quote.totalCents)}</dd>
  </dl>
);

type DetailProps = { quote: Quote; today: string; alert?: string; notice?: string };

/** Fragmento que htmx reemplaza al recalcular o cambiar de estado. */
const QuoteDetail = ({ quote, today, alert, notice }: DetailProps) => {
  const next = actions.filter((a) => canTransition(quote.status, a.to));
  return (
    <section id="quote" class="quote" aria-live="polite">
      {alert ? <Alert>{alert}</Alert> : null}
      {notice ? (
        <p class="notice" role="status">
          {notice}
        </p>
      ) : null}
      <p class="quote-meta">
        <span class={`status status-${quote.status}`}>{statusLabels[quote.status]}</span>
        <span>
          {quote.customer.name} · emitida {quote.issuedAt} · vigente hasta {quote.validUntil}
        </span>
      </p>
      {quote.status === "draft" ? <Editor quote={quote} today={today} /> : <Lines quote={quote} />}
      <Totals quote={quote} />
      <div class="review-actions">
        {next.length ? (
          <form hx-post={`/quotes/${quote.id}/status`} hx-target="#quote" hx-swap="outerHTML">
            {next.map((a) => (
              <button type="submit" class="button button-secondary" name="status" value={a.to}>
                {a.label}
              </button>
            ))}
          </form>
        ) : null}
        {/* El PDF lo implementa #24; aquí solo el enlace. */}
        <a class="button button-secondary" href={`/quotes/${quote.id}/pdf`} hx-boost="false">
          Descargar PDF
        </a>
      </div>
    </section>
  );
};

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

// Lo que llega del formulario de aprobación (extract-view): se valida aquí y otra vez en createQuote.
const approvedLines = z
  .array(
    z.object({
      productId: z.string().nullable(),
      category: z.enum(categories).nullable().optional(),
      quantity: z.number(),
      widthCm: z.number(),
      heightCm: z.number(),
      room: z.string().nullable().optional(),
      fabric: z.string().nullable().optional(),
      motorized: z.boolean().nullable().optional(),
      valance: z.boolean().nullable().optional(),
      twoWay: z.boolean().nullable().optional(),
    }),
  )
  .min(1)
  .max(50);
const parseJson = (raw: string): unknown => {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

/**
 * Historial (AC-22), detalle, edición del borrador y cambio de estado. Las vistas van detrás
 * de `requireSession`; responden 200 con el aviso en el fragmento porque htmx no muestra 4xx/5xx.
 */
export function createQuoteViews(db: Db, today: () => string = () => todayInPanama()) {
  const route = new Hono<AuthEnv>();
  const uuid = "{[0-9a-fA-F-]{36}}"; // sin esto /quotes/:id taparía /quotes/new
  const load = (id: string) =>
    getQuote(db, id, today()).catch((e) => {
      if (e instanceof QuoteError && e.code === "NOT_FOUND") return null;
      throw e;
    });
  const detail = async (c: Context, id: string, run: () => Promise<string | undefined>) => {
    let alert: string | undefined;
    let notice: string | undefined;
    try {
      notice = await run();
    } catch (e) {
      if (!(e instanceof QuoteError)) throw e;
      alert = errorText(e);
    }
    const quote = await load(id);
    if (!quote) return c.html(notFoundPage(true), 404);
    return c.html(<QuoteDetail quote={quote} today={today()} alert={alert} notice={notice} />);
  };

  route.get("/", async (c) => {
    const status = statusSchema.safeParse(c.req.query("status")).data;
    // shortcut: tope de MAX_LIST filas con aviso, sin paginación; paginar si el historial crece.
    const quotes = await listQuotes(db, status, today(), MAX_LIST);
    return c.html(page("Cotizaciones", <QuotesPage quotes={quotes} status={status} />));
  });

  route.get(`/quotes/:id${uuid}`, async (c) => {
    const quote = await load(c.req.param("id"));
    if (!quote) return c.html(notFoundPage(true), 404);
    return c.html(
      page(
        `Cotización N.º ${quote.number}`,
        <>
          <PageHeader
            title={`Cotización N.º ${quote.number}`}
            lead="Revisa las líneas, ajusta el descuento y cambia el estado cuando avance."
          />
          <QuoteDetail quote={quote} today={today()} />
        </>,
      ),
    );
  });

  route.post(`/quotes/:id${uuid}`, async (c) => {
    const id = c.req.param("id");
    const body = await c.req.parseBody({ all: true });
    const discounts = [body.discount ?? []].flat().map(text);
    return detail(c, id, async () => {
      const current = await load(id);
      if (!current) return;
      if (current.status !== "draft")
        throw new QuoteError("INVALID_STATE", 409, "Ya no es un borrador");
      if (discounts.length !== current.lines.length)
        throw new QuoteError("VALIDATION_ERROR", 400, "Recarga la página: las líneas cambiaron");
      const bps = discounts.map((d) => (d === "" ? 0 : parsePercent(d)));
      const bad = bps.findIndex((bp) => bp === null || bp < 0 || bp > 10_000);
      if (bad >= 0)
        throw new QuoteError(
          "VALIDATION_ERROR",
          400,
          "el descuento va de 0 % a 100 %, con hasta 2 decimales",
          {
            line: bad,
          },
        );
      const name = text(body.customerName);
      if (!name) throw new QuoteError("VALIDATION_ERROR", 400, "Escribe el nombre del cliente");
      const visits = z.coerce
        .number()
        .int()
        .min(0)
        .max(100)
        .safeParse(text(body.extraVisits) || "0");
      if (!visits.success)
        throw new QuoteError("VALIDATION_ERROR", 400, "Las visitas extra van de 0 a 100");
      // Mismas entradas al motor que el borrador guardado; solo cambia el descuento adicional.
      const lines = current.lines.map((l, i) => ({
        ...(l.priceSnapshot as Snapshot).input,
        extraDiscountBp: bps[i] as number,
      }));
      await updateQuote(
        db,
        id,
        {
          customer: {
            name,
            phone: text(body.customerPhone) || null,
            address: text(body.customerAddress) || null,
          },
          lines,
          extraVisits: visits.data,
          validUntil: text(body.validUntil) || undefined,
        },
        today(),
      );
      return "Cotización recalculada y guardada.";
    });
  });

  route.post(`/quotes/:id${uuid}/status`, async (c) => {
    const id = c.req.param("id");
    const to = actionSchema.safeParse(text((await c.req.parseBody()).status));
    return detail(c, id, async () => {
      if (!to.success) throw new QuoteError("VALIDATION_ERROR", 400, "Estado inválido");
      await changeStatus(db, id, to.data, today());
      return `Cotización marcada como ${statusLabels[to.data].toLowerCase()}.`;
    });
  });

  route.post("/quotes/new/save", async (c) => {
    const body = await c.req.parseBody();
    const name = text(body.customerName);
    const parsed = approvedLines.safeParse(parseJson(text(body.lines)));
    if (!name) return c.html(<Alert>Escribe el nombre del cliente.</Alert>);
    if (!parsed.success) return c.html(<Alert>Vuelve a aprobar las líneas.</Alert>);
    const missing = parsed.data.findIndex((l) => !l.productId);
    if (missing >= 0)
      return c.html(
        <Alert>
          La línea {missing + 1} no tiene un producto del catálogo; corrígela antes de guardar.
        </Alert>,
      );
    // #53: producto y categoría vienen del cliente; la categoría debe ser la del producto.
    // Existencia y activo los vuelve a comprobar createQuote (priceLines).
    const ids = parsed.data.flatMap((l) =>
      z.uuid().safeParse(l.productId).success ? [l.productId as string] : [],
    );
    const found = ids.length
      ? await db
          .select({ id: products.id, category: products.category })
          .from(products)
          .where(inArray(products.id, ids))
      : [];
    const bad = parsed.data.findIndex((l) => {
      const product = found.find((p) => p.id === l.productId);
      return !product || product.category !== l.category;
    });
    if (bad >= 0)
      return c.html(
        <Alert>
          Línea {bad + 1}: el producto no está en el catálogo o no es de su categoría; corrígela.
        </Alert>,
      );
    const lines = parsed.data.map((l) => ({
      productId: l.productId,
      quantity: l.quantity,
      widthCm: l.widthCm,
      heightCm: l.heightCm,
      ...(l.room ? { room: l.room } : {}),
      ...(l.fabric ? { fabric: l.fabric } : {}),
      ...(l.motorized ? { motorized: true } : {}),
      ...(l.valance ? { valance: true } : {}),
      ...(l.twoWay ? { twoWay: true } : {}),
    }));
    try {
      const quote = await createQuote(db, c.get("user").id, { customer: { name }, lines }, today());
      c.header("HX-Redirect", `/quotes/${quote.id}`);
      return c.body(null, 204);
    } catch (e) {
      if (!(e instanceof QuoteError)) throw e;
      return c.html(<Alert>{errorText(e)}</Alert>);
    }
  });

  return route;
}
