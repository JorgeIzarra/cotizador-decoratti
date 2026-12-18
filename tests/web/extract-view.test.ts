import { describe, expect, test } from "bun:test";
import { serializeSigned } from "hono/utils/cookie";
import { inMemoryResolver } from "../../src/ai/catalog";
import type { LlmClient } from "../../src/ai/llm";
import type { AuthDeps, AuthUser } from "../../src/api/auth";
import { createApp } from "../../src/app";
import { createExtractView } from "../../src/web/extract-view";
import ac23 from "../fixtures/llm/ac23-cuartos.json";
import ac24 from "../fixtures/llm/ac24-sin-medidas.json";

// Nunca se llama a OpenRouter: el LLM es una función falsa.
const resolve = async () => [];
const view = (llm: LlmClient) => createExtractView({ llm, resolve });
const fixed = (json: unknown) => view(async () => JSON.stringify(json));

const form = (fields: [string, string][]) => {
  const body = new URLSearchParams();
  for (const [k, v] of fields) body.append(k, v);
  return { method: "POST", body } as const;
};
const extract = (route: ReturnType<typeof view>, text: string) =>
  route.request("/quotes/new/extract", form([["text", text]]));

const line = (o: Partial<Record<string, string>> = {}) =>
  Object.entries({
    room: "",
    productQuery: "roller blackout",
    category: "roller",
    productId: "",
    fabric: "",
    quantity: "1",
    widthCm: "180",
    heightCm: "210",
    notes: "",
    extra: "{}",
    // Los selects siempre se envían; "" = formulario anterior (vale `extra`).
    lineKey: "",
    motorized: "",
    valance: "",
    twoWay: "",
    motorId: "",
    ...o,
  }) as [string, string][];

const inputTag = (html: string, name: string) =>
  html.match(new RegExp(`<input[^>]*name="${name}"[^>]*>`))?.[0] ?? "";
/** Valor de la opción seleccionada del primer select `name`. */
const selected = (html: string, name: string) =>
  html
    .match(new RegExp(`<select[^>]*name="${name}"[^>]*>[^]*?</select>`))?.[0]
    ?.match(/<option value="([^"]*)" selected/)?.[1];

describe("UI de extracción", () => {
  test("AC-34: el texto se convierte en líneas editables con medidas en cm", async () => {
    const res = await extract(fixed(ac23), "3 roller blackout de 1.80 x 2.10 para los cuartos");

    expect(res.status).toBe(200);
    const html = await res.text();
    expect(inputTag(html, "quantity")).toContain('value="3"');
    expect(inputTag(html, "widthCm")).toContain('value="180"');
    expect(inputTag(html, "heightCm")).toContain('value="210"');
    expect(inputTag(html, "room")).toContain('value="cuartos"');
    expect(html).toContain("cm");
    // Producto sin coincidencia única → uncertain en productId, visible en el campo del producto.
    expect(html).toContain("Sin coincidencia en el catálogo.");
    expect(html).toContain("flag-uncertain");
  });

  test("AC-24: los campos missing quedan marcados con su motivo", async () => {
    const html = await (await extract(fixed(ac24), "una cortina bonita para la sala")).text();

    for (const field of ["widthCm", "heightCm"]) {
      expect(inputTag(html, field)).toContain('aria-invalid="true"');
      expect(inputTag(html, field)).toContain(`aria-describedby="`);
    }
    expect(inputTag(html, "quantity")).not.toContain("aria-invalid");
    expect(html).toContain("No mencionó el ancho");
    expect(html).toContain("flag-missing");
  });

  test("AC-26: si la IA falla, error claro (200 para que htmx lo muestre) y línea vacía para carga manual", async () => {
    const res = await extract(
      view(async () => "no es JSON"),
      "3 roller",
    );

    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('role="alert"');
    expect(html).toMatch(/a mano|manual/i);
    expect(inputTag(html, "productQuery")).toContain('value=""');
  });

  test("AC-34: texto vacío o de más de 2000 caracteres → aviso sin llamar a la IA", async () => {
    let called = false;
    const route = view(async () => {
      called = true;
      return "{}";
    });

    for (const text of ["   ", "x".repeat(2001)]) {
      const res = await extract(route, text);
      expect(res.status).toBe(200);
      expect(await res.text()).toContain('role="alert"');
    }
    expect(called).toBe(false);
  });

  test("AC-34: el texto del LLM se escapa (nunca HTML crudo)", async () => {
    const evil = structuredClone(ac23);
    evil.lines[0] = { ...ac23.lines[0], productQuery: '<script>alert("x")</script>' } as never;

    const html = await (await extract(fixed(evil), "roller")).text();

    expect(html).not.toContain("<script>alert");
    expect(html).toContain("&lt;script&gt;");
  });

  test("AC-34: agregar línea devuelve una línea vacía", async () => {
    const res = await fixed(ac23).request("/quotes/new/line");

    expect(res.status).toBe(200);
    expect(inputTag(await res.text(), "productQuery")).toContain('value=""');
  });

  test("AC-34: aprobar líneas completas las confirma", async () => {
    const res = await fixed(ac23).request(
      "/quotes/new/review",
      form([...line({ room: "sala", fabric: "Blackout DEMO" }), ...line({ quantity: "2" })]),
    );

    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("2 líneas aprobadas");
    expect(html).toContain("Tela: Blackout DEMO"); // BR-14: la dueña ve la tela antes de guardar
    expect(html).toContain("180 × 210 cm");
    expect(html).not.toContain('name="productQuery"');
    // Guardar el borrador (#20): cliente + líneas aprobadas en un hidden que el servidor revalida.
    expect(html).toContain('hx-post="/quotes/new/save"');
    expect(html).toContain('name="customerName"');
    expect(inputTag(html, "lines")).toContain("roller blackout");
  });

  test("AC-34: aprobar con datos faltantes devuelve el formulario marcado y conserva lo escrito", async () => {
    const res = await fixed(ac23).request(
      "/quotes/new/review",
      form(line({ room: "cocina", productQuery: " ", widthCm: "", heightCm: "0" })),
    );

    const html = await res.text();
    expect(html).not.toContain("líneas aprobadas");
    for (const field of ["productQuery", "widthCm", "heightCm"])
      expect(inputTag(html, field)).toContain('aria-invalid="true"');
    expect(inputTag(html, "quantity")).not.toContain("aria-invalid");
    expect(inputTag(html, "room")).toContain('value="cocina"');
  });

  test("AC-34: los extras se leen con su nombre (auditoría UX P2-4)", async () => {
    const extra = (o: object) =>
      review(fixed(ac23), line({ widthCm: "", extra: JSON.stringify(o) }));

    const manual = await extra({ motorized: false, rail: "ripple_fold", valance: true });
    expect(selected(manual, "motorized")).toBe("no");
    expect(manual).toContain("Riel: ripple fold");
    expect(selected(manual, "valance")).toBe("si");
    const motor = await extra({ motorized: true, motorHint: "Somfy" });
    expect(selected(motor, "motorized")).toBe("si");
    expect(motor).toContain("Motor pedido: Somfy");
  });

  test("AC-34: aprobar sin líneas → aviso", async () => {
    const html = await (await fixed(ac23).request("/quotes/new/review", form([]))).text();

    expect(html).toContain('role="alert"');
  });
});

const hidden = (html: string, name: string) =>
  (inputTag(html, name).match(/value="([^"]*)"/)?.[1] ?? "").replaceAll("&quot;", '"');
const review = async (route: ReturnType<typeof view>, fields: [string, string][]) =>
  (await route.request("/quotes/new/review", form(fields))).text();

describe("UI de extracción: revisión (PR #50)", () => {
  test("AC-24: los flags de la IA se conservan tras un aprobar fallido", async () => {
    const route = fixed(ac23);
    const flags = hidden(await (await extract(route, "3 roller")).text(), "flags");
    expect(flags).toContain("productId");

    const html = await review(route, [...line({ widthCm: "" }), ["flags", flags]]);

    expect(html).toContain("Sin coincidencia en el catálogo.");
    expect(html).toContain("flag-uncertain");
    expect(inputTag(html, "widthCm")).toContain('aria-invalid="true"');
    // Los flags siguen viajando en el formulario re-renderizado.
    expect(hidden(html, "flags")).toContain("Sin coincidencia en el catálogo.");
  });

  test("AC-24: un flag missing de la IA desaparece cuando se completa el campo", async () => {
    const route = fixed(ac24);
    const flags = hidden(await (await extract(route, "una cortina")).text(), "flags");

    const html = await review(route, [...line({ heightCm: "" }), ["flags", flags]]);

    expect(html).not.toContain("No mencionó el ancho");
    expect(inputTag(html, "widthCm")).not.toContain("aria-invalid");
  });

  test("AC-34: flags o extra manipulados se descartan sin romper la aprobación", async () => {
    const html = await review(fixed(ac23), [
      ...line({ extra: '{"priceCents":1,"rail":"nope"' }),
      ["flags", "no es JSON"],
    ]);

    expect(html).toContain("1 línea aprobada");
    expect(html).not.toContain("priceCents");
  });

  test.each([["abc"], ["1.5"], ["0"], ["-2"], ["100001"]])(
    "AC-34: medida inválida %p → campo marcado",
    async (v) => {
      const html = await review(fixed(ac23), line({ widthCm: v }));
      expect(inputTag(html, "widthCm")).toContain('aria-invalid="true"');
    },
  );

  test("AC-34: categoría fuera de la lista se ignora", async () => {
    const html = await review(fixed(ac23), line({ category: "<b>x</b>" }));
    expect(html).toContain("1 línea aprobada");
    expect(html).not.toContain("<b>x");
  });

  test("AC-34: textos demasiado largos se marcan", async () => {
    const html = await review(fixed(ac23), line({ notes: "n".repeat(501) }));
    expect(inputTag(html, "notes")).toContain('aria-invalid="true"');
  });

  test("AC-34: más de 50 líneas → aviso y solo 50 líneas de vuelta", async () => {
    const fields = Array.from({ length: 51 }, () => line()).flat();
    const html = await review(fixed(ac23), fields);
    expect(html).toContain("50");
    expect(html).toContain('role="alert"');
    expect(html).not.toContain("líneas aprobadas");
    expect(html.match(/name="productQuery"/g)?.length).toBe(50);
  });

  test("AC-34: cambiar el producto limpia el productId oculto", async () => {
    const html = await (await extract(fixed(ac23), "3 roller")).text();
    expect(inputTag(html, "productQuery")).toMatch(/oninput="[^"]*productId[^"]*"/);
  });

  test("AC-26: un error inesperado también deja la carga manual (no 500)", async () => {
    const route = createExtractView({
      llm: async () => JSON.stringify(ac23),
      resolve: async () => {
        throw new Error("BD caída");
      },
    });

    const res = await extract(route, "3 roller");

    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('role="alert"');
    expect(inputTag(html, "productQuery")).toContain('value=""');
    expect(html).not.toContain("BD caída");
  });

  test("AC-34: el select de categoría anuncia su flag", async () => {
    const json = structuredClone(ac23);
    json.lines[0] = {
      ...ac23.lines[0],
      flags: [{ field: "category", kind: "uncertain", reason: "Dudosa" }],
    } as never;
    const html = await (await extract(fixed(json), "roller")).text();
    const select = html.match(/<select[^>]*name="category"[^>]*>/)?.[0] ?? "";
    expect(select).toContain("aria-describedby=");
  });

  test("AC-34: líneas numeradas y botones Quitar distinguibles", async () => {
    const route = fixed(ac23);
    const html = await review(route, [...line({ widthCm: "" }), ...line({ widthCm: "" })]);
    expect(html).toContain("Línea 1");
    expect(html).toContain("Línea 2");
    expect(html).toContain('aria-label="Quitar línea 2"');

    const added = await (await route.request("/quotes/new/line?n=3")).text();
    expect(added).toContain("Línea 3");
  });
});

describe("UI de extracción en la app", () => {
  const SECRET = "test-only-session-secret-0123456789";
  const USER: AuthUser = { id: crypto.randomUUID(), name: "Staff DEMO", role: "staff" };
  const fakeDb = {
    select: () => ({
      from: () => ({
        where: async () => [
          { ...USER, active: true, mustChangePassword: false, sessionVersion: 0 },
        ],
      }),
    }),
  } as unknown as AuthDeps["db"];
  const app = createApp({ db: fakeDb, secret: SECRET, secure: false });

  test("AC-34: /quotes/new muestra el formulario del pedido", async () => {
    const cookie = (
      await serializeSigned("session", `${USER.id}.${Date.now() + 60_000}`, SECRET)
    ).split(";")[0];
    const html = await (
      await app.request("/quotes/new", { headers: { Cookie: cookie ?? "" } })
    ).text();

    expect(html).toMatch(/<textarea[^>]*name="text"/);
    expect(html).toContain('hx-post="/quotes/new/extract"');
    expect(html).toContain('maxlength="2000"');
    expect(html).toContain("hx-indicator=");
    expect(html).toContain("Interpretando");
    // P2-2: la vista baja a las líneas propuestas al llegar.
    expect(html).toContain('hx-swap="innerHTML show:#review:top"');
    // Revisión #76: el estado ocupado se anuncia desde una región presente desde la carga.
    const status = html.match(/<p[^>]*role="status"[^>]*>[\s\S]*?<\/p>/)?.[0] ?? "";
    expect(status).toContain("Interpretando…");
    const statusId = status.match(/id="([^"]+)"/)?.[1] ?? "";
    expect(html).toMatch(new RegExp(`hx-indicator="[^"]*#${statusId}`));
  });

  test("AC-34: extraer sin sesión redirige a /login", async () => {
    const res = await app.request("/quotes/new/extract", {
      ...form([["text", "3 roller"]]),
      headers: { Origin: "http://localhost" },
    });

    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/login");
  });
});

describe("UI de extracción: selector de producto ambiguo (#53)", () => {
  // Catálogo [DEMO] en memoria: dos velos coinciden con la misma consulta.
  const veloResolver = inMemoryResolver([
    { id: "p-hotelero", name: "Velo Demo – Hotelero", category: "curtain" },
    { id: "p-ripple", name: "Velo Demo – Ripple Fold", category: "curtain" },
  ]);
  const velo = { ...ac24.lines[0], productQuery: "velo demo hotelero o ripple fold" };
  const route = createExtractView({
    llm: async () => JSON.stringify({ lines: [velo] }),
    resolve: veloResolver,
  });
  const ambiguousFlag = JSON.stringify([
    { field: "productId", kind: "uncertain", reason: "Varios productos coinciden." },
  ]);
  const veloLine = (o: Partial<Record<string, string>> = {}) =>
    line({ productQuery: velo.productQuery, category: "curtain", flags: ambiguousFlag, ...o });

  test("AC-34: línea con varios candidatos → select con label y un solo productId", async () => {
    const html = await (await extract(route, "velo demo")).text();

    const select = html.match(/<select[^>]*name="productId"[^>]*>[\s\S]*?<\/select>/)?.[0] ?? "";
    const id = select.match(/id="([^"]+)"/)?.[1];
    expect(html).toContain(`<label for="${id}">`);
    expect(select).toContain('<option value="">');
    expect(select).toContain('value="p-hotelero"');
    expect(select).toContain("Velo Demo – Ripple Fold");
    expect(html.match(/name="productId"/g)?.length).toBe(1);
  });

  test("AC-34: elegir un candidato fija el productId y quita el flag uncertain de producto", async () => {
    // Falta el ancho: el formulario vuelve y debe recordar la elección, ya sin el flag.
    const html = await review(route, veloLine({ productId: "p-ripple", widthCm: "" }));

    expect(html).toMatch(/<option[^>]*value="p-ripple"[^>]*selected/);
    expect(html).not.toContain("Varios productos coinciden.");
    expect(hidden(html, "flags")).not.toContain("productId");

    const approved = await review(route, veloLine({ productId: "p-ripple" }));
    expect(inputTag(approved, "lines")).toContain("p-ripple");
  });

  test("AC-34: aprobar sin elegir el modelo devuelve el formulario con el selector marcado", async () => {
    const html = await review(route, veloLine({ productId: "" }));

    expect(html).not.toContain("línea aprobada");
    expect(html).toContain('role="alert"');
    expect(html).toContain("Elige uno de los 2 modelos.");
    expect(html).toMatch(/<select[^>]*name="productId"/);
  });

  test("AC-34: un productId que no es candidato se descarta (nunca se confía en el cliente)", async () => {
    const html = await review(route, veloLine({ productId: "p-ajeno", widthCm: "" }));
    expect(html).toContain("Varios productos coinciden.");
    const select = html.match(/<select[^>]*name="productId"[\s\S]*?<\/select>/)?.[0] ?? "";
    expect(select).toContain("p-hotelero");
    expect(select).not.toContain("selected");

    const approved = await review(route, veloLine({ productId: "p-ajeno" }));
    expect(inputTag(approved, "lines")).not.toContain("p-ajeno");
  });

  test("AC-34: sin flag de la IA (los flags vienen del cliente) un productId ajeno también se descarta", async () => {
    const approved = await review(route, veloLine({ productId: "p-ajeno", flags: "[]" }));
    expect(inputTag(approved, "lines")).not.toContain("p-ajeno");
  });

  test("AC-34: elegir el modelo sin categoría toma la categoría del producto elegido", async () => {
    const approved = await review(route, veloLine({ productId: "p-ripple", category: "" }));
    expect(hidden(approved, "lines")).toContain('"category":"curtain"');
  });

  test("AC-34: el select sin modelo elegido se anuncia como inválido", async () => {
    const html = await review(route, veloLine({ productId: "" }));
    const select = html.match(/<select[^>]*name="productId"[^>]*>/)?.[0] ?? "";
    expect(select).toContain('aria-invalid="true"');
  });

  test("AC-34: la ambigüedad marca el modelo, no el producto (auditoría UX P1-2)", async () => {
    const html = await review(route, veloLine({ productId: "" }));
    const select = html.match(/<select[^>]*name="productId"[^>]*>/)?.[0] ?? "";
    const flagId = select.match(/aria-describedby="([^"]+)"/)?.[1];

    expect(flagId).toBeTruthy();
    expect(html).toMatch(
      new RegExp(`<p class="flag" id="${flagId}">[\\s\\S]*?Elige uno de los 2 modelos`),
    );
    expect(inputTag(html, "productQuery")).not.toContain("aria-invalid");
    expect(inputTag(html, "productQuery")).not.toContain("aria-describedby");
  });
});

describe("UI de extracción: accionamiento y accesorios", () => {
  // Catálogo [DEMO] en memoria: solo nombres, sin precios.
  const products = inMemoryResolver([
    { id: "p-roller", name: "Roller Línea Demo", category: "roller" },
    { id: "p-volumen", name: "Roller por volumen Demo", category: "roller_volume" },
  ]);
  const MOTOR = crypto.randomUUID();
  const CONTROL = crypto.randomUUID();
  const accessories = async (category: string) =>
    category === "roller"
      ? ([
          { id: MOTOR, name: "Motor Demo", kind: "motor", pricing: "fixed" },
          { id: CONTROL, name: "Control Demo", kind: "control", pricing: "fixed" },
          {
            id: crypto.randomUUID(),
            name: "Cenefa Demo",
            kind: "valance",
            pricing: "tier_by_width",
          },
        ] as const)
      : [];
  const route = createExtractView({
    llm: async () => "{}",
    resolve: products,
    accessories: async (c) => [...(await accessories(c))],
  });
  const roller = (o: Partial<Record<string, string>> = {}) =>
    line({ productQuery: "roller linea demo", lineKey: "l0000000a", ...o });

  const refresh = async (fields: [string, string][], key = "l0000000a") =>
    (await route.request("/quotes/new/line/refresh", form([...fields, ["refresh", key]]))).text();

  test("al elegir «Motorizado» la tarjeta se actualiza sola con el motor del modelo", async () => {
    const html = await refresh(roller({ motorized: "si" }));

    expect(html).toContain("<legend>Línea 1</legend>");
    expect(html).toContain(`<option value="${MOTOR}">Motor Demo</option>`);
    expect(selected(html, "motorized")).toBe("si");
    expect(html).toContain("Es motorizada: elige el motor.");
    expect(html).not.toContain("Líneas propuestas"); // solo la tarjeta, no el formulario
  });

  test("refresh: devuelve solo la línea pedida, con su número", async () => {
    const html = await refresh(
      [...roller({ lineKey: "l0000000a" }), ...roller({ lineKey: "l0000000b", motorized: "si" })],
      "l0000000b",
    );
    expect(html).toContain("<legend>Línea 2</legend>");
    expect(html.match(/<fieldset class="line-card"/g)).toHaveLength(1);
    expect(html).toContain('id="l0000000b-motorId"');
  });

  test("refresh: lo que no cambia queda con hx-preserve (no pisa lo escrito); aprobar no lo usa", async () => {
    const html = await refresh(roller({ room: "sala" }));
    expect(inputTag(html, "room")).toContain("hx-preserve");
    expect(inputTag(html, "widthCm")).toContain("hx-preserve");
    expect(inputTag(html, "productQuery")).not.toContain("hx-preserve");
    expect(html).toContain('hx-sync="this:replace"');
    expect(inputTag(await review(route, roller({ widthCm: "" })), "room")).not.toContain(
      "hx-preserve",
    );
  });

  test("refresh: conserva el número que muestra la tarjeta", async () => {
    const html = await refresh([...roller(), ["n", "3"]]);
    expect(html).toContain("<legend>Línea 3</legend>");
  });

  test("refresh: una línea desconocida no cambia nada (204)", async () => {
    const res = await route.request(
      "/quotes/new/line/refresh",
      form([...roller(), ["refresh", "l0000000f"]]),
    );
    expect(res.status).toBe(204);
  });

  test("refresh sin modelo: avisa que hay que elegirlo para ver motores", async () => {
    const html = await refresh(roller({ productQuery: "nada parecido", motorized: "si" }));
    expect(html).toContain("Elige el modelo del catálogo para ver sus motores.");
  });

  test("extract: la IA sin categoría igual carga los motores del modelo", async () => {
    const llm = async () =>
      JSON.stringify({
        lines: [
          {
            room: null,
            productQuery: "roller linea demo",
            category: null,
            fabric: null,
            quantity: 1,
            widthCm: 180,
            heightCm: 200,
            rail: null,
            motorized: true,
            valance: null,
            twoWay: null,
            notes: null,
            flags: [],
          },
        ],
      });
    const r = createExtractView({
      llm,
      resolve: products,
      accessories: async (c) => [...(await accessories(c))],
    });
    const html = await (await extract(r, "1 roller motorizado")).text();
    expect(html).toContain(`<option value="${MOTOR}">Motor Demo</option>`);
    expect(selected(html, "category")).toBe("roller");
  });

  describe("medida fuera de la tabla (motor de precios)", () => {
    const seen: unknown[] = [];
    const priced = createExtractView({
      llm: async () => "{}",
      resolve: products,
      accessories: async (c) => [...(await accessories(c))],
      checkLines: async (lines) => {
        seen.push(...lines);
        return lines.map((l) => (l && l.widthCm > 250 ? "MEASURE_OUT_OF_RANGE" : null));
      },
    });

    test("aprobar: no aprueba y marca ancho y alto en rojo", async () => {
      const html = await review(priced, roller({ widthCm: "300", heightCm: "200" }));
      expect(html).not.toContain("línea aprobada");
      expect(html).toContain("Fuera de la tabla de precios de este modelo.");
      expect(inputTag(html, "widthCm")).toContain('aria-invalid="true"');
      expect(inputTag(html, "heightCm")).toContain('aria-invalid="true"');
    });

    test("aprobar: con cenefa, el aviso la menciona; dentro de la tabla se aprueba", async () => {
      const html = await review(priced, roller({ widthCm: "300", valance: "si" }));
      expect(html).toContain("de este modelo o de su cenefa.");
      expect(await review(priced, roller({ widthCm: "180" }))).toContain("1 línea aprobada");
    });

    test("al escribir la medida la tarjeta ya avisa (refresh)", async () => {
      const html = await (
        await priced.request(
          "/quotes/new/line/refresh",
          form([...roller({ widthCm: "300" }), ["refresh", "l0000000a"]]),
        )
      ).text();
      expect(html).toContain("Fuera de la tabla de precios de este modelo.");
      expect(html).toContain("flag-missing");
    });

    test("ancho sobre 2000 cm no se aprueba (mismo tope que al guardar)", async () => {
      const html = await review(priced, roller({ widthCm: "2001" }));
      expect(html).toContain("Debe ser un número entero entre 1 y 2000.");
    });

    test("refresh motorizada sin motor: el aviso sale una vez (sin el del motor de precios)", async () => {
      const prices = createExtractView({
        llm: async () => "{}",
        resolve: products,
        accessories: async (c) => [...(await accessories(c))],
        checkLines: async (lines) => lines.map((l) => (l ? "MOTOR_REQUIRED" : null)),
      });
      const html = await (
        await prices.request(
          "/quotes/new/line/refresh",
          form([...roller({ motorized: "si" }), ["refresh", "l0000000a"]]),
        )
      ).text();
      expect(html.split("Es motorizada: elige el motor.")).toHaveLength(2);
    });

    test("al motor le llega la línea con motor y accesorios; sin modelo, null", async () => {
      seen.length = 0;
      await review(priced, [
        ...roller({ motorized: "si", motorId: MOTOR }),
        ["acc", `l0000000a:${CONTROL}`],
        ...line({ productQuery: "nada", lineKey: "l0000000b" }),
      ]);
      expect(seen[0]).toEqual({
        productId: "p-roller",
        quantity: 1,
        widthCm: 180,
        heightCm: 210,
        motorized: true,
        accessoryIds: [MOTOR, CONTROL],
      });
      expect(seen[1]).toBeNull();
    });

    test("si el chequeo falla, no frena la aprobación (guardar vuelve a calcular)", async () => {
      const broken = createExtractView({
        llm: async () => "{}",
        resolve: products,
        checkLines: async () => {
          throw new Error("BD caída");
        },
      });
      expect(await review(broken, roller())).toContain("1 línea aprobada");
    });
  });

  test("«Editar líneas» devuelve lo aprobado a las tarjetas, con motor y accesorios", async () => {
    const approved = await review(route, [
      ...roller({ room: "sala", motorized: "si", motorId: MOTOR }),
      ["acc", `l0000000a:${CONTROL}`],
    ]);
    expect(approved).toContain("Editar líneas");
    const html = await (
      await route.request("/quotes/new/edit", form([["lines", hidden(approved, "lines")]]))
    ).text();
    expect(html).toContain("Líneas propuestas");
    expect(inputTag(html, "room")).toContain('value="sala"');
    expect(selected(html, "motorized")).toBe("si");
    expect(selected(html, "motorId")).toBe(MOTOR);
    expect(html).toMatch(new RegExp(`value="l[0-9a-f]{8}:${CONTROL}"[^>]*checked`));
  });

  test("«Editar líneas» con un hidden manipulado: aviso y línea vacía", async () => {
    const html = await (
      await route.request("/quotes/new/edit", form([["lines", '[{"x":1}]']]))
    ).text();
    expect(html).toContain("No se pudieron recuperar las líneas.");
  });

  test("motorizada sin motor: pide el motor en su select y ofrece lo del modelo", async () => {
    const html = await review(route, roller({ motorized: "si" }));

    expect(html).not.toContain("líneas aprobadas");
    expect(html).toContain("Es motorizada: elige el motor.");
    expect(html).toMatch(/<select[^>]*name="motorId"[^>]*aria-invalid="true"/);
    expect(html).toContain(`<option value="${MOTOR}">Motor Demo</option>`);
    expect(html).toContain(`value="l0000000a:${CONTROL}"`); // control: casilla del bloque del motor
    expect(html).not.toContain("Cenefa Demo</span>"); // la cenefa va por su select, no como casilla
    expect(selected(html, "valance")).toBe("no");
  });

  test("eligiendo el motor se aprueba y motor + control viajan a guardar", async () => {
    const html = await review(route, [
      ...roller({ motorized: "si", motorId: MOTOR }),
      ["acc", `l0000000a:${CONTROL}`],
    ]);

    expect(html).toContain("1 línea aprobada");
    expect(html).toContain("Motorizado");
    expect(html).toContain("Motor Demo, Control Demo");
    const lines = JSON.parse(hidden(html, "lines"));
    expect(lines[0].motorized).toBe(true);
    expect(lines[0].accessoryIds).toEqual([MOTOR, CONTROL]);
  });

  test("un motor que no es del modelo se descarta; en manual no se cobra motor ni control", async () => {
    const forged = await review(route, roller({ motorized: "si", motorId: crypto.randomUUID() }));
    expect(forged).toContain("Es motorizada: elige el motor.");

    const manual = await review(route, [
      ...roller({ motorized: "no", motorId: MOTOR }),
      ["acc", `l0000000a:${CONTROL}`],
      ["acc", `l0000000a:${crypto.randomUUID()}`],
    ]);
    const [l] = JSON.parse(hidden(manual, "lines"));
    expect(l.motorized).toBe(false);
    expect(l.accessoryIds).toEqual([]);
  });

  test("dos líneas: lo elegido no se cruza aunque solo la segunda sea motorizada", async () => {
    const html = await review(route, [
      ...roller({ lineKey: "l0000000a" }),
      ...roller({ lineKey: "l0000000b", motorized: "si", motorId: MOTOR }),
      ["acc", `l0000000b:${CONTROL}`],
    ]);

    const lines = JSON.parse(hidden(html, "lines"));
    expect(lines.map((l: { motorized: boolean }) => l.motorized)).toEqual([false, true]);
    expect(lines.map((l: { accessoryIds: string[] }) => l.accessoryIds)).toEqual([
      [],
      [MOTOR, CONTROL],
    ]);
  });

  test("motorizada en un modelo sin motores en el catálogo: pide ponerla manual", async () => {
    const html = await review(
      route,
      line({ productQuery: "roller por volumen demo", category: "roller_volume", motorized: "si" }),
    );
    expect(html).toContain("Este modelo no tiene motores en el catálogo; ponlo manual.");
    expect(selected(html, "motorized")).toBe("si");
  });

  test("cenefa en un modelo que no la lleva: se marca", async () => {
    const html = await review(
      route,
      line({ productQuery: "roller por volumen demo", category: "roller_volume", valance: "si" }),
    );
    expect(html).toContain("Este modelo no lleva cenefa en el catálogo.");
  });
});
