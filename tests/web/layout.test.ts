import { describe, expect, test } from "bun:test";
import { serializeSigned } from "hono/utils/cookie";
import type { AuthDeps, AuthUser } from "../../src/api/auth";
import { createApp } from "../../src/app";

const SECRET = "test-only-session-secret-0123456789";
const ADMIN: AuthUser = { id: crypto.randomUUID(), name: "Admin DEMO", role: "admin" };

// BD falsa: requireSession solo hace select().from().where() para cargar el usuario.
const fakeDb = {
  select: () => ({ from: () => ({ where: async () => [ADMIN] }) }),
} as unknown as AuthDeps["db"];
const app = createApp({ db: fakeDb, secret: SECRET, secure: false });

const sessionCookie = async () =>
  (await serializeSigned("session", `${ADMIN.id}.${Date.now() + 60_000}`, SECRET)).split(";")[0];

const pages = [
  { path: "/", title: "Cotizaciones" },
  { path: "/quotes/new", title: "Nueva cotización" },
  { path: "/catalog", title: "Catálogo" },
] as const;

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
      expect(html).toContain('hx-boost="true"');
      expect(html).toContain("htmx.org@2.0.11");
      expect(html).toContain('href="/assets/app.css"');
      expect(html).toMatch(new RegExp(`<a[^>]*href="${page.path}"[^>]*aria-current="page"`));
      expect(html.split("<h1").length - 1).toBe(1);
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
    expect(await css.text()).toContain("--primary: oklch(0.40 0.11 340)");
    expect((await app.request("/assets/favicon.svg")).status).toBe(200);
  });

  test("AC-33: /assets no abre otras rutas sin sesión", async () => {
    for (const path of ["/assets", "/assetsx/app.css", "/assets/../catalog"]) {
      expect((await app.request(path)).status).not.toBe(200);
    }
  });
});
