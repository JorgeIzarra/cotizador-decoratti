import { type listQuotes, MAX_LIST } from "../../db/quotes";
import { dateEs, type QuoteStatus, quoteStatuses } from "../../domain/quotes";
import { formatCents } from "../catalog-admin";
import { EmptyState, PageHeader } from "../components";
import { PlusIcon, QuotesIcon } from "../icons";

type Props = { quotes: Awaited<ReturnType<typeof listQuotes>>; status?: QuoteStatus };

const filterLabels: Record<QuoteStatus, string> = {
  draft: "Borradores",
  sent: "Enviadas",
  accepted: "Aceptadas",
  rejected: "Rechazadas",
  expired: "Vencidas",
};
export const statusLabels: Record<QuoteStatus, string> = {
  draft: "Borrador",
  sent: "Enviada",
  accepted: "Aceptada",
  rejected: "Rechazada",
  expired: "Vencida",
};

/** Fecha ISO legible igual que en el PDF («11 dic. 2026»); `nowrap` en quotes.css (UX P1-7). */
export const DateText = ({ iso }: { iso: string }) => <time datetime={iso}>{dateEs(iso)}</time>;

/** Historial (AC-22): filtro por estado como enlaces, la más reciente primero. */
export const QuotesPage = ({ quotes, status }: Props) => (
  <>
    <PageHeader title="Cotizaciones" lead="Todas tus cotizaciones, con su estado y su vigencia." />
    {!quotes.length && !status ? (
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
    ) : (
      <>
        {/* Mismo riel que el catálogo (.cat-tabs en catalog.css). */}
        <nav class="cat-tabs" aria-label="Filtrar por estado">
          <a class="cat-tab" href="/" aria-current={status ? undefined : "true"}>
            Todas
          </a>
          {quoteStatuses.map((s) => (
            <a
              class="cat-tab"
              href={`/?status=${s}`}
              aria-current={s === status ? "true" : undefined}
            >
              {filterLabels[s]}
            </a>
          ))}
        </nav>
        {quotes.length ? (
          <ul class="quote-list">
            {quotes.map((q) => (
              <li>
                <a href={`/quotes/${q.id}`}>
                  <span class="quote-list-head">
                    <strong>N.º {q.number}</strong>
                    <span class={`status status-${q.status}`}>{statusLabels[q.status]}</span>
                  </span>
                  <span>{q.customerName}</span>
                  <span class="quote-list-meta">
                    <span>
                      Vigente hasta <DateText iso={q.validUntil} />
                    </span>
                    <strong>{formatCents(q.totalCents)}</strong>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p class="quote-none">
            No hay cotizaciones {filterLabels[status as QuoteStatus].toLowerCase()}.
          </p>
        )}
        {quotes.length >= MAX_LIST ? (
          <p class="quote-none">Se muestran las {MAX_LIST} más recientes.</p>
        ) : null}
      </>
    )}
  </>
);
