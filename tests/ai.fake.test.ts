import { describe, expect, test } from "bun:test";
import { demoResolver, fakeLlm } from "../src/ai/fake";
import { assertLlmMode } from "../src/app";
import { catalogId } from "../src/db/catalog";

describe("LLM_MODE=fake", () => {
  test("no arranca en producción: falla con un error claro", () => {
    expect(() => assertLlmMode({ NODE_ENV: "production", LLM_MODE: "fake" })).toThrow(
      /LLM_MODE=fake no está permitido en producción/,
    );
    expect(() => assertLlmMode({ RENDER: "1", LLM_MODE: "fake" })).toThrow(
      /LLM_MODE=fake no está permitido en producción/,
    );
  });

  test("se permite fuera de producción o sin el modo fake", () => {
    expect(() => assertLlmMode({ NODE_ENV: "test", LLM_MODE: "fake" })).not.toThrow();
    expect(() => assertLlmMode({ NODE_ENV: "production" })).not.toThrow();
    expect(() => assertLlmMode({ NODE_ENV: "production", LLM_MODE: "real" })).not.toThrow();
  });
});

describe("fake LLM y resolver [DEMO]", () => {
  test("fakeLlm devuelve la línea roller fija de 127 × 152 cm", async () => {
    const { lines } = JSON.parse(await fakeLlm([])) as { lines: unknown[] };

    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      room: "Sala",
      productQuery: "Roller Línea Demo",
      category: "roller",
      productId: null,
      quantity: 1,
      widthCm: 127,
      heightCm: 152,
      motorized: false,
    });
  });

  test("demoResolver resuelve el roller DEMO con el id de db:seed y respeta la categoría", async () => {
    expect(await demoResolver("Roller Línea Demo", "roller")).toContainEqual({
      id: catalogId("roller-demo"),
      name: "Roller Línea Demo",
      category: "roller",
    });
    // Otra categoría: solo sugerencias de esa categoría, nunca una coincidencia exacta.
    const other = await demoResolver("Roller Línea Demo", "curtain");
    expect(other.length).toBeGreaterThan(0);
    expect(other.every((p) => p.partial && p.category === "curtain")).toBe(true);
    expect(await demoResolver("no existe", null)).toEqual([]);
  });
});
