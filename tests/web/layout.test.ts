import { describe, expect, test } from "bun:test";
import { app } from "../../src/app";

const pages = [
  { path: "/", title: "Cotizaciones" },
  { path: "/quotes/new", title: "Nueva cotización" },
  { path: "/catalog", title: "Catálogo" },
] as const;

describe("layout base", () => {
  for (const page of pages) {
    test(`AC-33: ${page.path} responde 200 con el layout y su sección activa`, async () => {
      const res = await app.request(page.path);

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
  }

  test("AC-33: la hoja de estilos del layout se sirve", async () => {
    const res = await app.request("/assets/app.css");

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/css");
    expect(await res.text()).toContain("--primary: oklch(0.40 0.11 340)");
  });
});
