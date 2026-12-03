import type { Env } from "./env.js";
import { errorResponse } from "./http.js";

// Booking API routes — JSON
const BOOKING_API_RE = /^\/v1\/classes(\/.*)?$/;
// Booking HTML page
const BOOKING_PAGE_RE = /^\/classes$/;

const FORWARDED_HEADERS = [
  "content-type",
  "x-request-id",
  "traceparent",
  "idempotency-key",
];

export function isBookingRoute(pathname: string): boolean {
  return BOOKING_API_RE.test(pathname) || BOOKING_PAGE_RE.test(pathname);
}

export async function handleBookingRoute(
  request: Request,
  env: Env,
  requestId: string,
  pathname: string,
): Promise<Response> {
  const allowedMethods = ["GET", "POST"];
  if (!allowedMethods.includes(request.method)) {
    return errorResponse("unsupported", "Method not allowed", 405, requestId);
  }

  if (!env.BOOKING_WORKER) {
    return errorResponse("internal_error", "Booking service unavailable", 503, requestId);
  }

  const headers = new Headers();
  headers.set("x-request-id", requestId);
  for (const name of FORWARDED_HEADERS) {
    if (name === "x-request-id") continue;
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  const url = new URL(request.url);
  const target = new URL(pathname + url.search, "https://booking.internal");

  try {
    const fetchInit: RequestInit = {
      method: request.method,
      headers,
    };
    if (request.method === "POST") {
      fetchInit.body = request.body;
    }
    const downstream = await env.BOOKING_WORKER.fetch(target.toString(), fetchInit);
    return new Response(downstream.body, {
      status: downstream.status,
      headers: downstream.headers,
    });
  } catch {
    return errorResponse("internal_error", "Booking service unavailable", 503, requestId);
  }
}