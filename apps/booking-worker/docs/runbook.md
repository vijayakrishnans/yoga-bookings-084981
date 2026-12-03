# booking-worker — runbook

## Health

The worker responds to `GET /health` with a JSON status object.

## Logging

Standard Cloudflare Workers logging — `console.log` statements appear in the Cloudflare dashboard under Workers & Pages > booking-worker.

## Common issues

| Symptom | Likely cause |
|---|---|
| 503 on any route | D1 database binding missing or database unreachable |
| Empty class list | `booking_classes` table has no rows — run the 200_booking_classes migration |
| Edge returns 404 for `/classes` | Edge routing not configured — need to add `BOOKING_WORKER` binding to `api-edge` and route `/classes` through it |