import { Hono } from "hono";
import { dbReachable } from "../db/client";

/** El chequeo de BD es inyectable para poder probar el caso `down`. */
export function createHealth(ping: () => Promise<boolean> = () => dbReachable()) {
  const route = new Hono();
  route.get("/health", async (c) => {
    if (!process.env.DATABASE_URL) return c.json({ ok: true, db: "unknown" });
    return c.json({ ok: true, db: (await ping()) ? "up" : "down" });
  });
  return route;
}

export const health = createHealth();
