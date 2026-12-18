// Mi cuenta: cambiar la contraseña (obligatorio con una temporal) y, para admin, ir a Usuarios.
import { html } from "hono/html";
import { PASSWORD_RULE } from "../../api/auth";
import type { users } from "../../db/schema";
import { PageHeader } from "../components";
import { Layout } from "../layout";

export const roleLabels = { admin: "Administración", staff: "Ventas" } as const;

type AccountProps = {
  user: typeof users.$inferSelect;
  error?: string;
  done?: boolean;
};

const LogoutButton = () => (
  <form method="post" action="/logout" hx-boost="false">
    <button class="button button-secondary" type="submit">
      Cerrar sesión
    </button>
  </form>
);

/** Formulario normal (no boost): la respuesta pone la cookie nueva y recarga la página. */
const PasswordForm = ({ forced, error }: { forced: boolean; error?: string }) => (
  <form class="auth-form" method="post" action="/account/password" hx-boost="false">
    {error ? (
      <p class="alert" role="alert">
        {error}
      </p>
    ) : null}
    <div class="field">
      <label for="current">{forced ? "Contraseña temporal" : "Contraseña actual"}</label>
      <input id="current" name="current" type="password" autocomplete="current-password" required />
    </div>
    <div class="field">
      <label for="password">Contraseña nueva</label>
      <input
        id="password"
        name="password"
        type="password"
        autocomplete="new-password"
        minlength={12}
        maxlength={200}
        aria-describedby="password-rule"
        required
      />
      <p id="password-rule" class="field-hint">
        {PASSWORD_RULE}.
      </p>
    </div>
    <div class="field">
      <label for="confirm">Repite la contraseña nueva</label>
      <input
        id="confirm"
        name="confirm"
        type="password"
        autocomplete="new-password"
        maxlength={200}
        required
      />
    </div>
    <button class="button button-primary" type="submit">
      Guardar contraseña
    </button>
  </form>
);

export const accountPage = ({ user, error, done }: AccountProps) => {
  if (user.mustChangePassword)
    return html`<!DOCTYPE html>${(
      <Layout title="Elige tu contraseña" nav={false}>
        <PageHeader
          title="Elige tu contraseña"
          lead={`Hola, ${user.name}. Entraste con una contraseña temporal: crea la tuya para seguir.`}
        />
        <PasswordForm forced error={error} />
        <div class="account-exit">
          <LogoutButton />
        </div>
      </Layout>
    )}`;

  return html`<!DOCTYPE html>${(
    <Layout title="Mi cuenta" current="account">
      <PageHeader title="Mi cuenta" lead={`${user.name} · ${roleLabels[user.role]}`} />
      <section class="account-section" aria-labelledby="account-email">
        <h2 id="account-email">Correo</h2>
        <p class="account-value">{user.email}</p>
      </section>
      <section class="account-section" aria-labelledby="account-password">
        <h2 id="account-password">Contraseña</h2>
        {done ? (
          <p class="notice" role="status">
            Contraseña cambiada. Se cerró tu sesión en los demás dispositivos.
          </p>
        ) : null}
        <PasswordForm forced={false} error={error} />
      </section>
      {user.role === "admin" ? (
        <section class="account-section" aria-labelledby="account-team">
          <h2 id="account-team">Equipo</h2>
          <p>Crea cuentas, cambia roles y desactiva a quien ya no trabaja contigo.</p>
          <a class="button button-secondary" href="/users">
            Administrar usuarios
          </a>
        </section>
      ) : null}
      <section class="account-section" aria-labelledby="account-exit">
        <h2 id="account-exit">Salir</h2>
        <p>Cerrar sesión te saca de este y de todos tus dispositivos.</p>
        <LogoutButton />
      </section>
    </Layout>
  )}`;
};
