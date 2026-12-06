// Con hx-boost el navegador no recarga: se lleva el foco al contenido nuevo y se anuncia la página.
document.addEventListener("htmx:afterSettle", (event) => {
  if (!event.detail.boosted) return;
  document.getElementById("contenido")?.focus({ preventScroll: true });
  const anuncio = document.getElementById("anuncio");
  // El aviso se escribe un instante después para que el lector de pantalla note el cambio.
  if (anuncio) setTimeout(() => { anuncio.textContent = document.title; }, 100);
});
