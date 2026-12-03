# yoga-bookings — implementation plan

Milestones land in order. Each is one task, one pull request, landed with `orun pr land`. A milestone is marked ✅ here when its "done when" list is true, and recorded in `IMPLEMENTATION-STATUS.md`.

## APP-1 — The plan, written down

This doc set, merged to `main` and attached to the epic with `orun spec push`.

**Done when**
- `specs/epics/yoga-bookings/README.md`, `design.md`, `implementation-plan.md`, `risks-and-open-questions.md` and `IMPLEMENTATION-STATUS.md` are on `main`
- `tasks/APP-1.TaskContract.yaml`, `tasks/APP-2.TaskContract.yaml`, `tasks/APP-3.TaskContract.yaml`, `tasks/APP-4.TaskContract.yaml` are on `main`
- `orun spec list --epic yoga-bookings` shows the five docs

## APP-2 — Classes by day

Create a new `apps/booking-worker` with a single route that lists classes grouped by day of the week. Add the `booking_classes` table via a new D1 migration. Serve a standalone HTML page through the edge that renders the class list. No auth, no JS framework — plain HTML rendered server-side.

**Done when**
- `GET /v1/classes` returns classes grouped by day, each with name, time, capacity and available spots
- A new D1 migration creates `booking_classes` and seeds a few demo classes
- A visitor browsing `https://<env>.workers.dev/classes` sees a page listing classes grouped by day
- Each class shows its name, time, and remaining spots
- Clicking a class opens a booking form with name and email fields
- `orun validate --intent intent.yaml` passes

## APP-3 — Book a spot

Add the `POST /v1/classes/{classId}/reserve` route and the `booking_reservations` table. The server validates input, checks availability, creates the reservation, and returns the result. The HTML page submits the form via POST, receives the response, and shows a confirmation.

**Done when**
- A new D1 migration creates `booking_reservations`
- `POST /v1/classes/{classId}/reserve` with valid body returns `{ confirmed: true, reservationId }` and inserts a row
- The class's available spots count drops by one (visible on the class listing page)
- The visitor sees a confirmation message on the page after booking
- Invalid input (missing name, missing email, bad email format) returns 400
- Unknown classId returns 404

## APP-4 — Waitlist when full

Add the `booking_waitlist` table and extend the reserve endpoint: when `available_spots = 0`, create a waitlist entry instead of a reservation. Update the HTML page: show "Join waitlist" when a class is full, and display the waitlist count.

**Done when**
- A new D1 migration creates `booking_waitlist`
- `POST /v1/classes/{classId}/reserve` with a full class returns `{ confirmed: false, waitlisted: true, position }` and inserts a waitlist row
- A class with zero spots shows "Join waitlist" instead of "Book"
- The page shows how many people are on the waitlist
- `GET /v1/classes` includes `waitlist_count` per class

## Sequencing note

The milestones are strictly sequential: APP-2 builds the data model and listing page, APP-3 adds the booking mutation and confirmation flow, APP-4 extends the mutation for the full-class case and updates the UI. Each milestone's PR can merge only after the previous one is on `main`. The D1 migrations are additive (new tables only, no schema changes to existing tables), so they do not conflict.