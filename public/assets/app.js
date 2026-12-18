// Con hx-boost el navegador no recarga: se lleva el foco al contenido nuevo y se anuncia la página.
const anunciarPagina = () => {
  document.getElementById("contenido")?.focus({ preventScroll: true });
  const anuncio = document.getElementById("anuncio"); // hx-preserve: el mismo nodo en cada navegación
  if (!anuncio) return;
  anuncio.textContent = "";
  // El aviso se escribe un instante después para que el lector de pantalla note el cambio.
  setTimeout(() => { anuncio.textContent = document.title; }, 100);
};

document.addEventListener("htmx:afterSettle", (event) => {
  if (event.detail.boosted) anunciarPagina();
});
// Botón "atrás": htmx restaura la página desde su historial sin afterSettle.
document.addEventListener("htmx:historyRestore", anunciarPagina);

// Revisión de líneas en PC (extract.css): una pestaña por tarjeta, se ve una a la vez. Las tarjetas
// cambian por htmx (interpretar, agregar, refrescar, aprobar con errores) o al quitarlas, así que
// el riel se rehace al cambiar el DOM; el CSS lo oculta en el teléfono.
// Como en el catálogo: aria-current solo en la actual (el hover es para las que no lo tienen).
const marcar = (b, actual) =>
  actual ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current");

const armarRiel = () => {
  const riel = document.getElementById("line-rail");
  const lista = document.getElementById("lines");
  if (!riel || !lista) return;
  const tarjetas = [...lista.querySelectorAll(":scope > .line-card")];
  const etiqueta = (t) => {
    const producto = t.querySelector("[name=productQuery]")?.value.trim();
    return [t.querySelector("legend")?.textContent, producto].filter(Boolean).join(" · ");
  };
  const firma = tarjetas
    .map((t) => `${t.dataset.line}|${etiqueta(t)}|${!!t.querySelector(".flag-missing")}`)
    .join(";");
  const claves = tarjetas.map((t) => t.dataset.line);
  // Línea agregada: se muestra. Sin la actual (primera vez, quitada o aprobar con errores): la
  // primera con datos faltantes, o la primera.
  if (tarjetas.length > Number(riel.dataset.total ?? tarjetas.length))
    riel.dataset.actual = tarjetas.at(-1).dataset.line;
  else if (!claves.includes(riel.dataset.actual))
    riel.dataset.actual =
      (tarjetas.find((t) => t.querySelector(".flag-missing")) ?? tarjetas[0])?.dataset.line ?? "";
  riel.dataset.total = String(tarjetas.length);
  lista.classList.toggle("has-rail", tarjetas.length > 1);
  for (const t of tarjetas) t.classList.toggle("is-current", t.dataset.line === riel.dataset.actual);
  // Sin cambios en las tarjetas no se toca el riel: el observer volvería a dispararse.
  if (riel.dataset.firma === firma) {
    for (const b of riel.children) marcar(b, b.dataset.line === riel.dataset.actual);
    return;
  }
  riel.dataset.firma = firma;
  // Rehacer los botones no debe dejar al teclado sin foco.
  const foco = document.activeElement?.closest?.("#line-rail .cat-tab")?.dataset.line;
  riel.replaceChildren(
    ...(tarjetas.length > 1 ? tarjetas : []).map((t) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cat-tab";
      b.dataset.line = t.dataset.line;
      b.textContent = etiqueta(t);
      if (t.querySelector(".flag-missing")) {
        const falta = document.createElement("small");
        falta.textContent = "Falta";
        b.append(falta);
      }
      marcar(b, t.dataset.line === riel.dataset.actual);
      return b;
    }),
  );
  if (foco) riel.querySelector(`[data-line="${foco}"]`)?.focus();
};

document.addEventListener("click", (event) => {
  const tab = event.target.closest?.("#line-rail .cat-tab");
  if (!tab) return;
  document.getElementById("line-rail").dataset.actual = tab.dataset.line;
  armarRiel();
});
new MutationObserver(armarRiel).observe(document.body, { childList: true, subtree: true });
// htmx, al asentar un swap, devuelve a #lines sus clases del servidor (sin has-rail).
document.addEventListener("htmx:afterSettle", armarRiel);
// Un campo inválido en una tarjeta oculta frenaría «Aprobar» sin aviso: se muestra esa tarjeta
// para que el navegador la enfoque y diga qué falta.
document.addEventListener(
  "invalid",
  (event) => {
    const tarjeta = event.target.closest?.("#lines > .line-card");
    const riel = document.getElementById("line-rail");
    // Solo el primer campo inválido: es el que el navegador enfoca (y no el fieldset, que también es :invalid).
    const primero = event.target.form?.querySelector(":is(input, select, textarea):invalid");
    if (!tarjeta || !riel || event.target !== primero) return;
    if (tarjeta.classList.contains("is-current")) return;
    riel.dataset.actual = tarjeta.dataset.line;
    armarRiel();
  },
  true,
);

// Ancho y alto se conservan en el refresco (hx-preserve) y no reciben el aria del servidor: se
// alinea con lo que se ve (borde rojo = .flag-missing, aviso = p.flag) para el lector de pantalla.
document.addEventListener("htmx:afterSettle", () => {
  for (const campo of document.querySelectorAll("#lines > .line-card .field")) {
    const input = campo.querySelector(":scope > input, :scope > select");
    if (!input) continue;
    const aviso = campo.querySelector(":scope > p.flag");
    if (campo.classList.contains("flag-missing")) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
    if (aviso?.id) input.setAttribute("aria-describedby", aviso.id);
    else input.removeAttribute("aria-describedby");
  }
});

// Usuarios: copiar la contraseña temporal. Si el portapapeles no está, queda seleccionable a mano.
document.addEventListener("click", async (event) => {
  const boton = event.target.closest?.("[data-copy]");
  if (!boton) return;
  try {
    await navigator.clipboard.writeText(boton.dataset.copy);
    boton.textContent = "Copiada";
  } catch {
    boton.textContent = "Selecciónala y cópiala";
  }
});

// Sin código en atributos (CSP script-src 'self'): quitar una línea y el número de la nueva.
document.addEventListener("click", (event) => {
  event.target.closest?.("[data-remove-line]")?.closest("fieldset")?.remove();
});
document.addEventListener("htmx:configRequest", (event) => {
  if (event.detail.elt.matches?.("[data-next-line]"))
    event.detail.parameters.n = document.querySelectorAll(".line-card").length + 1;
});
// Tarjeta de línea: solo los campos de data-refresh-fields (producto, modelo, categoría,
// accionamiento) la vuelven a pedir; el resto no viaja al servidor.
document.addEventListener("change", (event) => {
  const tarjeta = event.target.closest?.(".line-card[data-refresh-fields]");
  if (tarjeta && event.target.matches(tarjeta.dataset.refreshFields))
    htmx.trigger(tarjeta, "refresh-line");
});
