# Versiones

Qué versión hace qué y dónde está su documentación.

| Versión | Estado | Qué es | Documentación |
|---|---|---|---|
| **v1.0.0** | Publicada el 2026-12-13 | Primera versión: pedido en texto, IA que propone líneas, motor de precios, PDF, MCP y despliegue en Render | Etiqueta de Git `v1.0.0` |
| **v1.x** | Es lo que hay hoy en `main` | v1.0.0 más mejoras de revisión de líneas, usuarios y seguridad | `specs/`, README y [CHANGELOG](../CHANGELOG.md) (sin publicar) |
| **v2** | Diseño aprobado el 2026-12-30, sin código | Versión oficial para la dueña: cotiza chateando con Claude y administra desde un panel nuevo | [docs/v2/diseno.md](v2/diseno.md) |

## Reglas para no contradecirnos
1. **`specs/` describe lo que `main` hace hoy.** Nunca lo que queremos que haga.
2. **`docs/v2/` describe a dónde vamos.** Si difiere de `specs/`, no es un error: ese cambio aún no se construyó.
3. **Cada etapa actualiza `specs/` en el mismo PR que cambia el código.** Al terminar la v2, `docs/v2/` queda como registro del diseño.
4. **Lo viejo no se copia en carpetas aparte.** Se lee en su etiqueta, por ejemplo `git show v1.0.0:specs/business-rules.md`.
5. **Un número de versión siempre es de la app,** nunca de un documento.
6. Los precios, descuentos y datos bancarios reales no van en ninguna versión de estos documentos ([ADR-0003](../specs/adr/0003-repositorio-publico-datos-privados-fuera.md)).
