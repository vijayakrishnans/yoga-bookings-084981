# booking-worker — architecture

A `cloudflare-worker-turbo` component: TypeScript built by the turbo pipeline from `apps/booking-worker`, deployed per environment by its CI lane.

## Bindings and wiring

- **D1 binding** → `PLATFORM_DB` — shared platform database for reading class data
- **Wired configuration** (resolved at deploy time from job-output secrets): `WIRING_CLOUDFLARE_D1_STAGE`, `WIRING_CLOUDFLARE_D1_PROD`

No service bindings in or out — this worker is leaf-boundary within the fleet.

## Boundaries

This Worker owns its bounded context: class definitions, reservations, and waitlist data. It is reached through the edge worker which routes `/v1/classes*` and `/classes` paths to it.