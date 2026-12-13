import { PageHeader } from "../components";

export const NewQuotePage = () => (
  <>
    {/* Hoja propia de esta vista: no toca app.css mientras se pule el layout (#48). */}
    <link rel="stylesheet" href="/assets/extract.css" />
    <PageHeader
      title="Nueva cotización"
      lead="Escribe o dicta el pedido como lo dirías en la visita; luego revisa cada línea."
    />
    <form
      class="extract-form"
      hx-post="/quotes/new/extract"
      hx-target="#review"
      hx-swap="innerHTML show:#review:top"
      hx-disabled-elt="find button"
      hx-indicator="#extract-submit, #extract-status"
    >
      <div class="field">
        <label for="order-text">Pedido</label>
        <textarea
          id="order-text"
          name="text"
          rows={5}
          maxlength={2000}
          required
          placeholder="3 roller blackout de 1.80 x 2.10 para los cuartos"
        />
      </div>
      {/* El aviso vive en el botón: no deja hueco mientras no actúa (auditoría UX P2-2). */}
      <button id="extract-submit" type="submit" class="button button-primary">
        <span class="idle-label">Interpretar pedido</span>
        <span class="busy-label">Interpretando…</span>
      </button>
      {/* Región viva presente desde la carga: el lector de pantalla anuncia cuando se llena. */}
      <p id="extract-status" class="visually-hidden" role="status">
        <span class="busy-label">Interpretando… puede tardar unos segundos.</span>
      </p>
    </form>
    <div id="review" />
  </>
);
