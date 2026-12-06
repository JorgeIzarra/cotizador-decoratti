import { html } from "hono/html";

// Vista mínima: el layout general (#17) la envolverá al integrarse.
export const loginPage = (error?: string) =>
  html`<!doctype html>${(
    <html lang="es">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Iniciar sesión — DECORATTI</title>
      </head>
      <body>
        <main>
          <h1>Iniciar sesión</h1>
          {error ? <p role="alert">{error}</p> : null}
          <form method="post" action="/login">
            <p>
              <label for="email">Correo</label>
              <br />
              <input id="email" name="email" type="email" autocomplete="username" required />
            </p>
            <p>
              <label for="password">Contraseña</label>
              <br />
              <input
                id="password"
                name="password"
                type="password"
                autocomplete="current-password"
                required
              />
            </p>
            <button type="submit">Entrar</button>
          </form>
        </main>
      </body>
    </html>
  )}`;

export const forbiddenPage = () =>
  html`<!doctype html>${(
    <html lang="es">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Sin permiso — DECORATTI</title>
      </head>
      <body>
        <main>
          <h1>No tienes permiso</h1>
          <p>Esta sección es solo para la administradora.</p>
          <a href="/">Volver al inicio</a>
        </main>
      </body>
    </html>
  )}`;
