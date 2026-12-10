import { requireSecret } from "./api/auth";
import { app, assertLlmMode, isProduction } from "./app";

// En producción falla al arrancar, no en el primer login.
if (isProduction()) requireSecret(process.env.SESSION_SECRET);
assertLlmMode();

export default {
  port: Number(process.env.PORT ?? 3000),
  fetch: app.fetch,
};
