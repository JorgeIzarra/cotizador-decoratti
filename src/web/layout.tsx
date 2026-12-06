import type { Child, FC } from "hono/jsx";
import { BrandMark, CatalogIcon, PlusIcon, QuotesIcon } from "./icons";

export type Section = "quotes" | "new-quote" | "catalog";

type NavigationItem = {
  section: Section;
  href: string;
  label: string;
  icon: FC;
};

const navigation: NavigationItem[] = [
  { section: "quotes", href: "/", label: "Cotizaciones", icon: QuotesIcon },
  { section: "new-quote", href: "/quotes/new", label: "Nueva", icon: PlusIcon },
  { section: "catalog", href: "/catalog", label: "Catálogo", icon: CatalogIcon },
];

type NavLinksProps = {
  current: Section;
  variant: "top" | "tab";
};

const NavLinks = ({ current, variant }: NavLinksProps) => (
  <>
    {navigation.map(({ section, href, label, icon: Icon }) => {
      const isCurrent = section === current;
      const classes =
        variant === "tab"
          ? section === "new-quote"
            ? "tab tab-primary"
            : "tab"
          : section === "new-quote"
            ? "top-link top-link-primary"
            : "top-link";

      return (
        <a class={classes} href={href} aria-current={isCurrent ? "page" : undefined}>
          <Icon />
          <span>{label}</span>
        </a>
      );
    })}
  </>
);

type LayoutProps = {
  title: string;
  current: Section;
  children?: Child;
};

export const Layout = ({ title, current, children }: LayoutProps) => (
  <html lang="es">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      <meta name="color-scheme" content="light" />
      {/* hex: varios navegadores no aceptan oklch en theme-color */}
      <meta name="theme-color" content="#6d2c5a" />
      <meta
        name="description"
        content="Cotizador DECORATTI: cotiza persianas, cortinas, papel solar y toldos durante la visita."
      />
      <title>{title} · Cotizador DECORATTI</title>
      <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml" />
      <link rel="stylesheet" href="/assets/app.css" />
      <script
        src="https://unpkg.com/htmx.org@2.0.11/dist/htmx.min.js"
        integrity="sha384-2OatzQy1H+Zd/IIrjr1TcuDGqLXeHhbooAyJY1KdQMKnr4LZ22k31GBLdYKHmVjg"
        crossorigin="anonymous"
        defer
      />
    </head>
    <body hx-boost="true">
      <a class="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <div class="app">
        <header class="app-header">
          <a class="brand" href="/" aria-label="DECORATTI, ir a Cotizaciones">
            <BrandMark />
            <span class="brand-name">DECORATTI</span>
          </a>
          <nav class="top-nav" aria-label="Navegación principal">
            <NavLinks current={current} variant="top" />
          </nav>
        </header>
        <main id="contenido" class="app-main" tabindex={-1}>
          {children}
        </main>
        <nav class="tabbar" aria-label="Navegación principal">
          <NavLinks current={current} variant="tab" />
        </nav>
      </div>
    </body>
  </html>
);
