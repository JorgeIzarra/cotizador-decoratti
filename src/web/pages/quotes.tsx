import { EmptyState, PageHeader } from "../components";
import { PlusIcon, QuotesIcon } from "../icons";

export const QuotesPage = () => (
  <>
    <PageHeader title="Cotizaciones" lead="Todas tus cotizaciones, con su estado y su vigencia." />
    <EmptyState
      icon={<QuotesIcon />}
      title="Todavía no hay cotizaciones"
      action={
        <a class="button button-primary" href="/quotes/new">
          <PlusIcon />
          Crear cotización
        </a>
      }
    >
      <p>Cuando crees la primera, aparecerá aquí lista para revisar o enviar.</p>
    </EmptyState>
  </>
);
