import { join } from "node:path";
import { Hono } from "hono";
import { serveStatic } from "hono/bun";
import { jsxRenderer } from "hono/jsx-renderer";
import { Layout, type Section } from "./layout";
import { NewQuotePage } from "./pages/new-quote";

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

// no-cache: el navegador revalida en cada carga; sin esto, tras desplegar seguía con el CSS viejo.
web.get("/assets/*", async (c, next) => {
  await next();
  c.header("Cache-Control", "no-cache");
});
web.get("/assets/*", serveStatic({ root: join(import.meta.dir, "../../public") }));

web.get("/quotes/new", (c) =>
  c.render(<NewQuotePage />, { title: "Nueva cotización", current: "new-quote" }),
);
