import { Hono } from "hono";
import { z } from "zod";
import { type Candidate, type ExtractDeps, extractLines, type ResolvedLine } from "../ai/extract";
import { AiUnavailableError } from "../ai/llm";
import { type Category, categories, type ExtractedLine, extractedLineSchema } from "../ai/schema";
import type { AccessoryOption } from "../db/catalog";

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
  "lineKey",
  "motorized",
  "valance",
  "twoWay",
  "motorId",
] as const;
/** Opciones sí/no con su select (siempre se envían: el formulario se alinea por índice). */
const toggles = ["motorized", "valance", "twoWay"] as const;
/** `flags`: lo que se muestra; `aiFlags`: los de la IA, que viajan en un hidden para no perderse. */
/** `candidates`: no viajan en el formulario; el servidor los vuelve a pedir al catálogo (#53). */
/** `options`: accesorios de la categoría del modelo; como `candidates`, los pone el servidor. */
type Draft = Record<(typeof draftFields)[number], string> & {
  flags: Flag[];
  aiFlags: Flag[];
  candidates: Candidate[];
  accessoryIds: string[];
  options: AccessoryOption[];
  /** Solo en el refresco: lo que la dueña escribe mientras tanto no se pisa (hx-preserve). */
  preserve?: boolean;
};
// El refresco no cambia estos campos: si llega tarde, se quedan los del navegador.
const kept = new Set([
  "room",
  "fabric",
  "quantity",
  "widthCm",
  "heightCm",
  "notes",
  "valance",
  "twoWay",
]);
const preserveOf = (d: Draft, name: string) => (d.preserve && kept.has(name) ? "true" : undefined);
type AccessoryLister = (category: string) => Promise<AccessoryOption[]>;
/** Motor de precios por línea (sin montos): código del error o null; ver lineProblems. */
type LineChecker = (lines: (EngineLine | null)[]) => Promise<(string | null)[]>;
type EngineLine = {
  productId: string;
  quantity: number;
  widthCm: number;
  heightCm: number;
  motorized?: boolean;
  valance?: boolean;
  twoWay?: boolean;
  accessoryIds?: string[];
};
type ViewDeps = ExtractDeps & { accessories?: AccessoryLister; checkLines?: LineChecker };

// Cenefa y dos vías van por su opción sí/no (el motor elige tramo y riel); `profile` es por metro.
const pickable = (o: AccessoryOption) =>
  o.pricing === "fixed" && o.kind !== "valance" && o.kind !== "two_way_rail";
const isMotor = (o: AccessoryOption) => o.kind === "motor" || o.kind === "awning_motor";
// Solo tienen sentido con motor: se muestran y se cobran únicamente si la línea es motorizada.
const motorKinds = new Set(["motor", "awning_motor", "control", "charger", "awning_control"]);
const forMotor = (o: AccessoryOption) => motorKinds.has(o.kind);
const newKey = () => `l${crypto.randomUUID().slice(0, 8)}`;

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
  lineKey: newKey(),
  motorized: "no",
  valance: "no",
  twoWay: "no",
  motorId: "",
  flags: [],
  aiFlags: [],
  candidates: [],
  accessoryIds: [],
  options: [],
});
const yesNo = (v: boolean | null) => (v ? "si" : "no");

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
    lineKey: newKey(),
    motorized: yesNo(motorized),
    valance: yesNo(valance),
    twoWay: yesNo(twoWay),
    motorId: "",
    flags: line.flags,
    aiFlags: line.flags,
    candidates: line.candidates,
    accessoryIds: [],
    options: [],
  };
};

// Accionamiento, cenefa y dos vías tienen su propio select; aquí solo lo que no se edita.
const extraSummary = (e: Extra) =>
  [e.rail && `Riel: ${e.rail.replaceAll("_", " ")}`, e.motorHint && `Motor pedido: ${e.motorHint}`]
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
          hx-preserve={preserveOf(draft, name)}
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

const FlagNote = ({ id, draft, fields }: { id: string; draft: Draft; fields: string[] }) => {
  const { flags, kind } = flagsOf(draft, fields);
  return kind ? (
    <p class="flag" id={id}>
      <strong>{flagText[kind]}:</strong> {flags.map((f) => f.reason).join(" ")}
    </p>
  ) : null;
};

const toggleLabels = {
  motorized: ["Accionamiento", "Manual", "Motorizado"],
  valance: ["Cenefa", "Sin cenefa", "Con cenefa"],
  twoWay: ["Riel de dos vías", "No", "Sí"],
} as const;

const Toggle = ({
  id,
  name,
  draft,
}: {
  id: string;
  name: (typeof toggles)[number];
  draft: Draft;
}) => {
  const { kind } = flagsOf(draft, [name]);
  const selectId = `${id}-${name}`;
  const [label, off, on] = toggleLabels[name];
  return (
    <div class={kind ? `field flag-${kind}` : "field"}>
      <label for={selectId}>{label}</label>
      <select
        id={selectId}
        name={name}
        aria-invalid={kind === "missing" ? "true" : undefined}
        aria-describedby={kind ? `${selectId}-flag` : undefined}
        hx-preserve={preserveOf(draft, name)}
      >
        <option value="no" selected={draft[name] !== "si"}>
          {off}
        </option>
        <option value="si" selected={draft[name] === "si"}>
          {on}
        </option>
      </select>
      <FlagNote id={`${selectId}-flag`} draft={draft} fields={[name]} />
    </div>
  );
};

/** Casillas `acc` = "<lineKey>:<id>": una casilla sin marcar no se envía, así no se desalinea. */
const Checks = ({
  legend,
  draft,
  options,
}: {
  legend: string;
  draft: Draft;
  options: AccessoryOption[];
}) =>
  options.length ? (
    <fieldset class="line-checks">
      <legend>{legend}</legend>
      {options.map((o) => (
        <label class="check">
          <input
            type="checkbox"
            name="acc"
            value={`${draft.lineKey}:${o.id}`}
            checked={draft.accessoryIds.includes(o.id)}
          />
          <span>{o.name}</span>
        </label>
      ))}
    </fieldset>
  ) : null;

/**
 * Motor (uno solo, en select) y sus accesorios. El CSS lo muestra solo con «Motorizado» elegido;
 * el select siempre se envía (alineado por índice) y el servidor lo ignora si la línea es manual.
 */
const MotorBlock = ({ id, draft }: { id: string; draft: Draft }) => {
  const motors = draft.options.filter((o) => pickable(o) && isMotor(o));
  if (!motors.length)
    return (
      <>
        <input type="hidden" name="motorId" value="" />
        {draft.productId ? null : (
          <p class="line-motor line-extra">Elige el modelo del catálogo para ver sus motores.</p>
        )}
      </>
    );
  const { kind } = flagsOf(draft, ["motorId"]);
  const selectId = `${id}-motorId`;
  return (
    <div class="line-motor">
      <div class={kind ? `field flag-${kind}` : "field"}>
        <label for={selectId}>Motor</label>
        <select
          id={selectId}
          name="motorId"
          aria-invalid={kind === "missing" ? "true" : undefined}
          aria-describedby={kind ? `${selectId}-flag` : undefined}
        >
          <option value="">Elige el motor</option>
          {motors.map((m) => (
            <option value={m.id} selected={draft.motorId === m.id}>
              {m.name}
            </option>
          ))}
        </select>
        <FlagNote id={`${selectId}-flag`} draft={draft} fields={["motorId"]} />
      </div>
      <Checks
        legend="Para el motor"
        draft={draft}
        options={draft.options.filter((o) => pickable(o) && forMotor(o) && !isMotor(o))}
      />
    </div>
  );
};

const refreshFields = [
  "productQuery",
  "productId",
  "category",
  "motorized",
  "valance",
  "quantity",
  "widthCm",
  "heightCm",
]
  .map((f) => `[name=${f}]`)
  .join(",");
const shownFlagFields = new Set<string>([...draftFields, "productId"]);
const hasKind = (d: Draft, kind: AccessoryOption["kind"]) => d.options.some((o) => o.kind === kind);

export const LineCard = ({ draft, n }: { draft: Draft; n: number }) => {
  const id = draft.lineKey;
  const other = draft.flags.filter((f) => !shownFlagFields.has(f.field));
  const extra = extraSummary(parseExtra(draft.extra));
  return (
    // Al cambiar producto, modelo, categoría o accionamiento, la tarjeta se vuelve a pedir y
    // aparecen motor, cenefa y accesorios del modelo sin esperar a «Aprobar líneas».
    <fieldset
      class="line-card"
      data-line={id}
      hx-post="/quotes/new/line/refresh"
      // El filtro va en app.js: un filtro `change[...]` de htmx necesita eval (bloqueado por la CSP).
      hx-trigger="refresh-line"
      data-refresh-fields={refreshFields}
      hx-vals={JSON.stringify({ refresh: id, n })}
      // Un segundo cambio antes de la respuesta cancela el primero y se envía con todo al día.
      hx-sync="this:replace"
      hx-target="this"
      hx-swap="outerHTML"
    >
      <legend>Línea {n}</legend>
      {draft.candidates.length ? null : (
        <input type="hidden" name="productId" value={draft.productId} />
      )}
      <input type="hidden" name="flags" value={JSON.stringify(draft.aiFlags)} />
      <input type="hidden" name="extra" value={draft.extra} />
      <input type="hidden" name="lineKey" value={draft.lineKey} />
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
      <div class="line-options">
        <Toggle id={id} name="motorized" draft={draft} />
        {/* Sin modelo elegido todavía no se sabe si aplica: se muestra si la IA lo marcó. */}
        {hasKind(draft, "valance") || draft.valance === "si" ? (
          <Toggle id={id} name="valance" draft={draft} />
        ) : (
          <input type="hidden" name="valance" value="no" />
        )}
        {hasKind(draft, "two_way_rail") || draft.twoWay === "si" ? (
          <Toggle id={id} name="twoWay" draft={draft} />
        ) : (
          <input type="hidden" name="twoWay" value="no" />
        )}
      </div>
      <MotorBlock id={id} draft={draft} />
      <Checks
        legend="Accesorios"
        draft={draft}
        options={draft.options.filter((o) => pickable(o) && !forMotor(o))}
      />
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
        data-remove-line
        aria-label={`Quitar línea ${n}`}
      >
        Quitar línea
      </button>
    </fieldset>
  );
};

/** Revisión vacía con un aviso: la carga manual cuando la IA no se puede usar. */
export const manualReview = (alert: string) => <ReviewForm drafts={[emptyDraft()]} alert={alert} />;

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
    {/* PC: app.js pone una pestaña por línea y muestra una tarjeta a la vez; teléfono: apiladas. */}
    <nav id="line-rail" class="cat-tabs line-rail" aria-label="Líneas de la cotización" />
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
        data-next-line
      >
        Agregar línea
      </button>
      <button type="submit" class="button button-primary">
        Aprobar líneas
      </button>
    </div>
  </form>
);

type ApprovedLine = ExtractedLine & { accessoryIds: string[] };
const approvedSchema = z
  .array(
    extractedLineSchema.extend({
      productQuery: z.string().min(1).max(200),
      accessoryIds: z.array(z.string().max(64)).max(10),
    }),
  )
  .min(1)
  .max(50);
const parseJsonText = (raw: unknown) => {
  try {
    return JSON.parse(typeof raw === "string" ? raw : "");
  } catch {
    return null;
  }
};

const Approved = ({ lines, names }: { lines: ApprovedLine[]; names: Map<string, string> }) => (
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
          {l.motorized ? " · Motorizado" : ""}
          {l.valance ? " · Con cenefa" : ""}
          {l.twoWay ? " · Dos vías" : ""}
          {l.accessoryIds.length
            ? ` · ${l.accessoryIds.map((a) => names.get(a) ?? "accesorio").join(", ")}`
            : ""}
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
      <div class="review-actions">
        {/* Vuelve a las tarjetas con lo aprobado, sin interpretar el pedido otra vez. */}
        <button
          type="button"
          class="button button-secondary"
          hx-post="/quotes/new/edit"
          hx-target="#review"
          hx-swap="innerHTML show:#review:top"
          // Sin esto hereda el «find button» del formulario y htmx avisa que no encuentra nada.
          hx-disabled-elt="this"
        >
          Editar líneas
        </button>
        <button type="submit" class="button button-primary">
          Guardar borrador
        </button>
      </div>
    </form>
  </section>
);

const textSchema = z.string().trim().min(1).max(2000);
const MAX_LINES = 50;
// Topes en la frontera: nada de esto llega al motor sin pasar por aquí.
// 2000 cm: el mismo tope que el guardado (lineSchema, CHECK de la BD).
const countMax = { quantity: 1000, widthCm: 2000, heightCm: 2000 } as const;
const textMax = { productQuery: 200, room: 100, fabric: 100, notes: 500 } as const;
const missing = (field: string, reason: string): Flag => ({ field, kind: "missing", reason });

/** Accionamiento y accesorios contra el catálogo del modelo elegido (antes, MOTOR_REQUIRED al guardar). */
const accessoryFlags = (d: Draft): Flag[] => {
  if (!d.productId) return [];
  const motors = d.options.filter((o) => pickable(o) && isMotor(o));
  return [
    ...(d.motorized === "si" && !motors.length
      ? [missing("motorized", "Este modelo no tiene motores en el catálogo; ponlo manual.")]
      : []),
    ...(d.motorized === "si" && motors.length && !d.motorId
      ? [missing("motorId", "Es motorizada: elige el motor.")]
      : []),
    ...(d.valance === "si" && !hasKind(d, "valance")
      ? [missing("valance", "Este modelo no lleva cenefa en el catálogo.")]
      : []),
    ...(d.twoWay === "si" && !hasKind(d, "two_way_rail")
      ? [missing("twoWay", "Este modelo no lleva riel de dos vías en el catálogo.")]
      : []),
  ];
};

const optionFields = new Set<string>([...toggles, "motorId"]);

/** La línea tal como la cotiza el motor; null si aún no tiene modelo o medidas enteras ≥ 1. */
const engineLine = (d: Draft): EngineLine | null => {
  const [quantity, widthCm, heightCm] = [d.quantity, d.widthCm, d.heightCm].map(Number);
  const whole = (n?: number) => Number.isInteger(n) && (n ?? 0) >= 1;
  if (!d.productId || !whole(quantity) || !whole(widthCm) || !whole(heightCm)) return null;
  const accessoryIds = [d.motorId, ...d.accessoryIds].filter(Boolean);
  return {
    productId: d.productId,
    quantity: quantity as number,
    widthCm: widthCm as number,
    heightCm: heightCm as number,
    ...(d.motorized === "si" ? { motorized: true } : {}),
    ...(d.valance === "si" ? { valance: true } : {}),
    ...(d.twoWay === "si" ? { twoWay: true } : {}),
    ...(accessoryIds.length ? { accessoryIds } : {}),
  };
};
/** Códigos del motor por línea; si el chequeo falla, no frena (guardar vuelve a calcular). */
const checkPrices = async (drafts: Draft[], deps: ViewDeps) =>
  deps.checkLines
    ? await deps.checkLines(drafts.map(engineLine)).catch((e) => {
        console.error("checkLines:", e);
        return [];
      })
    : [];

/** Lo que el motor de precios no acepta, marcado en el campo que hay que corregir. */
const priceFlags = (code: string, d: Draft): Flag[] => {
  const measure = (reason: string) => [missing("widthCm", reason), missing("heightCm", reason)];
  if (code === "MEASURE_OUT_OF_RANGE")
    return measure(
      d.valance === "si"
        ? "Fuera de la tabla de precios de este modelo o de su cenefa."
        : "Fuera de la tabla de precios de este modelo.",
    );
  if (code === "MEASURE_NOT_AVAILABLE") return measure("Esa medida no se fabrica en este modelo.");
  if (code === "MOTOR_REQUIRED") return [missing("motorId", "Es motorizada: elige el motor.")];
  return [missing("precio", "No se pudo calcular el precio de esta línea; revísala.")];
};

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
  ...accessoryFlags(d),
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
  ...toggles,
  "motorId",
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

/** Accesorios del modelo fijado; los ids enviados que no son de esa lista se descartan (#53). */
async function loadOptions(d: Draft, deps: ViewDeps) {
  d.options =
    d.productId && deps.accessories ? await deps.accessories(d.category).catch(() => []) : [];
  // Manual: motor y sus accesorios no se cobran aunque queden elegidos en el formulario oculto.
  const motorized = d.motorized === "si";
  const allowed = new Set(
    d.options
      .filter((o) => pickable(o) && !isMotor(o) && (motorized || !forMotor(o)))
      .map((o) => o.id),
  );
  d.accessoryIds = d.accessoryIds.filter((id) => allowed.has(id));
  const motor = d.options.find((o) => o.id === d.motorId && pickable(o) && isMotor(o));
  d.motorId = motorized && motor ? motor.id : "";
}

/** Fija el modelo (y su categoría) y carga sus accesorios: sin categoría no hay motores. */
async function prepare(d: Draft, deps: ViewDeps) {
  await checkProduct(d, deps);
  await loadOptions(d, deps);
}

type Body = Record<string, string | File | (string | File)[]>;
/** Formulario de revisión → borradores, alineados por índice (cada línea envía todos sus campos). */
function parseDrafts(body: Body) {
  const values = (k: string) => [body[k] ?? []].flat().map((v) => (typeof v === "string" ? v : ""));
  const all = values("productQuery");
  // Casillas `acc` = "<lineKey>:<accessoryId>": una casilla sin marcar no se envía.
  const picked = new Map<string, string[]>();
  for (const v of values("acc").slice(0, MAX_LINES * 10)) {
    const [key = "", accId = ""] = v.split(":");
    picked.set(key, [...new Set([...(picked.get(key) ?? []), accId])].slice(0, 9));
  }
  const drafts: Draft[] = all.slice(0, MAX_LINES).map((_, i) => {
    const d: Draft = {
      ...(Object.fromEntries(draftFields.map((f) => [f, values(f)[i] ?? ""])) as Omit<
        Draft,
        "flags" | "aiFlags" | "candidates" | "accessoryIds" | "options" | "preserve"
      >),
      flags: [],
      aiFlags: parseFlags(values("flags")[i]),
      candidates: [],
      accessoryIds: [],
      options: [],
    };
    d.accessoryIds = picked.get(d.lineKey) ?? [];
    if (!/^l[0-9a-f]{8}$/.test(d.lineKey)) d.lineKey = newKey();
    // Sin select (formulario anterior): vale lo que dijo la IA en `extra`.
    const extra = parseExtra(d.extra);
    for (const t of toggles) d[t] = d[t] === "si" || d[t] === "no" ? d[t] : yesNo(extra[t]);
    return d;
  });
  return { drafts, total: all.length };
}

/**
 * Vista de extracción (AC-34): texto → líneas editables con flags → aprobar.
 * Siempre responde 200: htmx no muestra respuestas 4xx/5xx por defecto.
 */
export function createExtractView(deps: ViewDeps) {
  const route = new Hono();

  route.post("/quotes/new/extract", async (c) => {
    const text = textSchema.safeParse((await c.req.parseBody()).text);
    if (!text.success) return c.html(<Alert>Escribe el pedido (hasta 2000 caracteres).</Alert>);
    try {
      const lines = await extractLines(text.data, deps);
      const drafts = lines.length ? lines.map(toDraft) : [emptyDraft()];
      await Promise.all(drafts.map((d) => prepare(d, deps)));
      return c.html(<ReviewForm drafts={drafts} />);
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

  // Una tarjeta: htmx envía todo el formulario; se devuelve solo la línea `refresh`, sin
  // validarla (eso es de «Aprobar líneas»), con lo que el modelo elegido no tiene.
  route.post("/quotes/new/line/refresh", async (c) => {
    const body = await c.req.parseBody({ all: true });
    const { drafts } = parseDrafts(body);
    const i = drafts.findIndex((d) => d.lineKey === body.refresh);
    const d = drafts[i];
    if (!d) return c.body(null, 204);
    await prepare(d, deps);
    const n = z.coerce
      .number()
      .int()
      .min(1)
      .max(MAX_LINES)
      .catch(i + 1)
      .parse(body.n);
    // Un «Falta» de la IA ya resuelto (p. ej. el ancho escrito) se va; los de accionamiento los
    // recalcula accessoryFlags. Lo que aún falta no se marca en rojo: eso es de «Aprobar».
    const still = new Set(missingToApprove(d).map((f) => f.field));
    const aiFlags = d.aiFlags.filter(
      (f) =>
        !(
          f.kind === "missing" &&
          checkedFields.has(f.field) &&
          (optionFields.has(f.field) ||
            // room/fabric/notes solo se validan por largo: el aviso se va cuando ya tienen texto.
            (!still.has(f.field) && String(d[f.field as keyof Draft] ?? "").trim()))
        ),
    );
    // Con un aviso de accionamiento el motor solo repetiría el mismo problema.
    const acc = accessoryFlags(d);
    const [code] = acc.length ? [] : await checkPrices([d], deps);
    const flags = [...aiFlags, ...acc, ...(code ? priceFlags(code, d) : [])];
    return c.html(<LineCard draft={{ ...d, aiFlags, flags, preserve: true }} n={n} />);
  });

  // «Editar líneas»: lo aprobado vuelve a las tarjetas. El hidden no es de confianza: se valida
  // y el modelo, el motor y los accesorios se vuelven a comprobar contra el catálogo.
  route.post("/quotes/new/edit", async (c) => {
    const parsed = approvedSchema.safeParse(parseJsonText((await c.req.parseBody()).lines));
    if (!parsed.success)
      return c.html(
        <ReviewForm drafts={[emptyDraft()]} alert="No se pudieron recuperar las líneas." />,
      );
    const drafts = parsed.data.map((l) => {
      // Una línea aprobada ya no tiene avisos de la IA: los del hidden no se aceptan.
      const d = toDraft({ ...l, flags: [], candidates: [] });
      // Al aprobar, el motor va primero en accessoryIds; loadOptions descarta lo que no aplica.
      d.motorId = l.motorized ? (l.accessoryIds[0] ?? "") : "";
      d.accessoryIds = l.accessoryIds;
      return d;
    });
    await Promise.all(drafts.map((d) => prepare(d, deps)));
    return c.html(<ReviewForm drafts={drafts} />);
  });

  route.post("/quotes/new/review", async (c) => {
    const { drafts, total } = parseDrafts(await c.req.parseBody({ all: true }));
    if (!drafts.length)
      return c.html(<ReviewForm drafts={[emptyDraft()]} alert="Agrega al menos una línea." />);
    if (total > MAX_LINES)
      return c.html(
        <ReviewForm drafts={drafts} alert={`Máximo ${MAX_LINES} líneas; se quitaron las demás.`} />,
      );

    await Promise.all(drafts.map((d) => prepare(d, deps)));
    const retry = (errors: Flag[][]) => {
      // Los flags de la IA siguen visibles; sus `missing` en campos validados aquí se recalculan.
      const checked = drafts.map((d, i) => {
        const aiFlags = d.aiFlags.filter(
          (f) => !(f.kind === "missing" && checkedFields.has(f.field)),
        );
        return { ...d, aiFlags, flags: [...aiFlags, ...(errors[i] ?? [])] };
      });
      return c.html(<ReviewForm drafts={checked} alert="Completa los datos marcados." />);
    };
    const errors = drafts.map(missingToApprove);
    if (errors.some((e) => e.length)) return retry(errors);

    const lines: ApprovedLine[] = drafts.map((d) => ({
      // accessoryIds fuera del esquema del LLM: los ids los pone el catálogo, nunca el modelo.
      ...extractedLineSchema.parse({
        ...parseExtra(d.extra),
        motorized: d.motorized === "si",
        valance: d.valance === "si",
        twoWay: d.twoWay === "si",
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
      accessoryIds: [d.motorId, ...d.accessoryIds].filter(Boolean),
    }));
    // Antes de aprobar, el motor de precios: una medida fuera de la tabla se marca aquí y no al
    // guardar, donde ya no se podía corregir. Sin modelo del catálogo lo frena el guardado.
    const codes = await checkPrices(drafts, deps);
    const priceErrors = drafts.map((d, i) => {
      const code = codes[i];
      return code ? priceFlags(code, d) : [];
    });
    if (priceErrors.some((e) => e.length)) return retry(priceErrors);

    const names = new Map(drafts.flatMap((d) => d.options.map((o) => [o.id, o.name] as const)));
    return c.html(<Approved lines={lines} names={names} />);
  });

  return route;
}
