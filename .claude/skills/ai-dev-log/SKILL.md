---
name: ai-dev-log
description: Usar al terminar cualquier tarea o issue (antes de abrir el PR) para registrar en specs/ai-log.md cómo se usó la IA. Es un entregable evaluado del curso.
---
# Registrar en el AI Development Log

Agrega una entrada al final de `specs/ai-log.md`, dentro del mismo PR de la tarea:

```markdown
### AAAA-MM-DD — #<issue> <título corto>
- **Agente / modelo:** <claude-code|opencode|copilot> / <modelo>, rol <rol>
- **Fase:** requerimientos | arquitectura | desarrollo | code review | testing | deployment | feedback
- **Qué se pidió:** <1 línea>
- **Qué produjo:** <archivos/funciones clave, nº de pruebas>
- **Skills / MCP usados:** <ej. superpowers:test-driven-development, impeccable:critique, GitHub MCP>
- **Problemas de la IA:** <alucinaciones, errores, pruebas que fallaron, correcciones del revisor> — "ninguno" si aplica
- **Intervención humana:** <qué decidió o corrigió Jorge> — "pendiente de revisión" si aún no
- **Tiempo aprox.:** <minutos>
```

Reglas:
- Sé honesto: los errores atrapados por pruebas o revisión son **evidencia valiosa**, no algo a ocultar.
- Sin secretos, keys ni datos personales de clientes.
- Si eres el revisor, agrega una línea `- **Revisión (<agente>):** <hallazgos>` a la entrada del autor.
