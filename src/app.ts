import { Hono } from "hono";
import { health } from "./api/health";

export const app = new Hono();

app.route("/", health);
