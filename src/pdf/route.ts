import { join } from "node:path";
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

/** Logo del encabezado (P-08) desde la carpeta privada; si no está, el PDF sale sin logo. */
export async function readLogo(name: string | undefined, dir: string | undefined) {
  if (!name || !dir) return undefined;
  const file = Bun.file(join(dir, name));
  if (await file.exists()) return new Uint8Array(await file.arrayBuffer());
  console.warn(`No se encontró el logo ${name} en PRIVATE_DATA_DIR: el PDF sale sin logo`);
  return undefined;
}

/** PDF de una cotización con sus montos congelados (BR-14); `NOT_FOUND` si no existe. */
export async function quotePdf(db: typeof defaultDb, id: string, today: string) {
  const quote = await getQuote(db, id, today);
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
    await readLogo(header.data.logo, Bun.env.PRIVATE_DATA_DIR),
  );
  return { number: quote.number, pdf };
}

/** GET /quotes/:id/pdf (specs/api.md, BR-14). La sesión la exige `requireSession` en createApp. */
export function createQuotePdf(db: typeof defaultDb, today: () => string = () => todayInPanama()) {
  const route = new Hono<AuthEnv>();
  route.get("/quotes/:id/pdf", async (c) => {
    let result: Awaited<ReturnType<typeof quotePdf>>;
    try {
      result = await quotePdf(db, c.req.param("id"), today());
    } catch (e) {
      if (e instanceof QuoteError && e.code === "NOT_FOUND") return c.html(notFoundPage(true), 404);
      throw e;
    }
    const { number, pdf } = result;
    return c.body(pdf, 200, {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="cotizacion-${number}.pdf"`,
      "Cache-Control": "no-store", // datos del cliente
    });
  });
  return route;
}
