# yoga-bookings — design

## 1. The resource

Three new tables under the `booking_` prefix, stored in the existing D1 database per environment.

```
booking_classes
  id              text        bc_… , unique across the environment
  name            text        e.g. "Vinyasa Flow"
  day_of_week     integer     0=Sunday, 1=Monday … 6=Saturday
  time            text        HH:MM 24-hour format, e.g. "09:30"
  capacity        integer     total spots
  created_at      text        ISO 8601

booking_reservations
  id              text        br_… , unique
  class_id        text        FK → booking_classes.id
  name            text        guest's name
  email           text        guest's email
  created_at      text        ISO 8601

booking_waitlist
  id              text        bw_… , unique
  class_id        text        FK → booking_classes.id
  name            text        guest's name
  email           text        guest's email
  position        integer     order in the waitlist (1-based)
  created_at      text        ISO 8601
```

**Design choice: capacity is a fixed integer on the class, not a separate counter.** The available spots are computed as `capacity - COUNT(reservations)`. This avoids a separate counter that can drift from the reservation count. The cost is that every "list classes" query also counts reservations — negligible at the scale of a single studio's schedule.

**Design choice: no auth.** The booking flow is entirely guest-facing. A visitor provides their name and email to book. No session, no cookie, no OAuth. This keeps the surface simple and the integration with the existing identity worker unnecessary.

## 2. The API

All routes are served by a new `apps/booking-worker`, reached through `apps/api-edge` via service binding. Responses follow the baseline's `{ data, meta }` envelope.

```
GET    /v1/classes
  Returns all classes grouped by day_of_week, each with:
  - id, name, day_of_week, time, capacity
  - available_spots (capacity - COUNT of reservations)
  - waitlist_count (COUNT of waitlist entries)

POST   /v1/classes/{classId}/reserve
  Body: { name: string, email: string }
  If available_spots > 0: creates a reservation, returns { reservationId, confirmed: true }
  If available_spots = 0: creates a waitlist entry, returns { reservationId, confirmed: false, waitlisted: true, position }
```

Error codes: `400` for invalid input (missing name/email, malformed email), `404` for an unknown class ID.

**Design choice: reserve and waitlist are one endpoint, distinguished by availability.** The caller does not need to check availability before posting — the server decides where the request lands. The response shape tells the caller what happened.

## 3. The console

No changes to `apps/web-console-next`. The booking page is a standalone HTML page served by the booking Worker, linked from a studio's public materials. It does not live inside the authenticated console.

## 4. Events, secrets, and integrations

No new events, secrets, or provider integrations. The existing D1 database stores all booking data. If a future milestone adds email notification for waitlist openings, it will use the existing notifications worker.

## 5. Out of scope

- **Authentication or user accounts.** A visitor books as a guest. No identity worker integration.
- **Admin management of classes.** Classes are seeded by the studio (manual D1 inserts or a future admin screen). This epic provides the visitor-facing booking surface only.
- **Email notifications.** No confirmation emails or waitlist-trigger emails are sent in this epic. The waitlist stores entries so a future integration can notify.
- **Cancellation flow.** A booked spot cannot be cancelled through this surface. The reservation stands until the class occurs.
- **Multiple studios/tenants.** The existing tenancy model is not extended to classes. One set of classes per environment.

## 6. Alternative considered: adding routes to the existing edge worker

**Rejected.** The edge worker (`apps/api-edge`) is the public entry point for the authenticated SaaS API. Mixing guest-facing booking routes into the same worker would require the edge to conditionally skip auth for those paths, adding complexity and a potential auth bypass surface. A dedicated `apps/booking-worker` keeps the security boundary clean: the edge routes `/v1/classes*` to the booking worker, which has no auth middleware at all.