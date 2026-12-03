# booking-worker

Cloudflare Worker for the Booking bounded context — class listing and reservation surface.

Part of the yoga-bookings-084981 runtime: a Cloudflare Worker deployed per environment (`stage`, `prod`; `dev` is verify-only). Not publicly routable — reached only through `api-edge` service bindings.

## Routes

- `GET /v1/classes` — Returns classes grouped by day of week, each with name, time, capacity and available spots
- `GET /classes` — Standalone HTML page listing classes grouped by day
- `GET /` — Same as `/classes`

## Environment

- `PLATFORM_DB` — D1 database binding (shared platform database)
- `ENVIRONMENT` — Deployment environment name