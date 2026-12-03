import type { Env } from "./env.js";
import { handleClasses } from "./handlers/classes.js";
import { handleHtmlPage } from "./handlers/html.js";

export async function route(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);

  try {
    // JSON API — class listing
    if (url.pathname === "/v1/classes" && request.method === "GET") {
      return handleClasses(env);
    }

    // HTML page — class listing for visitors
    if (url.pathname === "/classes" || url.pathname === "/") {
      return handleHtmlPage(env);
    }

    // Let the edge handle /health — the edge worker owns health probes
    if (url.pathname === "/health" && request.method === "GET") {
      return Response.json(
        { status: "ok", service: "booking-worker", environment: env.ENVIRONMENT ?? "local" },
        { status: 200 },
      );
    }

    return new Response("Not found", { status: 404 });
  } catch {
    return new Response(
      JSON.stringify({ error: "internal_error", message: "Internal error" }),
      { status: 500, headers: { "content-type": "application/json" } },
    );
  }
}