import { Hono } from "hono";
import { z } from "zod";
import { type ExtractDeps, extractLines } from "../ai/extract";
import { AiUnavailableError } from "../ai/llm";
import { type Category, categories, type ExtractedLine, extractedLineSchema } from "../ai/schema";

type Flag = ExtractedLine["flags"][number];

/** Lo que viaja en el formulario: todo texto, tal como lo dejó la dueña. */
const draftFields = [
  "room",
  "productQuery",
  "category",
  "productId",
  "fabric",
  "quantity",
  "widthCm",
  "heightCm",
  "notes",
  "extra",
] as const;
type Draft = Record<(typeof draftFields)[number], string> & { flags: Flag[] };

// Campos sin input propio: viajan juntos en `extra` y se validan al volver (frontera de confianza).
const extraSchema = extractedLineSchema.pick({
  rail: true,
  motorized: true,
  motorHint: true,
  valance: true,
  twoWay: true,
});
type Extra = z.infer<typeof extraSchema>;
const parseExtra = (raw: string): Extra => {
  try {
    return extraSchema.parse(JSON.parse(raw));
  } catch {
    return extraSchema.parse({});
  }
};

const categoryLabels: Record<Category, string> = {
  roller: "Roller",
  roller_volume: "Roller (volumen)",
  curtain: "Cortina",
  awning: "Toldo",
  film: "Papel solar",
  mesh: "Malla",
};

const emptyDraft = (): Draft => ({
  ...(Object.fromEntries(draftFields.map((f) => [f, ""])) as Record<
    (typeof draftFields)[number],
    string
  >),
  extra: "{}",
  flags: [],
});

const toDraft = (line: ExtractedLine): Draft => {
  const text = (v: string | number | null) => (v === null ? "" : String(v));
  const { rail, motorized, motorHint, valance, twoWay } = line;
  return {
    room: text(line.room),
    productQuery: line.productQuery,
    category: text(line.category),
    productId: text(line.productId),
    fabric: text(line.fabric),
    quantity: text(line.quantity),
    widthCm: text(line.widthCm),
    heightCm: text(line.heightCm),
    notes: text(line.notes),
    extra: JSON.stringify({ rail, motorized, motorHint, valance, twoWay }),
    flags: line.flags,
  };
};

const extraSummary = (e: Extra) =>
  [
    e.rail && `Riel ${e.rail.replace("_", " ")}`,
    e.motorized === true && `Motorizada${e.motorHint ? ` (${e.motorHint})` : ""}`,
    e.motorized === false && "Manual",
    e.valance && "Con cenefa",
    e.twoWay && "Dos vías",
  ]
    .filter(Boolean)
    .join(" · ");

const flagText = { missing: "Falta", uncertain: "Revisar" } as const;

type FieldProps = {
  id: string;
  name: (typeof draftFields)[number];
  label: string;
  draft: Draft;
  unit?: string;
  /** Flags que se muestran en este campo (el de producto también recibe los de `productId`). */
  flagFields?: string[];
};

const Field = ({ id, name, label, draft, unit, flagFields = [name] }: FieldProps) => {
  const flags = draft.flags.filter((f) => flagFields.includes(f.field));
  const kind = flags.some((f) => f.kind === "missing") ? "missing" : flags[0]?.kind;
  const inputId = `${id}-${name}`;
  const numeric = unit !== undefined;
  return (
    <div class={kind ? `field flag-${kind}` : "field"}>
      <label for={inputId}>
        {label}
        {unit ? ` (${unit})` : ""}
      </label>
      {name === "category" ? (
        <select id={inputId} name={name}>
          <option value="">Sin definir</option>
          {categories.map((c) => (
            <option value={c} selected={draft.category === c}>
              {categoryLabels[c]}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={inputId}
          name={name}
          value={draft[name]}
          type={numeric ? "number" : "text"}
          inputmode={numeric ? "numeric" : undefined}
          min={numeric ? "1" : undefined}
          step={numeric ? "1" : undefined}
          aria-invalid={kind === "missing" ? "true" : undefined}
          aria-describedby={kind ? `${inputId}-flag` : undefined}
        />
      )}
      {kind ? (
        <p class="flag" id={`${inputId}-flag`}>
          <strong>{flagText[kind]}:</strong> {flags.map((f) => f.reason).join(" ")}
        </p>
      ) : null}
    </div>
  );
};

const shownFlagFields = new Set<string>([...draftFields, "productId"]);

export const LineCard = ({ draft }: { draft: Draft }) => {
  const id = `l${crypto.randomUUID().slice(0, 8)}`;
  const other = draft.flags.filter((f) => !shownFlagFields.has(f.field));
  const extra = extraSummary(parseExtra(draft.extra));
  return (
    <fieldset class="line-card">
      <legend>Línea</legend>
      <input type="hidden" name="productId" value={draft.productId} />
      <input type="hidden" name="extra" value={draft.extra} />
      <Field
        id={id}
        name="productQuery"
        label="Producto"
        draft={draft}
        flagFields={["productQuery", "productId"]}
      />
      <Field id={id} name="category" label="Categoría" draft={draft} />
      <Field id={id} name="room" label="Ambiente" draft={draft} />
      <Field id={id} name="fabric" label="Tela o color" draft={draft} />
      <div class="line-measures">
        <Field id={id} name="quantity" label="Cantidad" draft={draft} unit="u" />
        <Field id={id} name="widthCm" label="Ancho" draft={draft} unit="cm" />
        <Field id={id} name="heightCm" label="Alto" draft={draft} unit="cm" />
      </div>
      <Field id={id} name="notes" label="Notas" draft={draft} />
      {extra ? <p class="line-extra">{extra}</p> : null}
      {other.length ? (
        <ul class="flag-list">
          {other.map((f) => (
            <li class={`flag flag-${f.kind}`}>
              <strong>{flagText[f.kind]}:</strong> {f.field}. {f.reason}
            </li>
          ))}
        </ul>
      ) : null}
      <button
        type="button"
        class="button button-secondary"
        onclick="this.closest('fieldset').remove()"
      >
        Quitar línea
      </button>
    </fieldset>
  );
};

const Alert = ({ children }: { children: string }) => (
  <p class="alert" role="alert">
    {children}
  </p>
);

const ReviewForm = ({ drafts, alert }: { drafts: Draft[]; alert?: string }) => (
  <form class="review-form" hx-post="/quotes/new/review" hx-target="#review">
    {alert ? <Alert>{alert}</Alert> : null}
    <h2>Líneas propuestas</h2>
    <p class="review-lead">
      Revisa lo marcado, corrige y aprueba. Los precios los calcula el sistema, no la IA.
    </p>
    <div id="lines">
      {drafts.map((d) => (
        <LineCard draft={d} />
      ))}
    </div>
    <div class="review-actions">
      <button
        type="button"
        class="button button-secondary"
        hx-get="/quotes/new/line"
        hx-target="#lines"
        hx-swap="beforeend"
      >
        Agregar línea
      </button>
      <button type="submit" class="button button-primary">
        Aprobar líneas
      </button>
    </div>
  </form>
);

const Approved = ({ lines }: { lines: ExtractedLine[] }) => (
  <section class="review-done" aria-live="polite">
    <h2>
      {lines.length} {lines.length === 1 ? "línea aprobada" : "líneas aprobadas"}
    </h2>
    <ul>
      {lines.map((l) => (
        <li>
          {l.quantity} × {l.productQuery}
          {l.room ? ` · ${l.room}` : ""} · {l.widthCm} × {l.heightCm} cm
        </li>
      ))}
    </ul>
    {/* [[PENDIENTE: guardar el borrador y calcular el total con el motor de precios (#19, #20)]] */}
    <p class="review-lead">Guardar la cotización con sus precios llega en la siguiente etapa.</p>
  </section>
);

const textSchema = z.string().trim().min(1).max(2000);
const countSchema = z.coerce.number().int().positive();
const countFields = ["quantity", "widthCm", "heightCm"] as const;

/** Flags de lo que falta para aprobar una línea; vacío = lista. */
const missingToApprove = (d: Draft): Flag[] => [
  ...(d.productQuery.trim()
    ? []
    : [{ field: "productQuery", kind: "missing" as const, reason: "Indica el producto." }]),
  ...countFields
    .filter((f) => !countSchema.safeParse(d[f]).success)
    .map((field) => ({
      field,
      kind: "missing" as const,
      reason: "Debe ser un número entero mayor que 0.",
    })),
];

/**
 * Vista de extracción (AC-34): texto → líneas editables con flags → aprobar.
 * Siempre responde 200: htmx no muestra respuestas 4xx/5xx por defecto.
 */
export function createExtractView(deps: ExtractDeps) {
  const route = new Hono();

  route.post("/quotes/new/extract", async (c) => {
    const text = textSchema.safeParse((await c.req.parseBody()).text);
    if (!text.success) return c.html(<Alert>Escribe el pedido (hasta 2000 caracteres).</Alert>);
    try {
      const lines = await extractLines(text.data, deps);
      return c.html(<ReviewForm drafts={lines.length ? lines.map(toDraft) : [emptyDraft()]} />);
    } catch (err) {
      if (!(err instanceof AiUnavailableError)) throw err;
      return c.html(
        <ReviewForm
          drafts={[emptyDraft()]}
          alert="La IA no está disponible en este momento. Carga las líneas a mano."
        />,
      );
    }
  });

  route.get("/quotes/new/line", (c) => c.html(<LineCard draft={emptyDraft()} />));

  route.post("/quotes/new/review", async (c) => {
    const body = await c.req.parseBody({ all: true });
    const values = (k: string) =>
      [body[k] ?? []].flat().map((v) => (typeof v === "string" ? v : ""));
    const drafts: Draft[] = values("productQuery").map((_, i) => ({
      ...(Object.fromEntries(draftFields.map((f) => [f, values(f)[i] ?? ""])) as Omit<
        Draft,
        "flags"
      >),
      flags: [],
    }));
    if (!drafts.length)
      return c.html(<ReviewForm drafts={[emptyDraft()]} alert="Agrega al menos una línea." />);

    const checked = drafts.map((d) => ({ ...d, flags: missingToApprove(d) }));
    if (checked.some((d) => d.flags.length))
      return c.html(<ReviewForm drafts={checked} alert="Completa los datos marcados." />);

    const lines = drafts.map((d) =>
      extractedLineSchema.parse({
        ...parseExtra(d.extra),
        room: d.room.trim() || null,
        productQuery: d.productQuery.trim(),
        category: categories.includes(d.category as Category) ? d.category : null,
        productId: d.productId || null,
        fabric: d.fabric.trim() || null,
        quantity: Number(d.quantity),
        widthCm: Number(d.widthCm),
        heightCm: Number(d.heightCm),
        notes: d.notes.trim() || null,
      }),
    );
    return c.html(<Approved lines={lines} />);
  });

  return route;
}
