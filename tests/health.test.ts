import { describe, expect, test } from "bun:test";
import { SQL } from "bun";
import { createHealth } from "../src/api/health";
import { app } from "../src/app";
import { dbReachable } from "../src/db/client";

const reachable = await dbReachable();

/** Ejecuta fn con DATABASE_URL fijada (o borrada) y la restaura al final. */
async function withDatabaseUrl<T>(url: string | undefined, fn: () => T | Promise<T>): Promise<T> {
  const saved = process.env.DATABASE_URL;
  if (url === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = url;
  try {
    return await fn();
  } finally {
    if (saved === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = saved;
  }
}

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

  test("AC-32: db = down cuando la BD no responde", async () => {
    // Puerto 1: nadie escucha, la conexión se rechaza de inmediato.
    const closed = new SQL({ url: "postgres://x:x@127.0.0.1:1/x", connectionTimeout: 2 });
    const route = createHealth(() => dbReachable(closed));

    const res = await withDatabaseUrl("postgres://x:x@127.0.0.1:1/x", () =>
      route.request("/health"),
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, db: "down" });
  });

  test("AC-32: db = unknown sin DATABASE_URL", async () => {
    const res = await withDatabaseUrl(undefined, () => app.request("/health"));

    expect(await res.json()).toEqual({ ok: true, db: "unknown" });
  });
});
