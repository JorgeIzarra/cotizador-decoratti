import { describe, expect, test } from "bun:test";
import { tmpdir } from "node:os";
import { serializeSigned } from "hono/utils/cookie";
import type { AuthDeps, AuthUser } from "../../src/api/auth";
import { createApp } from "../../src/app";

const SECRET = "test-only-session-secret-0123456789";
const SESSION_FIELDS = { active: true, mustChangePassword: false, sessionVersion: 0 };
const ADMIN: AuthUser = { id: crypto.randomUUID(), name: "Admin DEMO", role: "admin" };
const STAFF: AuthUser = { id: crypto.randomUUID(), name: "Staff DEMO", role: "staff" };

// BD falsa: requireSession solo hace select().from().where() para cargar el usuario.
const appAs = (user: AuthUser) =>
  createApp({
    db: {
      select: () => ({ from: () => ({ where: async () => [{ ...user, ...SESSION_FIELDS }] }) }),
    } as unknown as AuthDeps["db"],
    secret: SECRET,
    secure: false,
  });
const app = appAs(ADMIN);

const sessionCookie = async (user = ADMIN) =>
  (await serializeSigned("session", `${user.id}.${Date.now() + 60_000}`, SECRET)).split(";")[0];
const withSession = async (user = ADMIN) => ({
  headers: { Cookie: (await sessionCookie(user)) ?? "" },
});
const sha384 = (bytes: ArrayBuffer) =>
  `sha384-${new Bun.CryptoHasher("sha384").update(bytes).digest("base64")}`;

const pages = [{ path: "/quotes/new", title: "Nueva cotización" }] as const;
// / y /catalog leen la BD: sus pruebas están en quote-views y catalog-admin (*.integration.test.ts).

describe("layout base", () => {
  for (const page of pages) {
    test(`AC-33: ${page.path} responde 200 con el layout y su sección activa`, async () => {
      const res = await app.request(page.path, {
        headers: { Cookie: (await sessionCookie()) ?? "" },
      });

      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toContain("text/html");

      const html = await res.text();

      expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
      expect(html).toContain('lang="es"');
      expect(html).toContain('name="viewport"');
      expect(html).toContain("width=device-width");
      expect(html).toContain(`<title>${page.title} · Cotizador DECORATTI</title>`);
      expect(html).toContain(`<h1>${page.title}</h1>`);
      expect(html).toContain('href="/"');
      expect(html).toContain('href="/quotes/new"');
      expect(html).toContain('href="/catalog"');
      expect(html).toContain('class="tabbar"');
      // PC: barra lateral con las secciones y salir; el teléfono conserva la barra de abajo.
      expect(html).toMatch(
        /<nav class="side-nav"[^>]*>.*?href="\/catalog".*?action="\/logout".*?<\/nav>/s,
      );
      expect(html).toContain('<a class="back-link" href="/">');
      expect(html).toMatch(/<form[^>]*method="post"[^>]*action="\/logout"[^>]*hx-boost="false"/);
      expect(html).toContain("Cerrar sesión");
      // Cuenta: en el encabezado (teléfono) y al pie de la barra lateral (PC), junto a salir.
      expect(html).toMatch(/<header class="app-header">.*?href="\/account".*?<\/header>/s);
      expect(html).toMatch(
        /<div class="side-nav-foot">.*?href="\/account".*?action="\/logout".*?<\/div>/s,
      );
      expect(html).toContain('hx-boost="true"');
      expect(html).toMatch(/<script src="\/assets\/htmx\.min\.js" integrity="sha384-[^"]+"/);
      expect(html).toContain('<script src="/assets/app.js" defer');
      expect(html).toMatch(/<p[^>]*id="anuncio"[^>]*aria-live="polite"/);
      expect(html).toMatch(/<p[^>]*id="anuncio"[^>]*hx-preserve="true"/);
      expect(html).toContain('href="/assets/app.css"');
      // Con hx-boost el head no se reemplaza: toda hoja de una vista debe estar ya en el head.
      const head = html.slice(0, html.indexOf("</head>"));
      for (const css of ["app", "catalog", "extract", "quotes"])
        expect(head).toContain(`href="/assets/${css}.css"`);
      expect(html.slice(html.indexOf("</head>"))).not.toContain('rel="stylesheet"');
      expect(html).toMatch(new RegExp(`<a[^>]*href="${page.path}"[^>]*aria-current="page"`));
      expect(html.split("<h1").length - 1).toBe(1);
    });

    test(`AC-33: ${page.path} lleva el logo de Decoratti en el encabezado`, async () => {
      const html = await (await app.request(page.path, await withSession())).text();
      expect(html).toMatch(
        /<a class="brand" href="\/"[^>]*><img[^>]*src="\/assets\/logo-decoratti\.png"[^>]*alt="Decoratti"/,
      );
      const logo = await app.request("/assets/logo-decoratti.png");
      expect(logo.status).toBe(200);
      expect(logo.headers.get("content-type")).toBe("image/png");
    });

    test(`AC-33: ${page.path} sin sesión redirige a /login`, async () => {
      const res = await app.request(page.path);

      expect(res.status).toBe(302);
      expect(res.headers.get("location")).toBe("/login");
    });
  }

  test("AC-33: la hoja de estilos y el favicon se sirven sin sesión", async () => {
    const css = await app.request("/assets/app.css");

    expect(css.status).toBe(200);
    expect(css.headers.get("content-type")).toContain("text/css");
    // Sin esto el navegador usó un CSS viejo tras desplegar (catálogo sin estilos en Render).
    expect(css.headers.get("cache-control")).toBe("no-cache");
    expect(await css.text()).toContain("--primary: oklch(0.45 0.075 217)");
    expect((await app.request("/assets/favicon.svg")).status).toBe(200);
  });

  test("AC-33: /assets no abre otras rutas sin sesión", async () => {
    for (const path of [
      "/assets",
      "/assetsx/app.css",
      "/assets/../catalog",
      "/assets/..%2Fcatalog",
      "/assets/%2e%2e/catalog",
    ]) {
      expect((await app.request(path)).status).not.toBe(200);
    }
  });

  test("AC-33: /assets no sirve archivos fuera de public/ (traversal codificado)", async () => {
    for (const path of [
      "/assets/..%2F..%2Fpackage.json",
      "/assets/..%2f..%2fsrc%2fapp.ts",
      "/assets/%2e%2e%2F%2e%2e%2Fpackage.json",
    ]) {
      const res = await app.request(path);

      expect(res.status).toBe(404);
      expect(await res.text()).not.toContain("cotizador-decoratti");
    }
  });

  test("AC-33: htmx se sirve local y su integrity coincide con el archivo", async () => {
    const page = await (await app.request("/quotes/new", await withSession())).text();
    const integrity = page.match(/src="\/assets\/htmx\.min\.js" integrity="([^"]+)"/)?.[1];
    const js = await app.request("/assets/htmx.min.js");

    expect(js.status).toBe(200);
    expect(integrity).toBe(sha384(await js.arrayBuffer()));
  });

  test("AC-33: al navegar con hx-boost se mueve el foco al main y se anuncia la página", async () => {
    const js = await app.request("/assets/app.js");
    const code = await js.text();

    expect(js.status).toBe(200);
    expect(code).toContain("htmx:afterSettle");
    expect(code).toContain("htmx:historyRestore");
    expect(code).toContain("contenido");
    expect(code).toContain(".focus(");
    expect(code).toContain("anuncio");
  });

  test("AC-33: la sección activa se marca también sin color (subrayado)", async () => {
    const css = await (await app.request("/assets/app.css")).text();

    expect(css).toMatch(/\[aria-current="page"\] span\s*\{[^}]*text-decoration-line:\s*underline/);
  });

  test("AC-33: /assets se sirve aunque el servidor arranque desde otra carpeta", async () => {
    const cwd = process.cwd();
    process.chdir(tmpdir());
    try {
      expect((await app.request("/assets/app.css")).status).toBe(200);
    } finally {
      process.chdir(cwd);
    }
  });

  test("AC-33: una ruta inexistente responde 404 dentro del layout, sin sección activa", async () => {
    const res = await app.request("/no-existe", await withSession());
    const html = await res.text();

    expect(res.status).toBe(404);
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).toContain("<h1>Página no encontrada</h1>");
    expect(html).toContain('class="tabbar"');
    expect(html).toContain('href="/assets/app.css"');
    expect(html).not.toContain("aria-current");
  });

  for (const path of ["/api/no-existe", "/mcp/no-existe"]) {
    test(`AC-33: un 404 en ${path} responde JSON`, async () => {
      const res = await app.request(path, await withSession());

      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({
        error: { code: "NOT_FOUND", message: "No encontrado" },
      });
    });
  }

  test("AC-33: un 404 bajo /assets sin sesión usa el shell sin navegación", async () => {
    const res = await app.request("/assets/no-existe.css");
    const html = await res.text();

    expect(res.status).toBe(404);
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).toContain("<h1>Página no encontrada</h1>");
    expect(html).toContain('href="/assets/app.css"');
    expect(html).not.toContain('class="tabbar"');
  });

  test("AC-33: con hx-boost htmx hace swap de 403 y 404 (htmx-config)", async () => {
    const html = await (await app.request("/quotes/new", await withSession())).text();
    const content = html.match(/<meta name="htmx-config" content="([^"]+)"/)?.[1] ?? "{}";
    const { responseHandling } = JSON.parse(content.replaceAll("&quot;", '"')) as {
      responseHandling: { code: string; swap: boolean; error?: boolean }[];
    };
    // Igual que htmx: gana la primera regla cuyo código coincide con el estado.
    const rule = (status: number) =>
      responseHandling.find(({ code }) => new RegExp(code).test(String(status)));

    expect(rule(204)?.swap).toBe(false);
    for (const status of [200, 302, 403, 404]) expect(rule(status)?.swap).toBe(true);
    for (const status of [401, 422, 500]) {
      expect(rule(status)?.swap).toBe(false);
      expect(rule(status)?.error).toBe(true);
    }
  });

  test("AC-33: login y sin permiso usan el shell con estilos y sin navegación", async () => {
    const login = await (await app.request("/login")).text();
    const forbidden = await appAs(STAFF).request("/catalog", await withSession(STAFF));
    const forbiddenHtml = await forbidden.text();

    expect(forbidden.status).toBe(403);
    for (const html of [login, forbiddenHtml]) {
      expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
      expect(html).toContain('href="/assets/app.css"');
      expect(html).toContain('lang="es"');
      expect(html).not.toContain('class="tabbar"');
    }
    expect(login).toContain("<title>Iniciar sesión · Cotizador DECORATTI</title>");
    expect(login).toContain('class="field"');
    expect(forbiddenHtml).toContain("<title>Sin permiso · Cotizador DECORATTI</title>");
  });
});
