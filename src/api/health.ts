import { Hono } from "hono";
import { dbReachable } from "../db/client";

export const health = new Hono();

health.get("/health", async (c) => {
  if (!process.env.DATABASE_URL) return c.json({ ok: true, db: "unknown" });
  return c.json({ ok: true, db: (await dbReachable()) ? "up" : "down" });
});
