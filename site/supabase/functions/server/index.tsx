import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS — restrict to specific origin via env var
const ALLOWED_ORIGIN = Deno.env.get("ALLOWED_ORIGIN") || "";
app.use(
  "/*",
  cors({
    origin: ALLOWED_ORIGIN,
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-2abe3784/health", (c) => {
  return c.json({ status: "ok" });
});

Deno.serve(app.fetch);