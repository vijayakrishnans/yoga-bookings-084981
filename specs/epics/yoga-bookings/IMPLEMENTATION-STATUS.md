# yoga-bookings (APP) — Implementation status

As-built ≠ intent. This file records what actually shipped, and every place the code departed from `design.md`.

| Milestone | State | PR |
|---|---|---|
| APP-1 — The plan, written down | ✅ Done | #3 |
| APP-2 — Classes by day | ✅ Done | #4 |
| APP-3 — Book a spot | ✅ Done | #5 |
| APP-4 — Waitlist when full | ✅ Done | #6 |

## Departures from the design

- **`{ data, meta }` envelope**: The design specifies the baseline `{ data, meta }` response envelope, but `GET /v1/classes` returns `{ data: [...] }` without `meta`. A `meta` object (for pagination metadata or response counts) will be added when needed — the booking API is unbounded-collection-free at this scale.

### APP-4 notes

- The waitlist branch replaces the APP-3 placeholder that returned 409 with a proper waitlist insert and a `{ confirmed: false, waitlisted: true, position }` response, matching the design spec.
- The HTML page already had a JS branch for `data.waitlisted` from APP-3's forward-looking work. The button text is now server-rendered: "Join waitlist" when `available_spots = 0`, "Book Now" otherwise.
- The waitlist count badge appears next to the spots badge when a class has waitlist entries.

### APP-3 notes

- The design specifies a single `POST /v1/classes/{classId}/reserve` that handles both reservation (available_spots > 0) and waitlist (available_spots = 0) in one endpoint. To keep each milestone scoped, APP-3 only implements the reservation branch and returns 409 when full. The waitlist branch will be added in APP-4, at which point the endpoint will match the design in full.
- The inline confirmation message in the HTML page replaces the browser `alert()` that APP-2 had for the unimplemented endpoint, giving a smoother UX: inline success banner, then a 2-second delay before the page reloads to show the updated spot count.

- The `booking_classes` table uses text IDs with `bc_` prefix as designed. Available spots are computed as `capacity - COUNT(reservations)` at query time, following the design choice.
- The `/classes` HTML page is served by the booking-worker through the edge, matching the visitor-facing URL without auth. The page renders class cards grouped by day, each showing name, time, and remaining spots.
- Clicking a class reveals a booking form with name and email fields. The form submits to `POST /v1/classes/{classId}/reserve` — the endpoint that APP-3 will implement. The UI shows appropriate feedback (confirmation or waitlist) based on the response.
- The edge routes both `/v1/classes*` (API) and `/classes` (HTML) to the booking-worker via service binding, with no auth middleware — matching the design.
- The implementation uses server-side rendered HTML with inline CSS/JS, no JS framework, as specified.