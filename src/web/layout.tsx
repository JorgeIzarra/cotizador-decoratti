import type { Child, FC } from "hono/jsx";
import { AccountIcon, BrandMark, CatalogIcon, PlusIcon, QuotesIcon } from "./icons";

export type Section = "quotes" | "new-quote" | "catalog" | "account";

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
  current?: Section;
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

const AccountLink = ({ current }: { current?: Section }) => (
  <a
    class="top-link account-link"
    href="/account"
    aria-current={current === "account" ? "page" : undefined}
  >
    <AccountIcon />
    <span>Cuenta</span>
  </a>
);

// Fuera de hx-boost: recarga completa para salir del shell con sesión.
const Logout = () => (
  <form class="logout" method="post" action="/logout" hx-boost="false">
    <button class="top-link logout-button" type="submit">
      <span>Cerrar sesión</span>
    </button>
  </form>
);

type LayoutProps = {
  title: string;
  /** Sección activa; sin ella (404) ninguna pestaña queda marcada. */
  current?: Section;
  /** false: shell sin navegación para quien no ha iniciado sesión (login, 404 público). */
  nav?: boolean;
  children?: Child;
};

export const Layout = ({ title, current, nav = true, children }: LayoutProps) => (
  <html lang="es">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      <meta name="color-scheme" content="light" />
      {/* hex: varios navegadores no aceptan oklch en theme-color */}
      <meta name="theme-color" content="#115f70" />
      <meta
        name="description"
        content="Cotizador DECORATTI: cotiza persianas, cortinas, papel solar y toldos durante la visita."
      />
      <title>{title} · Cotizador DECORATTI</title>
      {/* Con hx-boost htmx 2 no hace swap de 4xx: 403 y 404 deben verse dentro del shell. */}
      <meta
        name="htmx-config"
        content={JSON.stringify({
          // CSP sin 'unsafe-eval' ni estilos en línea: htmx sin eval y sin su <style> de indicadores.
          allowEval: false,
          includeIndicatorStyles: false,
          responseHandling: [
            { code: "204", swap: false },
            { code: "[23]..", swap: true },
            { code: "40[34]", swap: true },
            { code: "...", swap: false, error: true },
          ],
        })}
      />
      <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml" />
      <link rel="stylesheet" href="/assets/app.css" />
      {/* Todas en el head: con hx-boost una hoja dentro del body llega tarde y la vista parpadea sin estilos. */}
      <link rel="stylesheet" href="/assets/catalog.css" />
      <link rel="stylesheet" href="/assets/extract.css" />
      <link rel="stylesheet" href="/assets/quotes.css" />
      {/* htmx 2.0.11 local; integrity = SHA-384 del archivo (una prueba lo verifica) */}
      <script
        src="/assets/htmx.min.js"
        integrity="sha384-2OatzQy1H+Zd/IIrjr1TcuDGqLXeHhbooAyJY1KdQMKnr4LZ22k31GBLdYKHmVjg"
        defer
      />
      <script src="/assets/app.js" defer />
    </head>
    <body hx-boost={nav ? "true" : undefined}>
      <a class="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <div class="app">
        <header class="app-header">
          <a class="brand" href="/" aria-label="Decoratti, ir a Cotizaciones">
            <BrandMark />
          </a>
          {/* Teléfono: Cuenta arriba (ahí está salir); en la PC, Cuenta y salir al pie de la barra lateral. */}
          {nav ? <AccountLink current={current} /> : null}
        </header>
        {nav ? (
          <nav class="side-nav" aria-label="Navegación principal">
            <NavLinks current={current} variant="top" />
            <div class="side-nav-foot">
              <AccountLink current={current} />
              <Logout />
            </div>
          </nav>
        ) : null}
        <main id="contenido" class="app-main" tabindex={-1}>
          {children}
        </main>
        {nav ? (
          <nav class="tabbar" aria-label="Navegación principal">
            <NavLinks current={current} variant="tab" />
          </nav>
        ) : null}
        {/* app.js escribe aquí el título al navegar con hx-boost */}
        <p id="anuncio" class="visually-hidden" aria-live="polite" hx-preserve="true" />
      </div>
    </body>
  </html>
);
