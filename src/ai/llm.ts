import { z } from "zod";
import { extractionSchema } from "./schema";

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };
/** Devuelve el texto (JSON) que respondió el modelo. */
export type LlmClient = (messages: ChatMessage[]) => Promise<string>;

export class AiUnavailableError extends Error {
  override name = "AiUnavailableError";
}

const TIMEOUT_MS = 20_000;
const jsonSchema = z.toJSONSchema(extractionSchema, { io: "input" });

/**
 * Cliente OpenRouter. Lee OPENROUTER_API_KEY y OPENROUTER_MODEL en cada llamada
 * (sin modelo por defecto; recomendado `deepseek/deepseek-v4.1-flash` por las evals de #23).
 * Nunca registra el texto del cliente ni la key.
 */
export function openRouterClient(fetchFn: typeof fetch = fetch): LlmClient {
  return async (messages) => {
    const key = process.env.OPENROUTER_API_KEY;
    const model = process.env.OPENROUTER_MODEL;
    if (!key || !model) throw new AiUnavailableError("Falta OPENROUTER_API_KEY u OPENROUTER_MODEL");

    const res = await fetchFn("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0,
        response_format: {
          type: "json_schema",
          json_schema: { name: "extraction", schema: jsonSchema },
        },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new AiUnavailableError(`OpenRouter respondió ${res.status}`);

    const data = (await res.json()) as { choices?: { message?: { content?: unknown } }[] };
    const content = data.choices?.[0]?.message?.content;
    if (typeof content !== "string") throw new AiUnavailableError("Respuesta sin contenido");
    return content;
  };
}
