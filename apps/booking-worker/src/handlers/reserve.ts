import type { Env } from "../env.js";

interface ClassRow {
  id: string;
  capacity: number;
}

// Bare-minimum email check — must contain exactly one @ with something before
// and after, and at least one dot in the domain part.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Extract a string field from an unknown body, returning undefined if absent
 * or not a string.
 */
function strField(body: unknown, key: string): string | undefined {
  if (typeof body !== "object" || body === null) return undefined;
  const val = (body as Record<string, unknown>)[key];
  return typeof val === "string" ? val : undefined;
}

export async function handleReserve(
  env: Env,
  classId: string,
  body: unknown,
): Promise<Response> {
  if (!env.PLATFORM_DB) {
    return Response.json(
      { error: "internal_error", message: "Database unavailable" },
      { status: 503 },
    );
  }

  // --- Validate input ---

  const name = strField(body, "name");
  const email = strField(body, "email");

  if (!name || typeof name !== "string" || name.trim().length === 0) {
    return Response.json(
      { error: "validation_error", message: "Name is required" },
      { status: 400 },
    );
  }

  if (!email || typeof email !== "string" || !EMAIL_RE.test(email)) {
    return Response.json(
      { error: "validation_error", message: "A valid email is required" },
      { status: 400 },
    );
  }

  // --- Check class exists ---

  const classResult = await env.PLATFORM_DB.prepare(
    "SELECT id, capacity FROM booking_classes WHERE id = ?",
  ).bind(classId).first<ClassRow>();

  if (!classResult) {
    return Response.json(
      { error: "not_found", message: "Class not found" },
      { status: 404 },
    );
  }

  // --- Check availability ---

  const countResult = await env.PLATFORM_DB.prepare(
    "SELECT COUNT(*) AS cnt FROM booking_reservations WHERE class_id = ?",
  ).bind(classId).first<{ cnt: number }>();

  const reservationCount = countResult?.cnt ?? 0;
  const availableSpots = classResult.capacity - reservationCount;

  if (availableSpots <= 0) {
    // Class is full — add to waitlist instead

    // Determine the next position
    const waitlistCountResult = await env.PLATFORM_DB.prepare(
      "SELECT COUNT(*) AS cnt FROM booking_waitlist WHERE class_id = ?",
    ).bind(classId).first<{ cnt: number }>();

    const nextPosition = (waitlistCountResult?.cnt ?? 0) + 1;
    const waitlistId = `bw_${crypto.randomUUID()}`;

    const insertResult = await env.PLATFORM_DB.prepare(
      "INSERT INTO booking_waitlist (id, class_id, name, email, position) VALUES (?, ?, ?, ?, ?)",
    ).bind(waitlistId, classId, name.trim(), email.trim(), nextPosition).run();

    if (!insertResult.success) {
      return Response.json(
        { error: "internal_error", message: "Failed to join waitlist" },
        { status: 500 },
      );
    }

    return Response.json({
      confirmed: false,
      waitlisted: true,
      position: nextPosition,
    }, {
      headers: { "content-type": "application/json" },
    });
  }

  // --- Create reservation ---

  const reservationId = `br_${crypto.randomUUID()}`;
  const insertResult = await env.PLATFORM_DB.prepare(
    "INSERT INTO booking_reservations (id, class_id, name, email) VALUES (?, ?, ?, ?)",
  ).bind(reservationId, classId, name.trim(), email.trim()).run();

  if (!insertResult.success) {
    return Response.json(
      { error: "internal_error", message: "Failed to create reservation" },
      { status: 500 },
    );
  }

  return Response.json({
    confirmed: true,
    reservationId,
  }, {
    headers: { "content-type": "application/json" },
  });
}