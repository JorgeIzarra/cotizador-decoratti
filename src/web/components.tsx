import type { Child } from "hono/jsx";

type PageHeaderProps = {
  title: string;
  lead: string;
};

export const PageHeader = ({ title, lead }: PageHeaderProps) => (
  <header class="page-header">
    <h1>{title}</h1>
    <p class="page-lead">{lead}</p>
  </header>
);

type EmptyStateProps = {
  icon: Child;
  title: string;
  children?: Child;
  action?: Child;
};

export const EmptyState = ({ icon, title, children, action }: EmptyStateProps) => (
  <div class="empty-state">
    <span class="empty-state-icon" aria-hidden="true">
      {icon}
    </span>
    <h2>{title}</h2>
    <div class="empty-state-body">{children}</div>
    {action ? <div class="empty-state-action">{action}</div> : null}
  </div>
);

export const PendingPill = () => <p class="pill">En preparación</p>;

/** «Volver» a la sección: flecha en un círculo + nombre de la sección (no el historial del navegador). */
export const BackLink = ({ href, label }: { href: string; label: string }) => (
  <a class="back-link" href={href}>
    <span class="back-link-icon" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M19 12H5M11 6l-6 6 6 6" />
      </svg>
    </span>
    {label}
  </a>
);
