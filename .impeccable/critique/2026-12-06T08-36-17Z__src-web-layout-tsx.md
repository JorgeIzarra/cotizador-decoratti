---
target: layout base src/web 390x844
total_score: 27
p0_count: 0
p1_count: 1
timestamp: 2026-12-06T08-36-17Z
slug: src-web-layout-tsx
---
# Crítica Impeccable — layout base (#17), 390×844

| # | Heurística | Nota | Hallazgo |
|---|---|---|---|
| 1 | Estado del sistema | 3 | Sección activa visible (aria-current + fondo); "En preparación" honesto en páginas vacías |
| 2 | Lenguaje del mundo real | 4 | Palabras de la dueña: cotización, pedido, ambiente, medidas en cm |
| 3 | Control y libertad | 3 | Navegación siempre a mano en la barra inferior; sin flujos aún |
| 4 | Consistencia | 3 | Mismo shell en las 3 rutas; "Nueva" activa casi no se distingue de inactiva (primary vs primary-deep) |
| 5 | Prevención de errores | 2 | Sin formularios todavía: n/a en la práctica |
| 6 | Reconocer, no recordar | 4 | Iconos siempre con etiqueta |
| 7 | Flexibilidad | 2 | Sin atajos; aceptable para la usuaria principal |
| 8 | Estética minimalista | 3 | Sobria, sin slop; el vacío es una tarjeta (aceptable) |
| 9 | Recuperación de errores | 1 | Ruta inexistente devuelve el 404 en texto plano de Hono, fuera del shell |
| 10 | Ayuda | 2 | Vacíos explican qué vendrá; sin ayuda contextual |
| **Total** | | **27/40** | Bueno para un shell sin funcionalidad |

## Antipatrones
- LLM: no parece "hecho por IA": sin gradientes, sin eyebrows, sin tarjetas de métricas; ciruela + blanco neutro, sistema tipográfico.
- Detector (`detect.mjs --json src/web`): 0 hallazgos. Overlay en navegador no inyectado (solo había Chrome headless sin automatización mutable).

## Lo que funciona
- Acción primaria "Nueva" en la zona del pulgar, destacada en la barra inferior.
- Objetivos táctiles ≥ 48 px, foco de 3 px, skip-link, safe-area de iOS, reduced-motion.
- Tipografía base 18 px y contraste alto de ink-muted sobre surface.

## Problemas prioritarios
- [P1] Screenshot de docs recortado (artefacto del ancho mínimo de ventana de Chrome headless, no del CSS). Arreglado: capturas nuevas a 390×844 de las 3 rutas.
- [P2] `theme-color` en oklch: varios navegadores lo ignoran. Arreglado: hex `#6d2c5a`.
- [P2] 404 fuera del shell (texto plano). Pendiente para el issue que agregue rutas de detalle (/impeccable harden).
- [P3] "Nueva" activa vs inactiva casi idénticas; la h1 compensa. Pendiente (/impeccable polish).
- [P3] htmx desde unpkg: sin red en casa del cliente la app sigue funcionando (hx-boost es mejora progresiva), pero conviene servirlo local antes de producción.

## Personas
- Dueña en la visita (una mano, sol): llega a "Nueva" con el pulgar; nada crítico arriba. OK.
- Primera vez (Jordan): sin jerga; el 404 en texto plano es el único tropiezo.
