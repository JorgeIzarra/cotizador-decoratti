# ADR-0003: Repositorio público con los datos sensibles fuera del repo

- **Estado:** Aceptado — 2026-12-05 (reemplaza la idea de repo privado del mismo día)
- **Decide:** Jorge Izarra

## Contexto
La lista de precios es de uso interno (precios de lista, descuentos, márgenes, descuento de proveedor) y las cotizaciones reales contienen datos de clientes. Se evaluó un repo privado, pero proteger `main` en un repo privado requiere GitHub Pro (el beneficio del Student Pack ya fue usado), CodeQL no es gratis en privados y el profesor necesitaría invitación.

## Decisión
- Repo **público**.
- **Nunca** entran al repo: precios de lista, descuentos estándar/máximos, costos de instalación, márgenes, datos de contacto/RUC del negocio, cotizaciones reales ni nombres de clientes.
- Esos datos viven en una carpeta **fuera del repo** (`Semestral Topicos\privado\`), referenciada por la variable `PRIVATE_DATA_DIR` en `.env`. Ahí se guardan la lista original, `VALORES_REALES_NEGOCIO.md`, el catálogo real digitalizado (`catalog/*.json`) y los casos dorados reales.
- El repo lleva la **estructura** del catálogo con valores **[DEMO]** y un fixture para pruebas. Producción importa el catálogo real desde la carpeta privada.
- Defensa en profundidad: `.gitignore`, gitleaks, y un paso de CI que falla si aparecen rutas o archivos privados.

## Consecuencias
- (+) Protección de `main` y CodeQL gratis; el profesor ve todo sin invitación.
- (+) Las pruebas de CI no dependen de datos reales.
- (−) Las pruebas con datos reales solo corren en local (se saltan si no hay `PRIVATE_DATA_DIR`).
- (−) Los worktrees de Orca no copian archivos ignorados: por eso los datos privados van en una **ruta absoluta fuera del repo**, no en una carpeta ignorada dentro.

## Addendum 2026-12-12 — encabezado y logo públicos
- **Decide:** Jorge Izarra ("sube lo necesario al repo, es data pública").
- El **logo** (`public/assets/logo-decoratti.png`) y el **encabezado de la empresa** (nombre, teléfonos, correo, RUC y, desde el 2026-12-13, la vendedora (P-22) en `src/pdf/company.json`) son públicos: ya van impresos en cada cotización que recibe un cliente. Entran al repo para que el PDF de producción (Render, sin `PRIVATE_DATA_DIR`) salga con ellos.
- Los datos de contacto viven **solo** en `src/pdf/company.json` (y, como imagen, en las capturas del PDF de `docs/ux/`, p. ej. `docs/ux/capturas-pr5/pdf-despues.png`, que el CI no escanea); el job `datos-privados` del CI excluye exactamente ese archivo y sigue bloqueando esos datos en cualquier otro.
- Siguen **fuera del repo**: precios de lista, descuentos estándar/máximos, costos de instalación, márgenes, los términos exactos, cotizaciones reales y datos de clientes. `$PRIVATE_DATA_DIR/company.json` puede seguir sobrescribiendo el encabezado.
