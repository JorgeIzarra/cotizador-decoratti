import { describe, expect, test } from "bun:test";
import { app } from "../src/app";
import { dbReachable } from "../src/db/client";

const reachable = await dbReachable();

describe("GET /health", () => {
  test("AC-32: responde 200 con ok: true", async () => {
    const res = await app.request("/health");

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true });
  });

  test.skipIf(!reachable)("AC-32: db = up cuando la BD responde", async () => {
    const res = await app.request("/health");

    expect(await res.json()).toEqual({ ok: true, db: "up" });
  });

  test("AC-32: db = unknown sin DATABASE_URL", async () => {
    const url = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;
    try {
      const res = await app.request("/health");
      expect(await res.json()).toEqual({ ok: true, db: "unknown" });
    } finally {
      if (url !== undefined) process.env.DATABASE_URL = url;
    }
  });
});
