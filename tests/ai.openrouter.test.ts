import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { AiUnavailableError, openRouterClient } from "../src/ai/llm";

const saved = { key: process.env.OPENROUTER_API_KEY, model: process.env.OPENROUTER_MODEL };
const restore = (name: string, value: string | undefined) => {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
};

beforeEach(() => {
  process.env.OPENROUTER_API_KEY = "test-key-no-real";
  process.env.OPENROUTER_MODEL = "demo/modelo-de-prueba";
});
afterEach(() => {
  restore("OPENROUTER_API_KEY", saved.key);
  restore("OPENROUTER_MODEL", saved.model);
});

/** fetch falso: guarda la petición y responde lo indicado. Nunca sale a la red. */
function fakeFetch(status: number, body: unknown) {
  const requests: { url: string; init: RequestInit }[] = [];
  const fn = async (url: string | URL | Request, init?: RequestInit) => {
    requests.push({ url: String(url), init: init ?? {} });
    return new Response(JSON.stringify(body), { status });
  };
  return { fn: fn as typeof fetch, requests };
}

const ok = { choices: [{ message: { content: '{"lines":[]}' } }] };
const messages = [{ role: "user" as const, content: "hola" }];

describe("openRouterClient", () => {
  test("AC-26: llama a OpenRouter con modelo y key del entorno, JSON estructurado y timeout", async () => {
    const { fn, requests } = fakeFetch(200, ok);

    const content = await openRouterClient(fn)(messages);

    expect(content).toBe('{"lines":[]}');
    const req = requests[0];
    expect(req?.url).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect(new Headers(req?.init.headers).get("authorization")).toBe("Bearer test-key-no-real");
    expect(req?.init.signal).toBeInstanceOf(AbortSignal);
    const body = JSON.parse(String(req?.init.body));
    expect(body.model).toBe("demo/modelo-de-prueba");
    expect(body.messages).toEqual(messages);
    expect(body.response_format.type).toBe("json_schema");
  });

  test.each([["OPENROUTER_API_KEY"], ["OPENROUTER_MODEL"]])(
    "AC-26: sin %s → AiUnavailableError sin llamar a la red",
    async (name) => {
      delete process.env[name];
      const { fn, requests } = fakeFetch(200, ok);

      await expect(openRouterClient(fn)(messages)).rejects.toBeInstanceOf(AiUnavailableError);
      expect(requests).toHaveLength(0);
    },
  );

  test("AC-26: respuesta HTTP de error → AiUnavailableError", async () => {
    const { fn } = fakeFetch(500, { error: "boom" });

    await expect(openRouterClient(fn)(messages)).rejects.toBeInstanceOf(AiUnavailableError);
  });

  test("AC-26: respuesta sin contenido → AiUnavailableError", async () => {
    const { fn } = fakeFetch(200, { choices: [] });

    await expect(openRouterClient(fn)(messages)).rejects.toBeInstanceOf(AiUnavailableError);
  });
});
