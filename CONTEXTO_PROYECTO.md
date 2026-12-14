# CONTEXTO DEL PROYECTO — Cotizador inteligente DECORATTI
> **Fuente única de verdad.** Todo agente (Claude Code, OpenCode, Copilot) y todo humano lee este archivo antes de trabajar.
> Si algo aquí contradice otro documento, gana este archivo. Si una decisión cambia, se actualiza aquí primero y se anota en §12.
> **Versión 2.1** — 2026-12-05. Incorpora la lista de precios real (dic. 2026) y las cotizaciones reales. **El repo es público: aquí no hay precios, descuentos ni datos de contacto reales** (ver D-26).

---

## 1. Datos clave
| Campo | Valor |
|---|---|
| Curso | Tópicos Especiales II (DSaIA) — UTP FISC, grupo 1GS-241, II semestre 2026 |
| Profesor | Regis Rivera |
| Estudiante / director | Jorge Izarra |
| Cliente real | DECORATTI (emprendimiento de la hermana de Jorge) |
| Pregunta guía | ¿Cómo usar IA con multiagentes para acelerar el ciclo completo de desarrollo sin sacrificar calidad? |
| **Entrega (MS Teams)** | **16 dic 2026, 5:30 PM** (después se restan puntos) |
| Presentación | 16 dic 2026, 6:30–8:30 PM, salón 3-320. Máx. 4 min, máx. 5 láminas + demo + preguntas |
| Nota | 40 % repo/issues/commits + specs + app + temas aplicados · **60 % presentación + respuestas** |
| Disponibilidad | ~8 h/día después del turno de trabajo |
| Repo | `cotizador-decoratti` — **público** en GitHub; raíz local `Semestral Topicos\cotizador-decoratti` |
| Datos privados | `Semestral Topicos\privado\` (**fuera del repo**): lista de precios, cotizaciones reales, `VALORES_REALES_NEGOCIO.md`, catálogo real digitalizado. Ruta en `.env` como `PRIVATE_DATA_DIR`. |
| Fuentes originales | `docs/original/` (guía, problema/outcome, arquitectura original) |

## 2. Checklist de entregables (guía del curso)
> Evidencia de cada punto en [`docs/entregables.md`](docs/entregables.md) (a 2026-12-13).
- [x] Repositorio Git público con uso real de ramas
- [x] Issues · [x] Commits identificables (humano vs. agente) · [x] PRs (humano y/o agente)
- [x] Pruebas automatizadas + unitarias (CI) · [x] Historial de cambios (CHANGELOG)
- [x] Modelo de datos · [x] Diagrama de arquitectura final (+ original) · [x] README · [x] AI Development Log
- [x] Specs: outcome, architecture, business-rules, api, acceptance-criteria, ai-log (+ data-model, ADRs)
- [x] Multiagentes con roles (Jorge = director) · [x] MCP (en el producto; en desarrollo parcial, #7) · [x] Skills / Markdowns
- [ ] Presentación de 5 láminas + demo (#31, pendiente humano; app desplegada y `db:demo-quotes` listos)

---

## 3. Decisiones vigentes
### Negocio
| ID | Decisión |
|---|---|
| D-01 | Productos: **rollers** (6 líneas), **cortinas de tela** (3 colecciones × riel), **toldos** (3 tipos), **papel de protección solar y esmerilado**, **mallas de seguridad**; accesorios: cenefas, motores, controles, cargadores, perfiles/canaletas, rieles dos vías, bastones. Manual o motorizado. |
| D-02 | **Tres modelos de precio** (detalle en `specs/business-rules.md`): **tabla ancho × alto** (rollers y cortinas en pulgadas; toldos en metros), **precio por m²** (papel, mallas, rollers por volumen) y **precio fijo / por tramo** (accesorios). |
| D-03 | Las tablas dan **precio de lista**; cada grupo tiene un **descuento estándar** ("cotizar con X %") que el sistema aplica solo, y un **descuento máximo** que el sistema **no deja superar**. |
| D-04 | Además puede haber un **descuento adicional por línea**, visible en la cotización, con tope según el máximo del grupo. No hay descuento global por cotización. |
| D-05 | Instalación por **servicio** (roller manual, roller motorizado, desinstalación, perfiles, cortina manual/motorizada, toldo manual/motorizado). Papel y mallas **ya la incluyen** en su precio por m². |
| D-06 | Área mínima de **1 m²** en papel solar y esmerilado y de **4 m²** en mallas de seguridad (configurable por producto). Varias piezas del mismo producto en una línea de m² **suman sus áreas**; si el mínimo va sobre la suma o por pieza: [[P-25]] (provisional: sobre la suma). |
| D-07 | Cortina de 2 paños (apertura desde el centro) = **riel dos vías** (cargo fijo adicional del catálogo). |
| D-08 | Recargo por **zona** de instalación (Ciudad de Panamá base; Panamá Oeste, Colón, Interior con recargo, montos pendientes P-06). Primera visita de medición **gratis**; adicionales con costo (P-06). |
| D-09 | Montos **al centavo** (redondeo half-up), como en sus cotizaciones reales. **No** se redondea al dólar. Dinero en centavos enteros en el código. |
| D-10 | **ITBMS 7 %** al final, sobre el subtotal, redondeado al centavo. Los precios del catálogo no incluyen ITBMS. |
| D-11 | Medidas de entrada en **centímetros**, también en toldos; el sistema convierte a pulgadas solo para buscar en las tablas. Las tablas de toldos vienen en metros en la lista y se guardan en **cm enteros** (sin float en medidas). |
| D-12 | Vigencia por defecto **15 días** (nuevo: sus cotizaciones actuales no la muestran). |
| D-13 | Términos reales: abono **60 %** no reembolsable; saldo **40 %** el día de la instalación con conformidad; descargo por daños estructurales, desniveles, refuerzos, filtraciones y salidas eléctricas; garantía **1 año**; inspección por mal uso **$25** + reparación; entrega **7 días hábiles** rollers, **15** cortinas. |
| D-14 | Cada línea del PDF: "Suministro e instalación de …" + medidas en la descripción + un **precio unitario único** (el desglose queda guardado internamente). Cantidad en piezas o en **m²** según el producto. Columna de descuento si aplica. |
| D-15 | Numeración **correlativa** que continúa la de ella (última vista: #3055; inicial configurable, P-22). |
| D-16 | Encabezado del PDF con los datos de sus cotizaciones (nombre, teléfonos, correo, RUC, vendedora) + logo (P-08), leídos de la **configuración privada** (no del repo). Agrupar por **ambiente** es opcional. |
| D-17 | Cliente: nombre, teléfono, dirección/proyecto (ej. un PH), cédula/RUC opcional. |

### Producto y técnica
| ID | Decisión |
|---|---|
| D-20 | Entrada por **texto** (dictado del teclado). Sin módulo de voz. |
| D-21 | MVP para una usuaria (la dueña), con modelo de **varios usuarios y roles** desde el inicio. |
| D-22 | **Stack:** Bun + TypeScript estricto + Hono (vistas JSX) + htmx + **PostgreSQL** + Drizzle + Zod + SDK MCP TS + grammY + Biome + `bun test` + fast-check + Playwright. Rust queda solo en la arquitectura original (ADR-0001). |
| D-23 | MCP **en el producto** (núcleo expuesto como servidor MCP, que usan la IA de la app y el bot de Telegram) y **en desarrollo** (GitHub, Postgres solo lectura, Context7). |
| D-24 | **Telegram**: prioridad alta, pero solo después de que el flujo web esté completo y desplegado. |
| D-25 | Despliegue en **Render, plan gratuito** (web service con Docker + Render Postgres gratis). Limitaciones aceptadas: la app se duerme tras 15 min sin tráfico y tarda ~1 min en despertar (abrirla unos minutos antes de la demo); la BD gratuita **vence a los 30 días** (crearla cerca del día 6). **Si la dueña adopta la app después del curso, se migra a Railway** (app + Postgres de pago, sin suspensión por inactividad ni vencimiento). URL pública desplegada el **día 6**. **Plan B de la demo:** app local + video del flujo completo. Key de OpenRouter en `.env` local, en variables de Render y como secreto de GitHub para las evals; nunca en el repo. |
| D-26 | **Repo público, datos sensibles fuera.** Nunca se suben: precios de lista, descuentos estándar/máximos, costos de instalación, márgenes, datos de contacto/RUC, cotizaciones reales ni nombres de clientes. Viven en `PRIVATE_DATA_DIR` (fuera del repo). El repo lleva la **estructura** del catálogo con valores **[DEMO]**. (ADR-0003) |
| D-27 | La lista de precios se **digitaliza con un agente** (PDF → JSON validado) **dentro de `PRIVATE_DATA_DIR`** y se importa a la BD de producción. En el repo: catálogo **[DEMO]** con la misma estructura (semilla de desarrollo) y un **fixture** pequeño para pruebas. |
| D-28 | Administración del catálogo: importar lista, editar celdas/precios sueltos, **ajuste masivo ±X % por línea**, editar descuentos estándar/máximo. |

### Proceso
| ID | Decisión |
|---|---|
| D-30 | **Claude Code** para lo complejo; **OpenCode + DeepSeek** (gratis) para lo básico; **GitHub Copilot CLI** como revisor 2 y QA de apoyo; orquestados con **Orca** (Orca maneja ramas y worktrees). Dos revisiones con veredicto por PR: la cruzada entre agentes y una segunda (Copilot o un subagente revisor de Claude). |
| D-31 | Skills externas: **Superpowers**, **Impeccable**, **Ponytail** (`lite`/`full`). Claude-Mem descartado. Skills propias: `decoratti-pricing`, `git-agent-workflow`, `ai-dev-log`, `spec-first`, `llm-extraction`, `mcp-tool`. |
| D-32 | Estrategia de pruebas y CI de §10, aprobada. |
| D-33 | La dueña probará la app antes del 16 (fase de feedback). |

## 4. Roles de agentes
| Rol | Herramienta | Responsabilidad |
|---|---|---|
| **Director** | Jorge | Prioriza, aprueba specs, valida con la dueña, decide cada merge (lo ejecuta él o lo pide al coordinador; regla en `git-agent-workflow`) |
| Arquitecto / Planner | Claude Code | Specs, modelo de datos, ADRs, issues |
| Backend dev | Claude Code | Motor de precios, API, BD, IA, MCP, Telegram, digitalización de la lista |
| Reviewer | Claude Code ↔ OpenCode | Revisión cruzada de PRs |
| Reviewer 2 | Copilot (relevo: subagente revisor de Claude) | Segunda revisión según la tabla de `git-agent-workflow` |
| QA | Claude Code (diseño) + OpenCode (casos) + Copilot (apoyo) | Unitarias, propiedades, E2E |
| Frontend / UX | OpenCode | Vistas, responsive, Impeccable |
| DevOps | OpenCode | CI, Dockerfile, despliegue |
| Doc writer | OpenCode | README, CHANGELOG, AI log |
| Tareas pequeñas | Copilot | Fixes acotados, casos de prueba, chores delegados |

## 5. Convenciones de Git
Detalle en `.claude/skills/git-agent-workflow/SKILL.md`. Resumen:
- `main` solo recibe PRs con CI en verde; Jorge decide cada merge y lo ejecuta él o el coordinador a su pedido (regla única en la skill `git-agent-workflow`), con **merge commit** (squash y rebase desactivados en GitHub; las ramas no se borran).
- Ramas: `human/<issue>-<slug>`, `agent/claude/<rol>/<issue>-<slug>`, `agent/opencode/<rol>/<issue>-<slug>`, `agent/copilot/<rol>/<issue>-<slug>`.
- Commits Conventional Commits en español + trailers `Agent:`, `Model:`, `Co-Authored-By:`.
- Etiquetas: `agent:claude`, `agent:opencode`, `agent:copilot`, `human`, `area:*`, `fase:*`, `blocked`.

## 6. Plan de trabajo
| Día | Fecha | Fase | Meta |
|---|---|---|---|
| 0 | sáb 5 dic | Descubrimiento | ✅ Contexto, specs, base del repo |
| 1 | dom 6 | Fundación | Repo privado + profesor, entorno de agentes, scaffolding, Postgres/Drizzle, CI |
| 2–3 | 7–8 | Núcleo | **Digitalizar la lista**, motor de precios (tablas, m², fijos, descuentos) con pruebas, catálogo, auth |
| 4 | 9 | Web | Vistas de catálogo (incl. ajuste masivo), cotizaciones, historial y estados |
| 5 | 10 | IA | Texto libre → líneas validadas, UI de revisión, evals |
| 6 | 11 | PDF + deploy | PDF con su formato, Render, E2E — **demo de punta a punta** |
| 7 | 12 | Feedback | Prueba cronometrada con la dueña; issues de mejora |
| 8–9 | 13–14 | MCP + Telegram | Servidor MCP; bot de Telegram (si el día 6 se cumplió) |
| 10 | 15 | Cierre | Diagrama final, README, CHANGELOG, AI log, láminas, ensayo |
| 11 | mié 16 | Entrega | Teams **antes de las 5:30 PM** |

**Fuera de alcance:** facturación, inventario, pagos en línea, WhatsApp Business, voz.

## 7. Presentación (5 láminas)
1. **Antes vs. después** (1 día → < 10 min, con indicadores y su cotización real vs. la del sistema).
2. **Arquitectura original vs. final** (Rust → TS; se agrega MCP).
3. **Cómo trabajé con agentes**: Orca, roles, skills, MCP (incluida la digitalización de la lista con IA).
4. **Specs + pruebas + PRs**: PR de un agente revisado por el otro, CI en verde, regla del descuento máximo.
5. **AI Development Log** con métricas → **demo en vivo** desde el teléfono.

---

## 8. Pendientes abiertos
| ID | Pregunta | Quién | Se necesita para |
|---|---|---|---|
| P-06 | Montos del recargo por zona (Panamá Oeste, Colón, Interior) y costo de visita extra | Dueña | Día 3 (mientras, `[DEMO]`) |
| P-08 | Logo; confirmar qué datos van en el encabezado (ver `VALORES_REALES_NEGOCIO.md`, privado) | Dueña | Día 6 |
| P-09 | Cuenta de Render (gratis, con GitHub) — Jorge la está creando | Jorge | Día 6 |
| P-16 | Si la medida cae entre dos columnas/filas, ¿se toma la **siguiente mayor**? ¿Qué hacer si pasa del máximo de la tabla? | Dueña | Día 2 |
| P-17 | Explicar 2–3 cotizaciones (ejemplos concretos en `privado/`: ¿qué línea, descuento, cenefa, instalación?) → base de los **casos dorados** con la lista de diciembre | Dueña | Día 3 |
| P-18 | ¿El descuento máximo se mide sobre el precio de lista? ¿El descuento adicional de la cotización se acumula sobre el estándar hasta ese máximo? *(Resuelto 2026-12-06 por Jorge: la instalación no lleva descuento adicional. También 2026-12-06: el máximo limita solo el descuento adicional; el neto estándar se redondea half-up (BR-06.1) aunque con estándar = máximo quede por redondeo bajo lista × (1 − máximo), ver BR-10. Sigue abierto: confirmar la fórmula del tope y los porcentajes reales.)* | Dueña | Día 2 |
| P-20 | Telas Unica, Daytona, Fresno, Quebec, Rokku…: ¿a qué línea de roller de la tabla pertenece cada una? ¿O solo se usan con el precio por m²? | Dueña | Día 2 |
| P-22 | Número inicial de cotización (¿#3056?) *(la vendedora: resuelta 2026-12-13 por Jorge, pública en `src/pdf/company.json`)* | Dueña | Día 4 |
| P-23 | Toldos: ¿tienen descuento estándar o solo máximo? *(mallas: resuelto, ver D-06)* | Dueña | Día 3 |
| P-25 | Línea de m² con varias piezas: ¿el área mínima se aplica sobre la **suma** de las áreas o a **cada pieza**? (provisional: sobre la suma) | Dueña | Día 3 |

### Resueltos (histórico)
P-01 stack (D-22) · P-02 ITBMS al centavo (D-10) · P-03 cortinas de 2 paños (D-07) · P-04 toldos por tabla en metros (D-02) · P-05 cenefa por tramo de ancho (§11) · P-07 términos (D-13) · P-10 telas (lista de precios, ver P-20) · P-11 roles y Git · P-12 Claude-Mem descartado · P-13 plugins revisados · P-14 → reemplazado por P-17 · P-15 pruebas aprobadas · P-19 lista en el repo → no: queda privada (D-26) · P-21 → duplicado de P-06 · P-24 invitar al profesor → no hace falta (repo público) · P-23 (parte mallas): área mínima 4 m² (D-06).

---

## 9. Skills, plugins y MCP de desarrollo
| Skill | Uso | Configuración |
|---|---|---|
| Superpowers | Metodología: writing-plans → TDD → subagentes → code review → finishing-a-development-branch | El brainstorming ya se hizo; arrancar desde `specs/`. Orca manda sobre worktrees. |
| Impeccable | UX/UI: `init` (PRODUCT.md), `document` (DESIGN.md), `critique`, `audit`, `adapt`, `polish` | Instalada por proyecto para ambos agentes |
| Ponytail | Mínimo código; `/ponytail-review` como segundo revisor | `lite`/`full`; nunca recorta pruebas, validación ni reglas |
| Propias (6) | Ver D-31; viven en `.claude/skills/` | Verificar el día 1 que OpenCode las lea |

**Precedencia:** este archivo y `specs/` > reglas de calidad (TDD, Git, AI log) > Superpowers > Impeccable > Ponytail.
**Plugins de Claude Code desactivados en el proyecto:** stripe, frontend-design (`.claude/settings.json`).
**MCP de desarrollo:** GitHub, Postgres (solo lectura, BD local), Context7.

## 10. Calidad y pruebas
**Nada entra a `main` sin CI en verde.**
| Capa | Qué | Herramienta | Cuándo |
|---|---|---|---|
| Estática | Formato, lint, tipos estrictos | Biome + `tsc --noEmit` | Cada PR |
| Motor de precios | Búsqueda en tablas, m², fijos, descuentos estándar/adicional/tope, instalación, zona, ITBMS, redondeo | `bun test` | Cada PR |
| Casos dorados | Versión pública con el catálogo DEMO; versión real (P-17) solo local con `PRIVATE_DATA_DIR` | `bun test` | Cada PR / local |
| Propiedades | Total ≥ 0; medida mayor nunca más barata; ITBMS = 7 %; determinismo; el descuento nunca supera el máximo | fast-check | Cada PR |
| Datos del catálogo | El catálogo (DEMO en CI; real en local) cumple el esquema; tablas monótonas; muestras del real iguales al PDF | `bun test` | Cada PR / local |
| IA (simulada) | Esquema Zod, descarte de precios, faltantes marcados | `bun test` | Cada PR |
| Integración | API + PostgreSQL: congelado de precios, estados, vigencia, numeración | `bun test` + Postgres | Cada PR |
| MCP / PDF | Contrato de herramientas; PDF válido con su formato | `bun test` | Cada PR |
| E2E | Flujos críticos en teléfono y PC | Playwright | PR a `main` |
| Evals de IA | ~20 frases contra el LLM real | Script + OpenRouter | Manual |
| Seguridad | Secretos, análisis estático, dependencias, que no se filtren datos privados | gitleaks, CodeQL, Dependabot, guardia de rutas | Cada PR / semanal |

- Cobertura: motor de precios ≥ 95 %, IA y estados ≥ 85 %, global ≥ 70 %.
- Trazabilidad: cada `AC-xx` tiene una prueba con su ID en el nombre.
- Workflows: `ci.yml` (obligatorio), `e2e.yml`, `security.yml` (gitleaks + CodeQL + **guardia de datos privados**), `ai-evals.yml` (manual).
- Protección de `main` (gratis en repo público). Sin *approvals* obligatorios de GitHub: las dos revisiones van como comentarios en el PR, cada una con `Veredicto: aprobado | requiere cambios`.
- Pruebas que necesitan datos reales (casos dorados reales, validación del catálogo real) leen `PRIVATE_DATA_DIR` y **se saltan** si no está definido (en CI siempre se saltan).
- Definition of Done: spec al día → pruebas primero → CI verde → dos revisiones con veredicto aprobado → entrada en AI log → merge decidido por Jorge → CHANGELOG.

## 11. Estructura de la lista de precios real (dic. 2026) — sin valores
> Valores reales: solo en `Semestral Topicos\privado\VALORES_REALES_NEGOCIO.md` y en la lista original (privados). Aquí solo la **estructura**.

| Grupo | Modelo de precio | Política de descuento |
|---|---|---|
| Rollers: Económica, Paris, New York, Sheer Elegance Traslúcidas, Sheer Elegance Blackout, Shangri-La | Tabla ancho × alto en pulgadas (rangos distintos por línea) | Estándar + máximo por grupo |
| Rollers por volumen (12 telas) | $/m², sin instalación | [[P-18]] |
| Cortinas: Velo Liso, Blackout Elite, Velo Nube e Hilo × riel Grabber / Hotelero / Ripple Fold | Tabla en pulgadas; Ripple Fold derivado de Hotelero con recargo % | Estándar |
| Toldos: Extensible M1, Vertical Screen 5 %, Vertical Lona | Tabla en metros (salida × ancho) | Máximo [[P-23]] |
| Papel solar y esmerilado (3M, Summer Glass, Protemax, vinil) | $/m² con instalación; área mínima 1 m² | Máximo |
| Mallas de seguridad (4 tipos) | $/m² con instalación; área mínima 4 m² | Máximo (mayor en proyectos grandes) |
| Cenefas | Por tramo de ancho del roller | Estándar + máximo |
| Motores (por tipo y nº de lienzos), controles, cargador; motor y control de toldo | Fijo | Estándar + máximo |
| Perfiles / canaletas | Por metro lineal | Estándar + máximo |
| Riel dos vías, bastones | Fijo | – |
| Servicios de instalación (roller manual/motorizado, desinstalación, perfiles, cortina, toldo) | Fijo por pieza/juego | Sin descuento [[confirmar]] |

**Cotizaciones reales revisadas:** confirman montos al centavo, descuento por línea, precio único por línea "suministro e instalación", cantidades en m² para malla e ITBMS al centavo. Precios de noviembre ≠ lista de diciembre: sirven de formato, no como casos dorados.

---

## 12. Historial de cambios de decisiones
| Fecha | Antes (v1) | Ahora (v2) | Motivo |
|---|---|---|---|
| 2026-12-05 | Precio por m² para todo (R-01) | Tres modelos: tabla, m², fijo (D-02) | Lista de precios real |
| 2026-12-05 | Tablas por rango de medida fuera del MVP | **Dentro** del MVP | Son el núcleo del negocio |
| 2026-12-05 | Redondeo al dólar | Al centavo (D-09) | Cotizaciones reales |
| 2026-12-05 | Descuento global por cotización (% o monto) | Estándar automático + adicional por línea con tope (D-03, D-04) | Lista + cotizaciones reales |
| 2026-12-05 | Catálogo semilla con precios [DEMO] | Estructura real con valores [DEMO] en el repo + lista real digitalizada en privado (D-27) | Hay lista real, pero es de uso interno |
| 2026-12-05 | Repo público | Repo privado + profesor colaborador | Lista de uso interno y datos de clientes |
| 2026-12-05 | Repo privado | **Repo público con datos sensibles fuera** (`PRIVATE_DATA_DIR`) (D-26) | Proteger `main` en privado requiere GitHub Pro (beneficio ya usado); más simple |
| 2026-12-05 | Código de cotización `COT-AAAA-NNNN` | Numeración correlativa desde la de ella (D-15) | Cotizaciones reales |
| 2026-12-05 | CodeQL omitido (repo privado) | CodeQL de vuelta | Repo público |
| 2026-12-05 | Rust (arquitectura original) | TypeScript + Bun (ADR-0001) | Tiempo y dominio del stack |
| 2026-12-05 | MongoDB como opción | PostgreSQL | Datos relacionales y dinero |
| 2026-12-05 | Railway (pago) | Render gratis (D-25) | Costo cero; limitaciones aceptables para la demo |
| 2026-12-05 | Claude-Mem propuesto | Descartado | Memoria fuera del repo; costo y telemetría |
| 2026-12-06 | Descuento adicional sobre el subtotal con instalación (BR-07) | La instalación se cobra a lista, sin descuento adicional (BR-05 gana; P-18 parcial) | Decisión de Jorge en la revisión del PR #51 |
| 2026-12-06 | Estándar = máximo: el neto half-up queda bajo el máximo por redondeo (BR-10) | Se acepta: el máximo limita solo el descuento adicional; el neto estándar sigue BR-06.1 (P-18 parcial) | Decisión de Jorge en la revisión del PR #55 |
| 2026-12-06 | Solo Jorge hace los merges | Jorge decide; ejecuta él o el coordinador a su pedido, indicándolo en el mensaje del merge; dos revisiones con veredicto explícito | Ahorra clics sin ocultar quién decide ni quién ejecuta |
| 2026-12-05 | Squash merge | **Merge commit**, ramas conservadas | Squash perdía los commits por agente, sus trailers y la secuencia TDD que se evalúan |
| 2026-12-05 | Dos agentes (Claude Code, OpenCode) | Tres: + **GitHub Copilot CLI** como revisor 2 y QA de apoyo (D-30) | Jorge tiene Copilot disponible en Orca; más revisión sin costo extra |
| 2026-12-13 | Producto resuelto solo si el texto trae todas las palabras del nombre; sin coincidencia, línea bloqueada | Sin coincidencia exacta se sugieren los modelos de la categoría en un selector; una sugerencia nunca se fija sola (#90) | Prueba manual: «roller blackout» no se podía corregir |
| 2026-12-13 | Accionamiento/cenefa/dos vías solo como texto de la IA; el motor no se podía elegir (fallaba al guardar con MOTOR_REQUIRED) | Selects editables en la revisión y bloque de motor (select + control/cargador); se valida contra el catálogo del modelo antes de aprobar (#92) | Prueba manual con una línea motorizada |
| 2026-12-13 | Cotizaciones de ejemplo también en Render (PR #89, propuesto) | **No**: `db:demo-quotes` sigue solo local; Jorge crea las de prueba a mano en la app | Consumen números correlativos reales y no se pueden borrar desde la app |
| 2026-12-05 | Mallas sin área mínima definida (P-23); tablas de toldos en cm | Mallas: mínimo **4 m²**; piezas de una línea de m² suman áreas; toldos: entrada en cm y tabla guardada en cm enteros (D-06, D-11) | Respuestas de la dueña; sin float en medidas (AGENTS.md) |

## 13. Registro de la sesión de planificación (2026-12-05)
Resumen de las 31 preguntas y respuestas entre Jorge y Claude (detalle completo en `privado/CONTEXTO_v1_OBSOLETO.md`, fuera del repo porque contiene datos del negocio):
- **Negocio:** productos y modo de cobro; instalación por pieza; recargos (cenefa, motor, zona); primera visita gratis; ITBMS al final; medidas en cm; vigencia 15 días; abono no reembolsable; cotiza por espacio; datos del cliente; dictado del teclado; una usuaria con opción a más; la dueña probará la app.
- **Agentes:** Claude lo complejo, OpenCode lo básico; DeepSeek gratis; buen uso de ramas; Orca ya configurado.
- **Técnica:** sin experiencia en Rust → TypeScript + Bun + Hono; PostgreSQL en lugar de MongoDB; key de OpenRouter obtenida; Render; MCP en el producto y en desarrollo; Telegram tras el MVP.
- **Skills:** Superpowers, Impeccable, Ponytail + 6 propias; Claude-Mem descartado.
- **Calidad:** estrategia de pruebas y GitHub Actions aprobadas.
- **Datos reales:** la dueña envió 6 cotizaciones y la lista de precios de diciembre → v2 de este documento.
- **Repo:** el anterior `cotizador-decoratti` (proyecto descartado) se borra; el nuevo es **público**, con los datos sensibles fuera (`Semestral Topicos\privado\`).

## 14. Estado y pruebas manuales (2026-12-13, después de v1.0.0)
**Para retomar en un chat nuevo: leer esta sección y `docs/pruebas-manuales.md`.**
- **Producción:** <https://cotizador-decoratti.onrender.com> (plan gratis: abrir unos minutos antes). `main` en `804a7c1`; release `v1.0.0` en `6ecec16`.
- **PRs unidos después de v1.0.0** (cada uno con revisor Claude sin entorno local, regla 7b, y CI en verde):
  - #88 botón «Cerrar sesión» en el encabezado (la ruta `POST /logout` ya existía).
  - #90 sugerencias de productos cuando el texto no nombra el modelo (`partial: true` en el resolver; `buscar_producto` avisa que no se use sin confirmar).
  - #91 sin parpadeo de estilos al navegar: todas las hojas en el `<head>` del Layout (con `hx-boost` una hoja en el body llegaba tarde).
  - #92 motor, cenefa, dos vías y accesorios en la revisión de cada línea (`accessoryOptions(db)` en `src/db/catalog.ts`; casillas `acc=<lineKey>:<id>`; el bloque del motor se muestra con CSS `:has` solo con «Motorizado»).
- **Cerrado sin unir:** #89 (ejemplos en Render): ver §12.
- **Pruebas:** 440 en verde en local (`bun test`) y CI completo (check, e2e, CodeQL, secretos, datos privados) en cada PR.
- **Pruebas manuales:** las 10 cotizaciones y sus resultados están en `docs/pruebas-manuales.md`. Hechas: la 1 (guardada) y la 2 (encontró el motor faltante, arreglado en #92, falta re-probar).
- **Pendientes de verificar en Render** (necesitan sesión o la URL de la BD, que solo tiene Jorge):
  1. Que el **catálogo real** esté cargado (si los productos dicen «Demo», correr `db:seed` y `catalog:import` con la External Database URL + `?sslmode=require`, ver `docs/despliegue.md`). Indicio: 180 × 220 dio «fuera de la tabla», que en el catálogo real no pasa.
  2. Un PDF con logo, encabezado y vendedora (Denise Suárez).
- **Limitaciones conocidas:** en un borrador guardado solo se editan descuento, cliente y visitas (no accesorios); el perfil por metro no se elige en la revisión; rollers por volumen y cortinas no tienen motores en el catálogo (la revisión pide ponerlas manuales).
- **Entorno local de Jorge:** el `.env` necesita `DB_PORT=5433` (Docker publica PostgreSQL en 5433 porque 5432 está ocupado) y `PORT=3000` para la app. Tras un `git pull`, correr `bun install` (faltaba el SDK de MCP).
- **Fuera de la entrega:** #29 Telegram (sin token). Falta lo humano: #31 láminas y el ensayo.

