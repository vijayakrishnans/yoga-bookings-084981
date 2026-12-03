import type { Env } from "./env.js";
import { handleClasses } from "./handlers/classes.js";
import { handleHtmlPage } from "./handlers/html.js";
import { handleReserve } from "./handlers/reserve.js";

// Matches /v1/classes/{classId}/reserve
const RESERVE_RE = /^\/v1\/classes\/([a-z0-9_]+)\/reserve$/;

export async function route(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);

  try {
    // JSON API — class listing
    if (url.pathname === "/v1/classes" && request.method === "GET") {
      return handleClasses(env);
    }

    // JSON API — reserve a spot
    const reserveMatch = url.pathname.match(RESERVE_RE);
    if (reserveMatch && request.method === "POST") {
      const classId = reserveMatch[1]!;
      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return Response.json(
          { error: "validation_error", message: "Invalid JSON body" },
          { status: 400 },
        );
      }
      return handleReserve(env, classId, body);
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