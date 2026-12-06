## Resumen
<!-- Qué cambia y por qué, en 2–3 líneas -->

Closes #

## Autoría
- [ ] Humano (Jorge)
- [ ] Agente: `claude-code/<rol>` · modelo:
- [ ] Agente: `opencode/<rol>` · modelo:
- [ ] Agente: `copilot/<rol>` · modelo:

## Criterios de aceptación cubiertos
<!-- AC-xx: estado de la prueba -->

## Checklist del autor
- [ ] Spec actualizado (`spec-first`) o no aplica
- [ ] Pruebas primero (TDD) y en verde (`bun run check`)
- [ ] Sin secretos, precios/descuentos reales, datos de contacto del negocio ni datos de clientes (repo público)
- [ ] Sin precios ni descuentos generados por IA
- [ ] Entrada en `specs/ai-log.md`
- [ ] CHANGELOG actualizado si cambia el comportamiento

## Revisión cruzada (en comentarios: el otro agente según `git-agent-workflow` y, si el autor es Claude u OpenCode, la segunda revisión de Copilot)
- [ ] Cumple el spec y los AC del issue
- [ ] Las pruebas fallarían si el código estuviera mal
- [ ] Dinero en centavos, redondeo al centavo (BR-10), descuentos con tope (BR-06)
- [ ] Código mínimo y entendible (Ponytail) sin recortar validación
- [ ] Nombres, ramas y commits según `git-agent-workflow`
