import { Hono } from "hono";
import { extract } from "./api/extract";
import { health } from "./api/health";
import { web } from "./web/routes";

export const app = new Hono();

app.route("/", health);
app.route("/", extract);
app.route("/", web);
