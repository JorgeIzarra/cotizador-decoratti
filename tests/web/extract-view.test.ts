import { describe, expect, test } from "bun:test";
import { serializeSigned } from "hono/utils/cookie";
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
    ...o,
  }) as [string, string][];

const inputTag = (html: string, name: string) =>
  html.match(new RegExp(`<input[^>]*name="${name}"[^>]*>`))?.[0] ?? "";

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
      form([...line({ room: "sala" }), ...line({ quantity: "2" })]),
    );

    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("2 líneas aprobadas");
    expect(html).toContain("180 × 210 cm");
    expect(html).not.toContain("<input");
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

  test("AC-34: aprobar sin líneas → aviso", async () => {
    const html = await (await fixed(ac23).request("/quotes/new/review", form([]))).text();

    expect(html).toContain('role="alert"');
  });
});

describe("UI de extracción en la app", () => {
  const SECRET = "test-only-session-secret-0123456789";
  const USER: AuthUser = { id: crypto.randomUUID(), name: "Staff DEMO", role: "staff" };
  const fakeDb = {
    select: () => ({ from: () => ({ where: async () => [USER] }) }),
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
