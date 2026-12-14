import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { dbResolver } from "../src/ai/catalog";
import { createApp } from "../src/app";
import { catalogId } from "../src/db/catalog";
import { sql as admin, createClient, dbReachable } from "../src/db/client";
import { runMigrations } from "../src/db/migrate";
import { users } from "../src/db/schema";
import { seedDemo } from "../src/db/seed";
import { createMcpServer } from "../src/mcp/server";

// Se salta sin PostgreSQL; BD desechable con nombre único (mismo patrón que quotes.integration).
const reachable = await dbReachable();
const TEST_DB = `decoratti_mcptest_${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
const SECRET = "test-only-session-secret-0123456789";
const STAFF = { email: "staff@example.test", password: "demo-staff-password" };
const TODAY = "2026-12-06";
const ROLLER = catalogId("roller-demo");
// 127 × 152 cm → celda 50" × 60" = 72.00 [DEMO]; estándar 40 % → 43.20 + instalación 15.00.
const rollerLine = { productId: ROLLER, quantity: 2, widthCm: 127, heightCm: 152, room: "Sala" };
const ROLLER_TOTAL = 2 * (4320 + 1500);
const customer = { name: "Cliente DEMO" };

let created = false;
let client: ReturnType<typeof createClient>;
let userId: string;

type ToolResult = { isError?: boolean; content: { type: string; text: string }[] };
const text = (r: unknown) => (r as ToolResult).content[0]?.text ?? "";
const json = (r: unknown) => JSON.parse(text(r));

async function connect() {
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  const server = createMcpServer({
    db: client.db,
    resolve: dbResolver(client.db),
    userId,
    today: () => TODAY,
  });
  await server.connect(serverSide);
  const mcp = new Client({ name: "test", version: "0" });
  await mcp.connect(clientSide);
  return mcp;
}

describe.skipIf(!reachable)("servidor MCP (BD real)", () => {
  let mcp: Client;

  beforeAll(async () => {
    await admin.unsafe(`CREATE DATABASE ${TEST_DB}`);
    created = true;
    const url = new URL(process.env.DATABASE_URL ?? "");
    url.pathname = `/${TEST_DB}`;
    client = createClient(url.toString());
    await runMigrations(client.db);
    await seedDemo(client.db, {});
    const [user] = await client.db
      .insert(users)
      .values({
        name: "Staff DEMO",
        email: STAFF.email,
        passwordHash: await Bun.password.hash(STAFF.password),
        role: "staff",
      })
      .returning({ id: users.id });
    userId = user?.id ?? "";
    mcp = await connect();
  }, 30_000);

  afterAll(async () => {
    await mcp?.close();
    await client?.sql.close();
    if (created) await admin.unsafe(`DROP DATABASE ${TEST_DB} WITH (FORCE)`);
  });

  beforeEach(async () => {
    await client.sql`UPDATE products SET active = true`;
  });

  test("resolver de BD: encuentra productos activos y omite los inactivos", async () => {
    const resolve = dbResolver(client.db);
    expect(await resolve("2 roller linea demo blackout", "roller")).toEqual([
      { id: ROLLER, name: "Roller Línea Demo", category: "roller" },
    ]);
    const film = await resolve("roller linea demo", "film");
    expect(film.length).toBeGreaterThan(0);
    expect(film.every((p) => p.partial && p.category === "film")).toBe(true);
    await client.sql`UPDATE products SET active = false WHERE id = ${ROLLER}`;
    expect(await resolve("roller linea demo", "roller")).toEqual([]);
  });

  test("AC-30: lista las cinco herramientas y ninguna acepta precios ni descuentos", async () => {
    const { tools } = await mcp.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([
      "buscar_producto",
      "calcular_cotizacion",
      "crear_borrador",
      "listar_cotizaciones",
      "obtener_pdf",
    ]);
    const schemas = JSON.stringify(tools.map((t) => t.inputSchema));
    expect(schemas).not.toMatch(/Cents|Bp"|price|discount/i);
  });

  test("AC-30: buscar_producto devuelve los productos que coinciden", async () => {
    const found = json(
      await mcp.callTool({ name: "buscar_producto", arguments: { query: "roller demo" } }),
    );
    expect(found.products).toEqual([{ id: ROLLER, name: "Roller Línea Demo", category: "roller" }]);
    const bad = await mcp.callTool({ name: "buscar_producto", arguments: { query: "" } });
    expect(bad.isError).toBe(true);
  });

  test("AC-30: calcular_cotizacion calcula con el motor y no guarda", async () => {
    const res = await mcp.callTool({
      name: "calcular_cotizacion",
      arguments: { lines: [rollerLine] },
    });
    expect(res.isError).toBeFalsy();
    const totals = json(res);
    expect(totals.linesTotalCents).toBe(ROLLER_TOTAL);
    expect(totals.lines[0]).toMatchObject({
      unit: "piece",
      quantity: 2,
      lineTotalCents: ROLLER_TOTAL,
    });
    expect(totals.totalCents).toBeGreaterThan(totals.subtotalCents);
    const [row] = await client.sql`SELECT count(*)::int AS n FROM quotes`;
    expect(row.n).toBe(0);
  });

  test("AC-30: calcular_cotizacion y crear_borrador rechazan precios y descuentos", async () => {
    for (const extra of [
      { extraDiscountBp: 500 },
      { unitPriceCents: 1 },
      { manualPriceCents: 1 },
    ]) {
      const line = { ...rollerLine, ...extra };
      for (const [name, args] of [
        ["calcular_cotizacion", { lines: [line] }],
        ["crear_borrador", { customer, lines: [line] }],
      ] as const) {
        const res = await mcp.callTool({ name, arguments: args });
        expect(res.isError).toBe(true);
      }
    }
    const top = await mcp.callTool({
      name: "calcular_cotizacion",
      arguments: { lines: [rollerLine], totalCents: 1 },
    });
    expect(top.isError).toBe(true);
    const [row] = await client.sql`SELECT count(*)::int AS n FROM quotes`;
    expect(row.n).toBe(0);
  });

  test("AC-30: un error del motor llega con su código", async () => {
    const res = await mcp.callTool({
      name: "calcular_cotizacion",
      arguments: { lines: [{ ...rollerLine, productId: crypto.randomUUID() }] },
    });
    expect(res.isError).toBe(true);
    expect(json(res).error).toMatchObject({ code: "VALIDATION_ERROR", details: { line: 0 } });
  });

  test("AC-30: un error real del motor (medida fuera de la tabla) llega con su código y su línea", async () => {
    const res = await mcp.callTool({
      name: "calcular_cotizacion",
      arguments: { lines: [{ ...rollerLine, widthCm: 2000, heightCm: 2000 }] },
    });
    expect(res.isError).toBe(true);
    expect(json(res).error).toMatchObject({ code: "MEASURE_OUT_OF_RANGE", details: { line: 0 } });
  });

  test("AC-30: un error inesperado responde INTERNAL sin filtrar su mensaje", async () => {
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    const server = createMcpServer({
      db: client.db,
      resolve: async () => {
        throw new Error('relation "secreta" does not exist');
      },
      userId,
      today: () => TODAY,
    });
    await server.connect(serverSide);
    const broken = new Client({ name: "broken", version: "0" });
    await broken.connect(clientSide);
    const res = await broken.callTool({ name: "buscar_producto", arguments: { query: "roller" } });
    expect(res.isError).toBe(true);
    expect(json(res).error.code).toBe("INTERNAL");
    expect(text(res)).not.toContain("secreta");
    await broken.close();
  });

  test("AC-30: obtener_pdf devuelve el PDF de la cotización; un id inexistente → NOT_FOUND", async () => {
    const draft = json(
      await mcp.callTool({ name: "crear_borrador", arguments: { customer, lines: [rollerLine] } }),
    );
    const res = await mcp.callTool({ name: "obtener_pdf", arguments: { quoteId: draft.quoteId } });
    expect(res.isError).toBeFalsy();
    const content = res.content as {
      type: string;
      resource?: { uri: string; mimeType: string; blob: string };
    }[];
    const pdf = content.find((c) => c.type === "resource")?.resource;
    expect(pdf).toMatchObject({ uri: `/quotes/${draft.quoteId}/pdf`, mimeType: "application/pdf" });
    expect(
      Buffer.from(pdf?.blob ?? "", "base64")
        .subarray(0, 5)
        .toString(),
    ).toBe("%PDF-");
    const missing = await mcp.callTool({
      name: "obtener_pdf",
      arguments: { quoteId: crypto.randomUUID() },
    });
    expect(json(missing).error.code).toBe("NOT_FOUND");
    const bad = await mcp.callTool({ name: "obtener_pdf", arguments: { quoteId: "x" } });
    expect(bad.isError).toBe(true);
  });

  test("AC-30: crear_borrador guarda un borrador del usuario de la sesión y listar_cotizaciones lo muestra", async () => {
    const res = await mcp.callTool({
      name: "crear_borrador",
      arguments: { customer, lines: [rollerLine] },
    });
    expect(res.isError).toBeFalsy();
    const draft = json(res);
    expect(draft).toMatchObject({
      code: expect.any(Number),
      totals: { linesTotalCents: ROLLER_TOTAL },
    });
    const [row] = await client.sql`SELECT user_id, status FROM quotes WHERE id = ${draft.quoteId}`;
    expect(row).toEqual({ user_id: userId, status: "draft" });

    const list = json(
      await mcp.callTool({ name: "listar_cotizaciones", arguments: { status: "draft" } }),
    );
    expect(list.quotes.map((q: { id: string }) => q.id)).toContain(draft.quoteId);
    const sent = json(
      await mcp.callTool({ name: "listar_cotizaciones", arguments: { status: "sent" } }),
    );
    expect(sent.quotes).toEqual([]);
    const bad = await mcp.callTool({ name: "listar_cotizaciones", arguments: { status: "x" } });
    expect(bad.isError).toBe(true);
  });

  test("AC-30: /mcp por HTTP streamable exige sesión y responde con sesión", async () => {
    const app = createApp({ db: client.db, secret: SECRET, secure: false });
    const unauthenticated = await app.request("/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    expect(unauthenticated.status).toBe(401);
    expect(await unauthenticated.json()).toMatchObject({ error: { code: "UNAUTHORIZED" } });
    const fetchApp = async (url: string | URL, init?: RequestInit) =>
      app.request(String(url), init);
    const anon = new Client({ name: "anon", version: "0" });
    await expect(
      anon.connect(
        new StreamableHTTPClientTransport(new URL("http://localhost/mcp"), { fetch: fetchApp }),
      ),
    ).rejects.toThrow();

    const login = await app.request("/login", {
      method: "POST",
      headers: { Origin: "http://localhost" },
      body: new URLSearchParams(STAFF),
    });
    const cookie = login.headers.get("set-cookie")?.split(";")[0] ?? "";
    const http = new Client({ name: "http", version: "0" });
    await http.connect(
      new StreamableHTTPClientTransport(new URL("http://localhost/mcp"), {
        fetch: fetchApp,
        requestInit: { headers: { Cookie: cookie } },
      }),
    );
    const found = json(
      await http.callTool({ name: "buscar_producto", arguments: { query: "roller demo" } }),
    );
    expect(found.products[0]?.id).toBe(ROLLER);
    await http.close();

    // Sin estado: no hay stream SSE (GET) ni sesión que cerrar (DELETE).
    for (const method of ["GET", "DELETE"]) {
      const res = await app.request("/mcp", {
        method,
        headers: { Cookie: cookie, Origin: "http://localhost" },
      });
      expect(res.status).toBe(405);
    }
  });
});
