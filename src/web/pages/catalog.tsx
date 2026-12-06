import { EmptyState, PageHeader, PendingPill } from "../components";
import { CatalogIcon } from "../icons";

export const CatalogPage = () => (
  <>
    <PageHeader title="Catálogo" lead="Productos, telas y medidas de DECORATTI." />
    <EmptyState icon={<CatalogIcon />} title="El catálogo se está preparando">
      <PendingPill />
      <p>Aquí verás cada línea, sus medidas disponibles y su precio de lista.</p>
    </EmptyState>
  </>
);
