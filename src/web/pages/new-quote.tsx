import { EmptyState, PageHeader, PendingPill } from "../components";
import { PlusIcon } from "../icons";

export const NewQuotePage = () => (
  <>
    <PageHeader
      title="Nueva cotización"
      lead="Captura el pedido en la visita y revísalo antes de enviarlo."
    />
    <EmptyState icon={<PlusIcon />} title="La captura del pedido llega en la siguiente etapa">
      <PendingPill />
      <p>
        Aquí podrás dictar o escribir el pedido, separarlo por ambiente y revisar las medidas en
        centímetros.
      </p>
    </EmptyState>
  </>
);
