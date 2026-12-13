---
name: Cotizador DECORATTI
description: Interfaz móvil para cotizar persianas, cortinas, papel solar y toldos durante la visita al cliente.
colors:
  primary: "oklch(0.40 0.11 340)"
  primary-deep: "oklch(0.33 0.09 340)"
  primary-wash: "oklch(0.95 0.025 340)"
  ink: "oklch(0.20 0.015 340)"
  ink-muted: "oklch(0.43 0.02 340)"
  bg: "oklch(1 0 0)"
  surface: "oklch(0.965 0.008 340)"
  surface-strong: "oklch(0.935 0.012 340)"
  line: "oklch(0.88 0.01 340)"
  line-strong: "oklch(0.55 0.02 340)"
  sun: "oklch(0.72 0.13 80)"
  sun-wash: "oklch(0.95 0.04 85)"
  ok: "oklch(0.42 0.1 150)"
  danger: "oklch(0.50 0.17 27)"
  danger-wash: "oklch(0.96 0.02 27)"
  warn: "oklch(0.55 0.12 70)"
typography:
  display:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  title:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  body:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "normal"
  label:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.01em"
rounded:
  sm: "10px"
  md: "14px"
  lg: "18px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  xxl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.bg}"
    rounded: "{rounded.md}"
    padding: "12px 20px"
    height: "52px"
  button-primary-hover:
    backgroundColor: "{colors.primary-deep}"
    textColor: "{colors.bg}"
  button-secondary:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "12px 20px"
    height: "52px"
  tab-item:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.md}"
    padding: "6px 4px"
    height: "56px"
  tab-item-active:
    backgroundColor: "{colors.primary-wash}"
    textColor: "{colors.primary}"
  tab-item-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.bg}"
    rounded: "{rounded.md}"
    padding: "6px 4px"
    height: "56px"
---

# Design System: Cotizador DECORATTI

## Overview

**Creative North Star: "La cinta métrica al sol"**

Un mediodía en una sala recién pintada: la pared es blanca, el sol entra por la ventana que la dueña acaba de medir y sobre la mesa hay un muestrario de telas con una sola muestra profunda. La interfaz toma esa escena al pie de la letra: fondo blanco puro, tinta casi negra y un ciruela profundo que solo aparece cuando hay que actuar. Nada compite con la medida ni con el monto.

El sistema rechaza el dashboard SaaS genérico, la plantilla cream/beige con serif y la app de escritorio encogida. Es una herramienta de trabajo: se lee de pie, con una mano y con reflejo de sol. La personalidad viene de la tipografía firme, el ciruela de muestrario y un destello de latón; no de sombras, degradados ni tarjetas decorativas.

**Key Characteristics:**
- Blanco puro de pared y bordes finos en lugar de sombras.
- Un solo acento saturado (ciruela) para la acción primaria y la sección activa.
- Navegación inferior en la zona del pulgar en el teléfono; barra superior en escritorio.
- Tipografía del sistema, grande y de alto contraste; cero webfonts.
- Vacíos que enseñan el siguiente paso, no que se disculpan.

## Colors

Paleta restringida: neutros fríos con un ciruela de muestrario y un latón mínimo para señales puntuales.

### Primary
- **Ciruela de muestrario** (`oklch(0.40 0.11 340)`): acción primaria, enlace activo y marca. Es el único color saturado grande de la pantalla.
- **Ciruela profundo** (`oklch(0.33 0.09 340)`): estado hover/pressed de la acción primaria.
- **Ciruela lavado** (`oklch(0.95 0.025 340)`): fondo de la pestaña activa y selección.

### Secondary
- **Latón de mediodía** (`oklch(0.72 0.13 80)`): destello de sol en puntos de estado ("en preparación"), la línea de 2 px bajo el total del detalle (la cinta métrica) y detalles del muestrario. Nunca como texto sobre blanco ni como fondo de texto.
- **Latón lavado** (`oklch(0.95 0.04 85)`): fondo de la píldora «Enviada»; el texto encima va en tinta.

### Estados de cotización
Un tono por estado y el nombre del estado siempre escrito (el color nunca es la única señal): Borrador en ciruela lavado con texto ciruela profundo, Enviada en latón lavado, Aceptada en **verde de obra** (`oklch(0.42 0.1 150)`, texto blanco, ≥ 7:1) y Rechazada/Vencida en óxido lavado, con texto en tinta. El verde de obra solo se usa en «Aceptada».

### Tertiary
- **Óxido de alerta** (`oklch(0.50 0.17 27)`): errores (borde e icono de `.alert`, campos «Falta») y acciones destructivas futuras.
- **Óxido lavado** (`oklch(0.96 0.02 27)`): fondo de `.alert`; el texto encima va en tinta.
- **Latón oscurecido** (`oklch(0.55 0.12 70)`): borde de los campos «Revisar». El latón de mediodía no llega a 3:1 sobre el lino.

### Neutral
- **Blanco muro** (`oklch(1 0 0)`): fondo de la aplicación, encabezado y barra inferior.
- **Lino frío** (`oklch(0.965 0.008 340)`): paneles de agrupación y estados vacíos.
- **Lino fuerte** (`oklch(0.935 0.012 340)`): píldoras y superficies que necesitan un paso más de separación.
- **Tinta de plano** (`oklch(0.20 0.015 340)`): texto principal; contraste 18.2:1 sobre blanco.
- **Tinta suave** (`oklch(0.43 0.02 340)`): texto secundario; contraste 8.2:1 sobre blanco.
- **Línea de plano** (`oklch(0.88 0.01 340)`): bordes y separadores de 1 px.
- **Línea de control** (`oklch(0.55 0.02 340)`): contorno de campos (input, select, textarea); ≥ 3:1 sobre blanco y lino (WCAG 1.4.11).

### Named Rules
**The One Voice Rule.** El ciruela solo aparece en la acción primaria y en la sección activa. Si el ciruela cubre más del 10 % de una pantalla, sobra color: el resto es tinta y blanco.

**The White Wall Rule.** El fondo es blanco puro, no crema, no arena, no papel. La calidez la aportan la marca y el latón, nunca el fondo.

**The Sunlight Rule.** La tinta de cuerpo supera 7:1 contra el fondo y la tinta suave nunca baja de 4.5:1. El gris claro "elegante" está prohibido; el sol lo borra.

## Typography

**Display Font:** pila del sistema (`ui-sans-serif`, `system-ui`, `Segoe UI`, Roboto) con respaldo Arial.
**Body Font:** la misma pila. Una sola familia en varios pesos.

**Character:** una sola sans del sistema, firme y sin adornos. No hay webfonts: la app carga al instante, funciona sin red externa y se lee igual en Android, iPhone y Windows. La jerarquía la hacen el tamaño y el peso, no una segunda fuente.

### Hierarchy
- **Display** (700, `2rem`/32 px, 1.15, -0.02em): título de página, uno por vista.
- **Title** (600, `1.25rem`/20 px, 1.25, -0.01em): título de un estado vacío o de un bloque.
- **Body** (400, `1.125rem`/18 px, 1.55): texto base, formularios y mensajes. Línea máxima de 65–75 caracteres en prosa.
- **Label** (600, `0.875rem`/14 px, 1.2, 0.01em): etiquetas de navegación y píldoras de estado. Nunca por debajo de 14 px.

### Named Rules
**The Tape-Measure Rule.** El cuerpo se lee a 18 px por defecto y las cifras de medidas y montos usan números tabulares. Un número que hay que entrecerrar los ojos para leer es un error de cálculo, no un detalle visual.

## Elevation

Sistema plano: la profundidad se comunica con superficies de lino y bordes de 1 px, no con sombras. La única sombra es la de la barra inferior fija, que debe separarse del contenido sin flotar sobre él.

### Shadow Vocabulary
- **Barra inferior** (`box-shadow: 0 -10px 24px oklch(0.20 0.015 340 / 0.07)`): solo en la navegación fija del teléfono.

### Named Rules
**The Flat-By-Default Rule.** En reposo todo es plano. Si una superficie necesita una sombra para entenderse, primero inténtalo con un borde o un cambio de lino.

## Components

### Buttons
- **Shape:** esquinas suavemente redondeadas (14 px de radio).
- **Primary:** ciruela de muestrario, texto blanco, 52 px de alto y 12×20 px de relleno; se usa una sola vez por pantalla.
- **Hover / Focus:** hover a ciruela profundo; foco visible de 3 px de ciruela con 3 px de separación. Transición de 160 ms con ease-out.
- **Secondary:** blanco, texto de tinta y borde de línea; hover a lino frío y borde de tinta suave.

### Navigation
- **Mobile:** barra inferior fija de tres destinos (Cotizaciones, Nueva, Catálogo), 56 px por objetivo y zona segura del teléfono. "Nueva" es la acción primaria rellena; la sección activa lleva ciruela lavado.
- **Desktop:** las mismas tres entradas pasan a la barra superior; "Nueva" conserva el relleno primario.
- **State:** `aria-current="page"` en la sección activa, icono acompañado siempre de texto y foco visible.

### Empty States
- **Shape:** panel de lino frío con borde de 1 px y radio de 18 px; icono en cuadro blanco de 56 px.
- **Content:** un título en tinta, una explicación de una o dos frases en tinta suave y, si existe, una sola acción.
- **Purpose:** enseñan qué pasará cuando haya datos; nunca son un "no hay nada" sin salida.

### Page Header
- **Structure:** un `h1` de 32 px, una línea de apoyo en tinta suave y 24 px de separación con el contenido.
- **Copy:** frases cortas, en las palabras de la dueña; sin tecnicismos ni mayúsculas decorativas.

### Brand Mark
- **Style:** cuadrado redondeado de 34 px en ciruela con tres lamas blancas y una cuerda; la versión estática del favicon usa la aproximación sRGB `#6d2c5a` de la primaria porque los assets sueltos no leen tokens CSS.
- **Use:** encabezado y favicon; nunca como decoración repetida dentro del contenido.

## Do's and Don'ts

### Do:
- **Do** mantener la acción primaria en la zona del pulgar: barra inferior en el teléfono.
- **Do** usar 18 px de cuerpo, 48 px de objetivo táctil mínimo y contraste ≥ 4.5:1 (≥ 7:1 para la tinta principal).
- **Do** acompañar cada icono con su etiqueta de texto.
- **Do** dejar que el blanco puro sea el fondo y usar lino frío solo para agrupar.
- **Do** escribir en las palabras de la dueña: cotización, medida, ambiente, instalación.

### Don't:
- **Don't** usar la estética cream/beige con serif de plantilla, ni "tarjetas de métricas" de dashboard SaaS.
- **Don't** rellenar de ciruela: solo acción primaria y sección activa, ≤ 10 % de la superficie.
- **Don't** usar glassmorphism, texto con gradiente, sombras difusas ni eyebrows en mayúsculas sobre cada sección.
- **Don't** poner acciones importantes en la esquina superior del teléfono ni objetivos táctiles menores de 48 px.
- **Don't** encoger una app de escritorio: nada de tablas minúsculas ni formularios de 30 px de alto.
- **Don't** dejar un formulario interminable sin progreso ni un vacío que solo diga "no hay datos".
