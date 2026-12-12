import { html } from "hono/html";
import { PageHeader } from "../components";
import { Layout } from "../layout";

export const loginPage = (error?: string) =>
  html`<!DOCTYPE html>${(
    <Layout title="Iniciar sesión" nav={false}>
      <PageHeader title="Iniciar sesión" lead="Cotizador de persianas y cortinas." />
      <form class="auth-form" method="post" action="/login">
        {error ? (
          <p class="alert" role="alert">
            {error}
          </p>
        ) : null}
        <div class="field">
          <label for="email">Correo</label>
          <input id="email" name="email" type="email" autocomplete="username" required />
        </div>
        <div class="field">
          <label for="password">Contraseña</label>
          <input
            id="password"
            name="password"
            type="password"
            autocomplete="current-password"
            required
          />
        </div>
        <button class="button button-primary" type="submit">
          Entrar
        </button>
      </form>
    </Layout>
  )}`;

export const forbiddenPage = () =>
  html`<!DOCTYPE html>${(
    <Layout title="Sin permiso" nav={false}>
      <h1>No tienes permiso</h1>
      <p>Esta sección es solo para la administradora.</p>
      <p>
        <a href="/">Volver al inicio</a>
      </p>
    </Layout>
  )}`;
