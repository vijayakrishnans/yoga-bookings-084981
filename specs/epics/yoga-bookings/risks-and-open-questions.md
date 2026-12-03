# yoga-bookings — risks and open questions

Each entry is a letter, a title, and a state: **RISK** (open, with a mitigation), **RESOLVED** (decided; say what and why), **ACCEPTED** (a cost we carry knowingly), **SETTLED** (decided for now; revisit on a stated cadence).

## APP-A — Race condition on the last spot (RISK, mitigated)

**What could go wrong:** Two visitors submit the booking form for the same class at the same time when only one spot remains. Without a transaction, both see `available_spots = 1` and both create a reservation, overfilling the class.

**Mitigation:** The reserve endpoint uses a single D1 statement with `RETURNING` and a conditional insert (`INSERT INTO booking_reservations ... WHERE (SELECT capacity - COUNT(*) FROM booking_reservations WHERE class_id = ?) > 0`). D1 has no interactive transactions, but a single statement with a subquery is atomic. The response tells the caller whether the reservation was created or the class filled while they waited.

## APP-B — D1 query latency for the class listing (ACCEPTED)

**The cost:** `GET /v1/classes` counts reservations per class with a subquery for every class row. At a studio's scale (tens of classes, hundreds of reservations), this is negligible. At thousands of concurrent visitors hitting the listing page, the subquery cost accumulates.

**Why carrying it is the right trade:** A studio's class schedule is small (10–30 classes per week). The subquery is correct by construction and avoids a separate counter that can drift. If a studio ever sees traffic that makes this slow, a materialised `available_spots` counter on the class row is a one-column migration.

## APP-C — No email notifications for waitlist (ACCEPTED)

**The cost:** A visitor who joins the waitlist has no way to know when a spot opens. They must check back manually.

**Why carrying it is the right trade:** Email notifications require the existing notifications worker, a Cloudflare Email Service integration, and a template. Adding all of that in the same epic would triple the scope. The waitlist data is stored with position, so a future notification milestone can iterate over waitlist entries in order and email the next person when a reservation is cancelled. That milestone is named in `design.md` as out of scope; this epic is the booking surface, not the notification system.

## APP-D — Guest data: no way to contact a booker (RESOLVED)

**The question:** If a class is cancelled, how does the studio contact everyone who booked?

**Decision:** The booking form collects email. The studio can query `booking_reservations` directly in the D1 console or through a future admin screen. This epic does not build the admin screen or a bulk-notification flow. The email is stored; using it is a future concern.

## APP-E — Seeding demo data (RESOLVED)

**The question:** How do reviewers and the studio see the booking page working without a way to create classes through the UI?

**Decision:** The D1 migration for APP-2 includes a seed step that inserts 6–8 demo classes across the week (e.g. "Vinyasa Flow Mon 09:30", "Hatha Yoga Wed 17:00"). These classes exist in every environment the migration runs in. A future admin milestone can add CRUD for classes; until then, the seed data is the data.