import { describe, expect, test } from "bun:test";
import { app } from "../src/app";

describe("GET /health", () => {
  test("AC-32: responde 200 con ok: true", async () => {
    const res = await app.request("/health");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, db: "unknown" });
  });
});
