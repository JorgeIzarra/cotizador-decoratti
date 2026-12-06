---
name: spec-first
description: Usar antes de implementar una funcionalidad nueva o cambiar comportamiento en cotizador-decoratti, para asegurar que el spec y los criterios de aceptación estén al día antes del código.
---
# Spec primero

1. Identifica el spec afectado: `business-rules.md`, `api.md`, `data-model.md`, `architecture.md`, `acceptance-criteria.md`.
2. ¿El comportamiento ya está descrito con precisión suficiente para escribir una prueba? Si no:
   - Actualiza el spec en el mismo PR (commit `docs(spec): ...`), o
   - Si requiere una decisión del negocio, agrega `[[PENDIENTE: pregunta]]`, crea una fila en la tabla de pendientes de `CONTEXTO_PROYECTO.md` y **pregunta a Jorge** antes de seguir.
3. Agrega o ajusta el criterio en `acceptance-criteria.md` con el siguiente ID libre (`AC-xx`), en formato Dado/Cuando/Entonces.
4. Escribe la prueba con el ID en el nombre y márcala 🟨; cuando pase en CI, ✅.
5. Una decisión de arquitectura relevante (librería nueva, cambio de enfoque) → ADR en `specs/adr/NNNN-titulo.md`.
