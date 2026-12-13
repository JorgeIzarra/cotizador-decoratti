import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import type { AuthEnv } from "../../src/api/auth";
import { catalogId } from "../../src/db/catalog";
import { sql as admin, createClient, dbReachable } from "../../src/db/client";
import { runMigrations } from "../../src/db/migrate";
import { createQuote } from "../../src/db/quotes";
import { settings, users } from "../../src/db/schema";
import { seedDemo } from "../../src/db/seed";
import { PUBLIC_HEADER } from "../../src/pdf/document";
import { createQuotePdf } from "../../src/pdf/route";
import { createQuoteViews } from "../../src/web/quote-views";

// Se salta sin PostgreSQL; BD desechable con nombre único (patrón de quotes.integration.test.ts).
const reachable = await dbReachable();
const TEST_DB = `decoratti_itest_${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
let created = false;
let sql: ReturnType<typeof createClient>["sql"];
let db: ReturnType<typeof createClient>["db"];
let userId: string;
const TODAY = "2026-12-06";

function app() {
  const route = new Hono<AuthEnv>();
  route.use(async (c, next) => {
    c.set("user", { id: userId, name: "Usuario DEMO", role: "staff" });
    await next();
  });
  route.route(
    "/",
    createQuotePdf(db, () => TODAY),
  );
  route.route(
    "/",
    createQuoteViews(db, () => TODAY),
  ); // mismo orden que createApp
  return route;
}

describe.skipIf(!reachable)("PDF de cotización (BD real)", () => {
  beforeAll(async () => {
    await admin.unsafe(`CREATE DATABASE ${TEST_DB}`);
    created = true;
    const url = new URL(process.env.DATABASE_URL ?? "");
    url.pathname = `/${TEST_DB}`;
    const client = createClient(url.toString());
    sql = client.sql;
    db = client.db;
    await runMigrations(db);
    await seedDemo(db, {});
    const [user] = await db
      .insert(users)
      .values({ name: "Admin DEMO", email: "admin@demo.test", passwordHash: "x", role: "admin" })
      .returning({ id: users.id });
    userId = user?.id ?? "";
  }, 30_000);

  afterAll(async () => {
    await sql?.close();
    if (created) await admin.unsafe(`DROP DATABASE ${TEST_DB} WITH (FORCE)`);
  });

  test("AC-27: GET /quotes/:id/pdf descarga el PDF de la cotización", async () => {
    const quote = await createQuote(
      db,
      userId,
      {
        customer: { name: "Cliente DEMO" },
        lines: [{ productId: catalogId("roller-demo"), quantity: 1, widthCm: 127, heightCm: 152 }],
      },
      TODAY,
    );
    const res = await app().request(`/quotes/${quote.id}/pdf`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition")).toBe(
      `attachment; filename="cotizacion-${quote.number}.pdf"`,
    );
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = Buffer.from(await res.arrayBuffer()).toString("latin1");
    expect(body.startsWith("%PDF-")).toBe(true);
  });

  test("AC-27: el enlace «Descargar PDF» del detalle (#20) descarga el PDF", async () => {
    const quote = await createQuote(
      db,
      userId,
      {
        customer: { name: "Cliente DEMO" },
        lines: [{ productId: catalogId("roller-demo"), quantity: 1, widthCm: 127, heightCm: 152 }],
      },
      TODAY,
    );
    const detail = await (await app().request(`/quotes/${quote.id}`)).text();
    const href = detail.match(/href="([^"]*\/pdf)"/)?.[1];
    expect(href).toBe(`/quotes/${quote.id}/pdf`);
    const res = await app().request(href as string);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
  });

  test("AC-27: cotización inexistente o id inválido → 404 HTML", async () => {
    for (const id of [crypto.randomUUID(), "no-es-uuid"]) {
      const res = await app().request(`/quotes/${id}/pdf`);
      expect(res.status).toBe(404);
      expect(res.headers.get("content-type")).toContain("text/html");
    }
  });

  test("AC-27: encabezado guardado con un logo que no existe → se dibuja el logo público", async () => {
    const quote = await createQuote(
      db,
      userId,
      {
        customer: { name: "Cliente DEMO" },
        lines: [{ productId: catalogId("roller-demo"), quantity: 1, widthCm: 127, heightCm: 152 }],
      },
      TODAY,
    );
    const set = (value: unknown) =>
      db.update(settings).set({ value }).where(eq(settings.key, "company_header"));
    await set({ ...PUBLIC_HEADER, name: "Otro DEMO", logo: "no-existe.jpeg" });
    try {
      const pdf = await (await app().request(`/quotes/${quote.id}/pdf`)).arrayBuffer();
      expect(Buffer.from(pdf).toString("latin1")).toContain("/Subtype /Image");
    } finally {
      await set(PUBLIC_HEADER);
    }
  });

  test("seed: company_header público de Decoratti por defecto y desde $PRIVATE_DATA_DIR/company.json si existe", async () => {
    const header = async () =>
      (await db.select().from(settings).where(eq(settings.key, "company_header")))[0]?.value;
    expect(await header()).toEqual(PUBLIC_HEADER);
    const dir = await mkdtemp(join(tmpdir(), "decoratti-private-"));
    try {
      const fromFile = {
        name: "Otro DEMO",
        phones: "1111-1111",
        email: "otro@example.com",
        taxId: "RUC OTRO DEMO",
      };
      await writeFile(
        join(dir, "company.json"),
        JSON.stringify({ ...fromFile, seller: "Vendedora DEMO", terms: ["1. Termino DEMO."] }),
      );
      await seedDemo(db, { PRIVATE_DATA_DIR: dir });
      expect(await header()).toEqual({ ...fromFile, terms: ["1. Termino DEMO."] });
      const [seller] = await db.select().from(settings).where(eq(settings.key, "seller_name"));
      expect(seller?.value).toBe("Vendedora DEMO");
    } finally {
      await rm(dir, { recursive: true });
    }
  });
});
