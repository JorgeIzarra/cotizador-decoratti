import { type Context, Hono } from "hono";
import { z } from "zod";
import type { db as defaultDb } from "../db/client";
import {
  changeStatus,
  createQuote,
  getQuote,
  listQuotes,
  MAX_LIST,
  QuoteError,
  requote,
  statusSchema,
  updateQuote,
} from "../db/quotes";
import { todayInPanama } from "../domain/quotes";
import type { AuthEnv } from "./auth";

const body = (c: Context) => c.req.json().catch(() => null);
// `expired` no se pide: lo pone el sistema por fecha (BR-12).
const statusBody = z.strictObject({ status: z.enum(["sent", "accepted", "rejected"]) });

/**
 * /api/quotes (specs/api.md § Cotizaciones). Exige sesión: `createApp` la monta detrás de
 * `requireSession`; el usuario sale de la sesión, nunca del cuerpo.
 */
export function createQuotes(db: typeof defaultDb, today: () => string = () => todayInPanama()) {
  const route = new Hono<AuthEnv>();
  route.onError((err, c) => {
    if (!(err instanceof QuoteError)) throw err;
    const { code, message, details } = err;
    return c.json({ error: { code, message, ...(details ? { details } : {}) } }, err.status);
  });
  const invalid = () => new QuoteError("VALIDATION_ERROR", 400, "Datos inválidos");

  route.post("/api/quotes", async (c) =>
    c.json(await createQuote(db, c.get("user").id, await body(c), today()), 201),
  );
  route.get("/api/quotes", async (c) => {
    const parsed = z
      .object({
        status: statusSchema.optional(),
        limit: z.coerce.number().int().min(1).max(MAX_LIST).optional(),
      })
      .safeParse({ status: c.req.query("status") || undefined, limit: c.req.query("limit") });
    if (!parsed.success) throw invalid();
    const { status, limit } = parsed.data;
    return c.json({ quotes: await listQuotes(db, status, today(), limit) });
  });
  route.get("/api/quotes/:id", async (c) => c.json(await getQuote(db, c.req.param("id"), today())));
  route.patch("/api/quotes/:id", async (c) =>
    c.json(await updateQuote(db, c.req.param("id"), await body(c), today())),
  );
  route.post("/api/quotes/:id/status", async (c) => {
    const parsed = statusBody.safeParse(await body(c));
    if (!parsed.success) throw invalid();
    return c.json(await changeStatus(db, c.req.param("id"), parsed.data.status, today()));
  });
  route.post("/api/quotes/:id/requote", async (c) =>
    c.json(await requote(db, c.req.param("id"), c.get("user").id, today()), 201),
  );
  return route;
}
