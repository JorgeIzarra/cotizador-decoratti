import { html } from "hono/html";
import { EmptyState, PageHeader } from "../components";
import { QuotesIcon } from "../icons";
import { Layout } from "../layout";

/** 404 dentro del shell; la navegación solo se muestra con sesión. */
export const notFoundPage = (nav: boolean) =>
  html`<!DOCTYPE html>${(
    <Layout title="Página no encontrada" nav={nav}>
      <PageHeader title="Página no encontrada" lead="La dirección no existe o cambió." />
      <EmptyState
        icon={<QuotesIcon />}
        title="No hay nada aquí"
        action={
          <a class="button button-primary" href="/">
            Ir a Cotizaciones
          </a>
        }
      />
    </Layout>
  )}`;
