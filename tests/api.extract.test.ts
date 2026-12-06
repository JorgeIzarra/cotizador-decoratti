import { describe, expect, test } from "bun:test";
import { createExtract } from "../src/api/extract";
import { app } from "../src/app";
import ac23 from "./fixtures/llm/ac23-cuartos.json";

const post = (route: { request: typeof app.request }, body: unknown) =>
  route.request("/api/extract", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const resolve = async () => [];

describe("POST /api/extract", () => {
  test("AC-23: { text } → 200 { lines }", async () => {
    const route = createExtract({ llm: async () => JSON.stringify(ac23), resolve });

    const res = await post(route, { text: "3 roller blackout de 1.80 x 2.10 para los cuartos" });

    expect(res.status).toBe(200);
    const { lines } = (await res.json()) as { lines: Record<string, unknown>[] };
    expect(lines[0]).toMatchObject({ quantity: 3, widthCm: 180, heightCm: 210, room: "cuartos" });
  });

  test("AC-26: si la IA falla → 503 AI_UNAVAILABLE con mensaje para cargar a mano", async () => {
    const route = createExtract({ llm: async () => "no es JSON", resolve });

    const res = await post(route, { text: "3 roller" });

    expect(res.status).toBe(503);
    const { error } = (await res.json()) as { error: { code: string; message: string } };
    expect(error.code).toBe("AI_UNAVAILABLE");
    expect(error.message).toMatch(/manual/i);
  });

  test.each([
    [{}],
    [{ text: "" }],
    [{ text: "   " }],
    [{ text: 42 }],
    [{ text: "x".repeat(2001) }],
    ["{malformado"],
  ])("cuerpo inválido %p → 400 VALIDATION_ERROR sin llamar a la IA", async (body) => {
    let called = false;
    const route = createExtract({
      llm: async () => {
        called = true;
        return "{}";
      },
      resolve,
    });

    const res = await post(route, body);

    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("VALIDATION_ERROR");
    expect(called).toBe(false);
  });

  test("AC-26: la app monta la ruta; sin OPENROUTER_* responde AI_UNAVAILABLE sin red", async () => {
    const saved = { key: process.env.OPENROUTER_API_KEY, model: process.env.OPENROUTER_MODEL };
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.OPENROUTER_MODEL;
    try {
      const res = await post(app, { text: "3 roller" });
      expect(res.status).toBe(503);
    } finally {
      if (saved.key !== undefined) process.env.OPENROUTER_API_KEY = saved.key;
      if (saved.model !== undefined) process.env.OPENROUTER_MODEL = saved.model;
    }
  });
});
