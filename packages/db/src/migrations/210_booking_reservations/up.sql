-- 210_booking_reservations
-- Booking reservations — confirmed spot bookings against classes
-- Bounded context: booking
-- Idempotent: uses IF NOT EXISTS throughout.
-- schema booking: Booking bounded context — owns class definitions, reservations, and waitlist.

-- ============================================================
-- Booking reservations: confirmed spots booked by visitors.
-- ============================================================

CREATE TABLE IF NOT EXISTS booking_reservations (
  id              TEXT        PRIMARY KEY,
  class_id        TEXT        NOT NULL,
  name            TEXT        NOT NULL,
  email           TEXT        NOT NULL,
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Index for counting reservations per class (availability query)
CREATE INDEX IF NOT EXISTS booking_reservations_class_idx
  ON booking_reservations (class_id);

-- table booking_reservations: Confirmed spot reservations for yoga classes.
-- column booking_reservations.id: Unique reservation identifier, prefixed br_.
-- column booking_reservations.class_id: Reference to booking_classes.id.
-- column booking_reservations.name: Guest's name who booked.
-- column booking_reservations.email: Guest's email address.
-- column booking_reservations.created_at: ISO 8601 timestamp.