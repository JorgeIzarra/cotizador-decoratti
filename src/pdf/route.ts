import { inArray } from "drizzle-orm";
import { Hono } from "hono";
import type { AuthEnv } from "../api/auth";
import type { db as defaultDb } from "../db/client";
import { getQuote, QuoteError } from "../db/quotes";
import { settings } from "../db/schema";
import { todayInPanama } from "../domain/quotes";
import { notFoundPage } from "../web/pages/not-found";
import { companyHeaderSchema, quoteDocument } from "./document";
import { renderPdf } from "./render";

/** GET /quotes/:id/pdf (specs/api.md, BR-14). La sesión la exige `requireSession` en createApp. */
export function createQuotePdf(db: typeof defaultDb, today: () => string = () => todayInPanama()) {
  const route = new Hono<AuthEnv>();
  route.get("/quotes/:id/pdf", async (c) => {
    let quote: Awaited<ReturnType<typeof getQuote>>;
    try {
      quote = await getQuote(db, c.req.param("id"), today());
    } catch (e) {
      if (e instanceof QuoteError && e.code === "NOT_FOUND") return c.html(notFoundPage(true), 404);
      throw e;
    }
    const rows = await db
      .select()
      .from(settings)
      .where(inArray(settings.key, ["company_header", "seller_name", "itbms_bp"]));
    const get = (key: string) => rows.find((r) => r.key === key)?.value;
    const header = companyHeaderSchema.safeParse(get("company_header"));
    const itbmsBp = get("itbms_bp");
    if (!header.success || !Number.isInteger(itbmsBp))
      throw new Error("Faltan los ajustes company_header o itbms_bp (corre bun run db:seed)");
    const seller = typeof get("seller_name") === "string" ? (get("seller_name") as string) : "";
    const pdf = await renderPdf(
      quoteDocument(quote, { header: header.data, seller, itbmsBp: itbmsBp as number }),
    );
    return c.body(pdf, 200, {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="cotizacion-${quote.number}.pdf"`,
      "Cache-Control": "no-store", // datos del cliente
    });
  });
  return route;
}
