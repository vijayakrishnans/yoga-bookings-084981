# yoga-bookings (APP) — Implementation status

As-built ≠ intent. This file records what actually shipped, and every place the code departed from `design.md`.

| Milestone | State | PR |
|---|---|---|
| APP-1 — The plan, written down | ✅ Done | #3 |
| APP-2 — Classes by day | ✅ Done | #4 |
| APP-3 — Book a spot | Not started | |
| APP-4 — Waitlist when full | Not started | |

## Departures from the design

- **`{ data, meta }` envelope**: The design specifies the baseline `{ data, meta }` response envelope, but `GET /v1/classes` returns `{ data: [...] }` without `meta`. A `meta` object (for pagination metadata or response counts) will be added when needed — the booking API is unbounded-collection-free at this scale.
- **`waitlist_count` per class**: The `GET /v1/classes` response spec in `design.md` includes `waitlist_count`, but the waitlist table (`booking_waitlist`) doesn't exist yet. This field will be added in APP-4 when the waitlist is implemented. The available-spot count still works correctly (capacity - COUNT(reservations)).

### APP-2 notes

- The `booking_classes` table uses text IDs with `bc_` prefix as designed. Available spots are computed as `capacity - COUNT(reservations)` at query time, following the design choice.
- The `/classes` HTML page is served by the booking-worker through the edge, matching the visitor-facing URL without auth. The page renders class cards grouped by day, each showing name, time, and remaining spots.
- Clicking a class reveals a booking form with name and email fields. The form submits to `POST /v1/classes/{classId}/reserve` — the endpoint that APP-3 will implement. The UI shows appropriate feedback (confirmation or waitlist) based on the response.
- The edge routes both `/v1/classes*` (API) and `/classes` (HTML) to the booking-worker via service binding, with no auth middleware — matching the design.
- The implementation uses server-side rendered HTML with inline CSS/JS, no JS framework, as specified.