import { join } from "node:path";
import { Hono } from "hono";
import { serveStatic } from "hono/bun";
import { jsxRenderer } from "hono/jsx-renderer";
import { Layout, type Section } from "./layout";
import { CatalogPage } from "./pages/catalog";
import { NewQuotePage } from "./pages/new-quote";
import { QuotesPage } from "./pages/quotes";

type RendererProps = (
  content: string | Promise<string>,
  props: { title: string; current: Section },
) => Response | Promise<Response>;

declare module "hono" {
  interface ContextRenderer extends RendererProps {}
}

export const web = new Hono();

web.use(
  "*",
  jsxRenderer(
    ({ children, title, current }) => (
      <Layout title={title} current={current}>
        {children}
      </Layout>
    ),
    { docType: true },
  ),
);

web.get("/assets/*", serveStatic({ root: join(import.meta.dir, "../../public") }));

web.get("/", (c) => c.render(<QuotesPage />, { title: "Cotizaciones", current: "quotes" }));
web.get("/quotes/new", (c) =>
  c.render(<NewQuotePage />, { title: "Nueva cotización", current: "new-quote" }),
);
web.get("/catalog", (c) => c.render(<CatalogPage />, { title: "Catálogo", current: "catalog" }));
