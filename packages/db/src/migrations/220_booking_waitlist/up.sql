-- 220_booking_waitlist
-- Booking waitlist — queue of visitors waiting for a spot to open
-- Bounded context: booking
-- Idempotent: uses IF NOT EXISTS throughout.
-- schema booking: Booking bounded context — owns class definitions, reservations, and waitlist.

-- ============================================================
-- Booking waitlist: entries for full classes, ordered by position.
-- ============================================================

CREATE TABLE IF NOT EXISTS booking_waitlist (
  id              TEXT        PRIMARY KEY,
  class_id        TEXT        NOT NULL,
  name            TEXT        NOT NULL,
  email           TEXT        NOT NULL,
  position        INTEGER     NOT NULL,
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Index for counting and ordering waitlist entries per class
CREATE INDEX IF NOT EXISTS booking_waitlist_class_idx
  ON booking_waitlist (class_id, position);

-- table booking_waitlist: Waitlist entries for full classes.
-- column booking_waitlist.id: Unique waitlist identifier, prefixed bw_.
-- column booking_waitlist.class_id: Reference to booking_classes.id.
-- column booking_waitlist.name: Guest's name on the waitlist.
-- column booking_waitlist.email: Guest's email for future notification.
-- column booking_waitlist.position: 1-based position in the class's waitlist queue.
-- column booking_waitlist.created_at: ISO 8601 timestamp.