# Epic: yoga-bookings (EP-1)

**Yoga bookings has no public booking page — a studio cannot let visitors see classes by day, check availability, and book a spot without staff intervention. This epic builds a standalone booking flow: a page that lists classes grouped by day, a form to reserve a spot that reduces the available count, and a waitlist that activates when a class is full.**

This epic adds a new bounded context to the existing SaaS: a lightweight booking surface that the edge routes to. No sign-in required — a visitor browses and books as a guest. The existing identity, billing, and admin Workers are untouched. The booking data lives in a new set of D1 tables prefixed `booking_`.

## Status

| Field | Value |
|-------|-------|
| Status | Draft |
| Cluster | **APP** (APP-1–APP-4) |
| Owner(s) | New: `apps/booking-worker` (resource) · `packages/contracts` (wire) |
| Builds on | `cirrus baseline-v1` — adds a new bounded context; no existing worker is modified |
| Changes | Adds a booking Worker, contracts for class/booking/waitlist types, and a standalone booking page served through the edge |
| Decisions locked | (1) Guest-only booking, no auth. (2) Single D1 table set with `booking_` prefix. (3) Waitlist is first-in-first-out. |
| Gate | APP-1 is the spec (this doc set). APP-2 is the first user-visible change. |
| Shipped as | |

## Read order

1. `design.md` — the resource, the routes, the surfaces, what is out of scope
2. `implementation-plan.md` — the milestones and what "done" means for each
3. `risks-and-open-questions.md` — what could go wrong and what was decided
4. `IMPLEMENTATION-STATUS.md` — what actually shipped (kept distinct from intent)

## Milestones at a glance

| Milestone | What it lands | Done when |
|---|---|---|
| APP-1 — The plan, written down | this doc set | merged and pushed with `orun spec push` |
| APP-2 — Classes by day | A page listing classes grouped by day with time, capacity and a book button | A visitor sees classes grouped by day; each class shows name, time, remaining spots; clicking a class opens a booking form with name and email |
| APP-3 — Book a spot | Submitting the booking form reserves a spot and confirms it | Filling the form and submitting reserves a spot; the available count drops; a confirmation message appears on the page |
| APP-4 — Waitlist when full | When a class has no spots left, a visitor joins a waitlist | A class with zero spots shows "Join waitlist" instead of "Book"; submitting adds the person; the page shows waitlist size |