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
