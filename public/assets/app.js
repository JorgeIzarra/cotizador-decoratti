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
