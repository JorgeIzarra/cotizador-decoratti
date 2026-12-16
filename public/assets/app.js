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
    for (const b of riel.children)
      b.setAttribute("aria-current", String(b.dataset.line === riel.dataset.actual));
    return;
  }
  riel.dataset.firma = firma;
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
      b.setAttribute("aria-current", String(t.dataset.line === riel.dataset.actual));
      return b;
    }),
  );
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
