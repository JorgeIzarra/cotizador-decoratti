import { Hono } from "hono";
import { z } from "zod";
import { type Candidate, type ExtractDeps, extractLines, type ResolvedLine } from "../ai/extract";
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
/** `flags`: lo que se muestra; `aiFlags`: los de la IA, que viajan en un hidden para no perderse. */
/** `candidates`: no viajan en el formulario; el servidor los vuelve a pedir al catálogo (#53). */
type Draft = Record<(typeof draftFields)[number], string> & {
  flags: Flag[];
  aiFlags: Flag[];
  candidates: Candidate[];
};

// Campos sin input propio: viajan juntos en `extra` y se validan al volver (frontera de confianza).
const extraSchema = extractedLineSchema
  .pick({ rail: true, motorized: true, valance: true, twoWay: true })
  .extend({ motorHint: z.string().max(100).nullable().default(null) });
type Extra = z.infer<typeof extraSchema>;
const parseExtra = (raw: string): Extra => {
  try {
    return extraSchema.parse(JSON.parse(raw));
  } catch {
    return extraSchema.parse({});
  }
};

const flagsSchema = z
  .array(
    z.object({
      field: z.string().max(50),
      kind: z.enum(["missing", "uncertain"]),
      reason: z.string().max(300),
    }),
  )
  .max(30);
const parseFlags = (raw: string | undefined): Flag[] => {
  try {
    return flagsSchema.parse(JSON.parse(raw ?? ""));
  } catch {
    return [];
  }
};

export const categoryLabels: Record<Category, string> = {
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
  aiFlags: [],
  candidates: [],
});

const toDraft = (line: ResolvedLine): Draft => {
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
    aiFlags: line.flags,
    candidates: line.candidates,
  };
};

const extraSummary = (e: Extra) =>
  [
    e.rail && `Riel: ${e.rail.replaceAll("_", " ")}`,
    e.motorized === true && `Accionamiento: motorizado${e.motorHint ? ` (${e.motorHint})` : ""}`,
    e.motorized === false && "Accionamiento: manual",
    e.valance && "Cenefa: sí",
    e.twoWay && "Dos vías",
  ]
    .filter(Boolean)
    .join(" · ");

const flagText = { missing: "Falta", uncertain: "Revisar" } as const;

/** Flags de esos campos y el más grave: `missing` manda sobre `uncertain`. */
const flagsOf = (draft: Draft, fields: string[]) => {
  const flags = draft.flags.filter((f) => fields.includes(f.field));
  const kind = flags.some((f) => f.kind === "missing") ? "missing" : flags[0]?.kind;
  return { flags, kind };
};

type FieldProps = {
  id: string;
  name: (typeof draftFields)[number];
  label: string;
  draft: Draft;
  unit?: string;
  numeric?: boolean;
  /** Flags que se muestran en este campo (el de producto también recibe los de `productId`). */
  flagFields?: string[];
};

const Field = ({
  id,
  name,
  label,
  draft,
  unit,
  numeric = unit !== undefined,
  flagFields = [name],
}: FieldProps) => {
  const { flags, kind } = flagsOf(draft, flagFields);
  const inputId = `${id}-${name}`;
  return (
    <div class={kind ? `field flag-${kind}` : "field"}>
      <label for={inputId}>
        {label}
        {unit ? ` (${unit})` : ""}
      </label>
      {name === "category" ? (
        <select
          id={inputId}
          name={name}
          aria-invalid={kind === "missing" ? "true" : undefined}
          aria-describedby={kind ? `${inputId}-flag` : undefined}
        >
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
          // El productId resuelto deja de valer si la dueña cambia el producto.
          oninput={
            name === "productQuery"
              ? "this.closest('fieldset').querySelector('[name=productId]').value=''"
              : undefined
          }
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

/**
 * Varias coincidencias en el catálogo: la dueña elige una (#53). El flag de `productId` se marca
 * aquí y no en Producto, que ya está bien escrito (auditoría UX P1-2).
 */
const ProductChoice = ({ id, draft }: { id: string; draft: Draft }) => {
  const { flags, kind } = flagsOf(draft, ["productId"]);
  const selectId = `${id}-productId`;
  return (
    <div class={kind ? `field flag-${kind}` : "field"}>
      <label for={selectId}>Modelo del catálogo</label>
      <select
        id={selectId}
        name="productId"
        aria-invalid={kind === "missing" ? "true" : undefined}
        aria-describedby={kind ? `${selectId}-flag` : undefined}
      >
        <option value="">Elige uno</option>
        {draft.candidates.map((c) => (
          <option value={c.id} selected={draft.productId === c.id}>
            {c.name}
          </option>
        ))}
      </select>
      {kind ? (
        <p class="flag" id={`${selectId}-flag`}>
          <strong>{flagText[kind]}:</strong> {flags.map((f) => f.reason).join(" ")}
        </p>
      ) : null}
    </div>
  );
};

const shownFlagFields = new Set<string>([...draftFields, "productId"]);

export const LineCard = ({ draft, n }: { draft: Draft; n: number }) => {
  const id = `l${crypto.randomUUID().slice(0, 8)}`;
  const other = draft.flags.filter((f) => !shownFlagFields.has(f.field));
  const extra = extraSummary(parseExtra(draft.extra));
  return (
    <fieldset class="line-card">
      <legend>Línea {n}</legend>
      {draft.candidates.length ? null : (
        <input type="hidden" name="productId" value={draft.productId} />
      )}
      <input type="hidden" name="flags" value={JSON.stringify(draft.aiFlags)} />
      <input type="hidden" name="extra" value={draft.extra} />
      <Field
        id={id}
        name="productQuery"
        label="Producto"
        draft={draft}
        flagFields={draft.candidates.length ? ["productQuery"] : ["productQuery", "productId"]}
      />
      {draft.candidates.length ? <ProductChoice id={id} draft={draft} /> : null}
      <Field id={id} name="category" label="Categoría" draft={draft} />
      <Field id={id} name="room" label="Ambiente" draft={draft} />
      <Field id={id} name="fabric" label="Tela o color" draft={draft} />
      <div class="line-measures">
        <Field id={id} name="quantity" label="Cantidad" draft={draft} numeric />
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
        aria-label={`Quitar línea ${n}`}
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
  <form
    class="review-form"
    hx-post="/quotes/new/review"
    hx-target="#review"
    hx-swap="innerHTML show:#review:top"
  >
    {alert ? <Alert>{alert}</Alert> : null}
    <h2>Líneas propuestas</h2>
    <p class="review-lead">
      Revisa lo marcado, corrige y aprueba. Los precios los calcula el sistema, no la IA.
    </p>
    <div id="lines">
      {drafts.map((d, i) => (
        <LineCard draft={d} n={i + 1} />
      ))}
    </div>
    <div class="review-actions">
      <button
        type="button"
        class="button button-secondary"
        hx-get="/quotes/new/line"
        hx-target="#lines"
        hx-swap="beforeend"
        hx-vals='js:{n: document.querySelectorAll(".line-card").length + 1}'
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
          {l.fabric ? ` · Tela: ${l.fabric}` : ""}
        </li>
      ))}
    </ul>
    {/* quote-views valida las líneas otra vez: el hidden es frontera de confianza. */}
    <form
      class="review-form"
      hx-post="/quotes/new/save"
      hx-target="#save-result"
      hx-disabled-elt="find button"
    >
      <input type="hidden" name="lines" value={JSON.stringify(lines)} />
      <div class="field">
        <label for="customer-name">Cliente</label>
        <input id="customer-name" name="customerName" maxlength={200} required />
      </div>
      <div id="save-result" />
      <button type="submit" class="button button-primary">
        Guardar borrador
      </button>
    </form>
  </section>
);

const textSchema = z.string().trim().min(1).max(2000);
const MAX_LINES = 50;
// Topes en la frontera: nada de esto llega al motor sin pasar por aquí.
const countMax = { quantity: 1000, widthCm: 10_000, heightCm: 10_000 } as const;
const textMax = { productQuery: 200, room: 100, fabric: 100, notes: 500 } as const;
const missing = (field: string, reason: string): Flag => ({ field, kind: "missing", reason });

/** Flags de lo que falta o sobra para aprobar una línea; vacío = lista. */
const missingToApprove = (d: Draft): Flag[] => [
  ...(d.productQuery.trim() ? [] : [missing("productQuery", "Indica el producto.")]),
  ...(d.candidates.length && !d.productId
    ? [
        missing(
          "productId",
          d.candidates.length === 1
            ? "Confirma el modelo."
            : `Elige uno de los ${d.candidates.length} modelos.`,
        ),
      ]
    : []),
  ...Object.entries(textMax)
    .filter(([f, max]) => d[f as keyof typeof textMax].length > max)
    .map(([f, max]) => missing(f, `Máximo ${max} caracteres.`)),
  ...Object.entries(countMax)
    .filter(
      ([f, max]) =>
        !z.coerce
          .number()
          .int()
          .min(1)
          .max(max)
          .safeParse(d[f as keyof typeof countMax]).success,
    )
    .map(([f, max]) => missing(f, `Debe ser un número entero entre 1 y ${max}.`)),
];
const checkedFields = new Set<string>([
  "productQuery",
  ...Object.keys(countMax),
  ...Object.keys(textMax),
]);

/**
 * El productId y los flags del formulario no son de confianza (#53): cada línea se vuelve a buscar
 * en el catálogo. Un id que no está entre las coincidencias se descarta; uno que sí (o la única
 * coincidencia) queda fijado con su categoría y quita el flag de producto.
 */
async function checkProduct(d: Draft, deps: ExtractDeps) {
  const category = categories.includes(d.category as Category) ? (d.category as Category) : null;
  const matches = await deps.resolve(d.productQuery.trim(), category).catch(() => []);
  const partial = matches[0]?.partial === true;
  const chosen =
    matches.find((m) => m.id === d.productId) ?? (matches.length === 1 && !partial && matches[0]);
  d.productId = chosen ? chosen.id : "";
  d.candidates = matches.length > 1 || partial ? matches.map(({ id, name }) => ({ id, name })) : [];
  if (!chosen) return;
  d.category = chosen.category;
  d.aiFlags = d.aiFlags.filter((f) => f.field !== "productId");
}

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
      // Cualquier fallo deja la carga manual: un 500 htmx no lo mostraría.
      if (!(err instanceof AiUnavailableError)) console.error("extract-view:", err);
      return c.html(
        <ReviewForm
          drafts={[emptyDraft()]}
          alert={
            err instanceof AiUnavailableError
              ? "La IA no está disponible en este momento. Carga las líneas a mano."
              : "No se pudo interpretar el pedido. Carga las líneas a mano."
          }
        />,
      );
    }
  });

  route.get("/quotes/new/line", (c) => {
    const n = z.coerce.number().int().min(1).max(MAX_LINES).catch(1).parse(c.req.query("n"));
    return c.html(<LineCard draft={emptyDraft()} n={n} />);
  });

  route.post("/quotes/new/review", async (c) => {
    const body = await c.req.parseBody({ all: true });
    const values = (k: string) =>
      [body[k] ?? []].flat().map((v) => (typeof v === "string" ? v : ""));
    const all = values("productQuery");
    const drafts: Draft[] = all.slice(0, MAX_LINES).map((_, i) => ({
      ...(Object.fromEntries(draftFields.map((f) => [f, values(f)[i] ?? ""])) as Omit<
        Draft,
        "flags" | "aiFlags" | "candidates"
      >),
      flags: [],
      aiFlags: parseFlags(values("flags")[i]),
      candidates: [],
    }));
    if (!drafts.length)
      return c.html(<ReviewForm drafts={[emptyDraft()]} alert="Agrega al menos una línea." />);
    if (all.length > MAX_LINES)
      return c.html(
        <ReviewForm drafts={drafts} alert={`Máximo ${MAX_LINES} líneas; se quitaron las demás.`} />,
      );

    await Promise.all(drafts.map((d) => checkProduct(d, deps)));
    const errors = drafts.map(missingToApprove);
    if (errors.some((e) => e.length)) {
      // Los flags de la IA siguen visibles; sus `missing` en campos validados aquí se recalculan.
      const checked = drafts.map((d, i) => {
        const aiFlags = d.aiFlags.filter(
          (f) => !(f.kind === "missing" && checkedFields.has(f.field)),
        );
        return { ...d, aiFlags, flags: [...aiFlags, ...(errors[i] ?? [])] };
      });
      return c.html(<ReviewForm drafts={checked} alert="Completa los datos marcados." />);
    }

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
