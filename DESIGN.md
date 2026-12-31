---
name: Cotizador DECORATTI
description: Interfaz móvil para cotizar persianas, cortinas, papel solar y toldos durante la visita al cliente.
colors:
  primary: "oklch(0.45 0.075 217)"
  primary-deep: "oklch(0.38 0.065 217)"
  primary-wash: "oklch(0.955 0.02 217)"
  ink: "oklch(0.395 0.019 90)"
  ink-muted: "oklch(0.5 0.018 90)"
  bg: "oklch(1 0 0)"
  surface: "oklch(0.97 0.005 90)"
  surface-strong: "oklch(0.94 0.008 90)"
  line: "oklch(0.89 0.01 90)"
  line-strong: "oklch(0.6 0.017 90)"
  celeste: "oklch(0.8685 0.047 217)"
  beige: "oklch(0.846 0.023 99)"
  sun: "oklch(0.62 0.09 92)"
  sun-wash: "oklch(0.95 0.03 95)"
  ok: "oklch(0.42 0.08 150)"
  danger: "oklch(0.5 0.15 32)"
  danger-wash: "oklch(0.965 0.015 32)"
  warn: "oklch(0.55 0.1 85)"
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

> Describe la interfaz de la v1.x. El panel de la v2 tendrá su propio estilo y este documento se reescribirá con él ([diseño](docs/v2/diseno.md)).

## Overview

**Creative North Star: "La cinta métrica al sol"**

Un mediodía en una sala recién pintada: la pared es blanca, el sol entra por la ventana que la dueña acaba de medir y sobre la mesa está la tarjeta de Decoratti. La interfaz toma la paleta de esa tarjeta (el logo) al pie de la letra: fondo blanco puro, la tinta gris oliva del wordmark para el texto y el celeste de la casa, oscurecido hasta que se lee al sol, solo cuando hay que actuar. Nada compite con la medida ni con el monto.

El sistema rechaza el dashboard SaaS genérico, la plantilla cream/beige con serif y la app de escritorio encogida. Es una herramienta de trabajo: se lee de pie, con una mano y con reflejo de sol. La personalidad viene del logo real en el encabezado, la tipografía firme y el celeste profundo; no de sombras, degradados ni tarjetas decorativas.

**Key Characteristics:**
- Blanco puro de pared y bordes finos en lugar de sombras.
- Un solo acento saturado (celeste profundo) para la acción primaria y la sección activa.
- Toda la gama sale de los tres colores del logo: tinta `#4a463b`, beige `#d0cdbc` y celeste `#b2dce8`.
- Navegación inferior en la zona del pulgar en el teléfono; barra lateral en escritorio.
- Tipografía del sistema, grande y de alto contraste; cero webfonts.
- Vacíos que enseñan el siguiente paso, no que se disculpan.

## Colors

Paleta restringida derivada del logo (PR 5): neutros con el matiz de la tinta (h 90), un celeste profundo de acción (h 217) y el beige como único acento de marca. La alerta y el aviso conservan su matiz semántico (rojo, latón) pero con la luz y el croma contenido de la tinta para que armonicen.

| Token | OKLCH | Hex | Sale de |
|---|---|---|---|
| `--ink` | `oklch(0.395 0.019 90)` | `#4a463b` | tinta del logo, tal cual |
| `--ink-muted` | `oklch(0.5 0.018 90)` | `#676358` | tinta, más luz |
| `--surface` | `oklch(0.97 0.005 90)` | `#f6f5f1` | tinta, casi blanco |
| `--surface-strong` | `oklch(0.94 0.008 90)` | `#edebe5` | tinta, casi blanco |
| `--line` | `oklch(0.89 0.01 90)` | `#dddbd3` | tinta |
| `--line-strong` | `oklch(0.6 0.017 90)` | `#848075` | tinta |
| `--primary` | `oklch(0.45 0.075 217)` | `#115f70` | celeste, oscurecido |
| `--primary-deep` | `oklch(0.38 0.065 217)` | `#074b59` | celeste, más oscuro |
| `--primary-wash` | `oklch(0.955 0.02 217)` | `#e2f4f9` | celeste, lavado |
| `--celeste` | `oklch(0.8685 0.047 217)` | `#b2dce8` | celeste del logo, tal cual |
| `--beige` | `oklch(0.846 0.023 99)` | `#d0cdbc` | beige del logo, tal cual |
| `--sun` | `oklch(0.62 0.09 92)` | `#9a8442` | beige, con más croma |
| `--sun-wash` | `oklch(0.95 0.03 95)` | `#f5efd8` | beige, lavado (píldora «Enviada») |
| `--warn` | `oklch(0.55 0.1 85)` | `#8c6c1f` | beige/tinta, latón semántico |
| `--ok` | `oklch(0.42 0.08 150)` | `#295935` | verde semántico con la luz y el croma de la tinta |
| `--danger` | `oklch(0.5 0.15 32)` | `#a83825` | rojo semántico con la luz de la tinta |
| `--danger-wash` | `oklch(0.965 0.015 32)` | `#fdf0ed` | rojo semántico, lavado |

### Primary
- **Celeste profundo** (`--primary`): acción primaria, enlace activo, foco y cabecera de la tabla del PDF. Texto blanco encima a 7.2:1. Es el único color saturado grande de la pantalla.
- **Celeste profundo oscuro** (`--primary-deep`): hover/pressed de la acción primaria y texto de la píldora de estado.
- **Celeste lavado** (`--primary-wash`): fondo de la pestaña activa y de las píldoras de estado.

### Secondary
- **Beige del logo** (`--beige`): única franja de marca, el borde inferior de 2 px del encabezado. Nunca fondo ni texto.
- **Celeste del logo** (`--celeste`): selección de texto. No llega a 3:1 sobre blanco: nunca texto, foco ni borde de control.
- **Beige soleado** (`--sun`): punto de estado de las píldoras («en preparación»); 3:1 sobre `--surface-strong`.
- **Beige lavado** (`--sun-wash`): fondo de la píldora «Enviada»; el texto encima va en tinta. `--sun` también dibuja la línea de 2 px bajo el total del detalle (la cinta métrica).

### Estados de cotización
Un tono por estado y el nombre del estado siempre escrito (el color nunca es la única señal): Borrador en celeste lavado con texto celeste profundo oscuro, Enviada en beige lavado, Aceptada en **verde de obra** (`--ok`, texto blanco, 8.2:1) y Rechazada/Vencida en rojo lavado, con texto en tinta. El verde de obra solo se usa en «Aceptada».

### Tertiary
- **Rojo de alerta** (`--danger`): errores (borde e icono de `.alert`, campos «Falta»).
- **Rojo lavado** (`--danger-wash`): fondo de `.alert`; el texto encima va en tinta.
- **Latón** (`--warn`): borde de los campos «Revisar»; ≥ 3:1 sobre la superficie.

### Neutral
- **Blanco muro** (`--bg`): fondo de la aplicación, encabezado y barra inferior.
- **Superficie** (`--surface`) y **superficie fuerte** (`--surface-strong`): paneles, estados vacíos y píldoras. Croma 0.005–0.008: gris oliva, no crema.
- **Tinta del logo** (`--ink`): texto principal; 9.4:1 sobre blanco y ≥ 7.9:1 sobre cualquier superficie.
- **Tinta suave** (`--ink-muted`): texto secundario; 6.0:1 sobre blanco y ≥ 5.0:1 sobre cualquier superficie.
- **Línea** (`--line`): bordes y separadores de 1 px.
- **Línea de control** (`--line-strong`): contorno de campos; ≥ 3:1 sobre blanco y superficie (WCAG 1.4.11).

### Named Rules
**The One Voice Rule.** El celeste profundo solo aparece en la acción primaria, la sección activa y el foco. Si cubre más del 10 % de una pantalla, sobra color: el resto es tinta y blanco.

**The White Wall Rule.** El fondo es blanco puro, no crema, no arena, no papel. El beige del logo es una franja, nunca un fondo.

**The Sunlight Rule.** La tinta de cuerpo supera 7:1 contra cualquier fondo y la tinta suave nunca baja de 4.5:1. El gris claro "elegante" está prohibido; el sol lo borra.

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

Sistema plano: la profundidad se comunica con superficies tintadas y bordes de 1 px, no con sombras. La única sombra es la de la barra inferior fija, que debe separarse del contenido sin flotar sobre él.

### Shadow Vocabulary
- **Barra inferior** (`box-shadow: 0 -10px 24px oklch(0.395 0.019 90 / 0.08)`): solo en la navegación fija del teléfono.

### Named Rules
**The Flat-By-Default Rule.** En reposo todo es plano. Si una superficie necesita una sombra para entenderse, primero inténtalo con un borde o un cambio de superficie.

## Components

### Buttons
- **Shape:** esquinas suavemente redondeadas (14 px de radio).
- **Primary:** celeste profundo, texto blanco, 52 px de alto y 12×20 px de relleno; se usa una sola vez por pantalla.
- **Hover / Focus:** hover a celeste profundo oscuro; foco visible de 3 px de celeste profundo con 3 px de separación. Transición de 160 ms con ease-out.
- **Secondary:** blanco, texto de tinta y borde de línea; hover a superficie y borde de tinta suave.

### Navigation
- **Mobile:** barra inferior fija de tres destinos (Cotizaciones, Nueva, Catálogo), 56 px por objetivo y zona segura del teléfono. "Nueva" es la acción primaria rellena; la sección activa lleva celeste lavado.
- **Desktop:** las mismas tres entradas pasan a una barra lateral fija, con Cuenta y Cerrar sesión al pie; "Nueva" conserva el relleno primario.
- **State:** `aria-current="page"` en la sección activa, icono acompañado siempre de texto y foco visible.

### Empty States
- **Shape:** panel de superficie con borde de 1 px y radio de 18 px; icono en cuadro blanco de 56 px.
- **Content:** un título en tinta, una explicación de una o dos frases en tinta suave y, si existe, una sola acción.
- **Purpose:** enseñan qué pasará cuando haya datos; nunca son un "no hay nada" sin salida.

### Page Header
- **Structure:** un `h1` de 32 px, una línea de apoyo en tinta suave y 24 px de separación con el contenido.
- **Copy:** frases cortas, en las palabras de la dueña; sin tecnicismos ni mayúsculas decorativas.

### Brand Mark
- **Style:** el logo real de Decoratti (`public/assets/logo-decoratti.png`, 640 × 134 px, público desde el PR 5) a 30 px de alto en el teléfono y 34 px en escritorio, con `alt="Decoratti"`. Debajo, el borde beige de 2 px del encabezado. El favicon conserva el glifo de persiana en `#115f70` (la primaria en sRGB: los assets sueltos no leen tokens CSS), igual que `theme-color`.
- **Use:** encabezado de la app y del PDF; nunca como decoración repetida dentro del contenido.

## Do's and Don'ts

### Do:
- **Do** mantener la acción primaria en la zona del pulgar: barra inferior en el teléfono.
- **Do** usar 18 px de cuerpo, 48 px de objetivo táctil mínimo y contraste ≥ 4.5:1 (≥ 7:1 para la tinta principal).
- **Do** acompañar cada icono con su etiqueta de texto.
- **Do** dejar que el blanco puro sea el fondo y usar la superficie solo para agrupar.
- **Do** escribir en las palabras de la dueña: cotización, medida, ambiente, instalación.

### Don't:
- **Don't** usar la estética cream/beige con serif de plantilla, ni "tarjetas de métricas" de dashboard SaaS.
- **Don't** rellenar de celeste: solo acción primaria y sección activa, ≤ 10 % de la superficie.
- **Don't** usar glassmorphism, texto con gradiente, sombras difusas ni eyebrows en mayúsculas sobre cada sección.
- **Don't** poner acciones importantes en la esquina superior del teléfono ni objetivos táctiles menores de 48 px.
- **Don't** encoger una app de escritorio: nada de tablas minúsculas ni formularios de 30 px de alto.
- **Don't** dejar un formulario interminable sin progreso ni un vacío que solo diga "no hay datos".
