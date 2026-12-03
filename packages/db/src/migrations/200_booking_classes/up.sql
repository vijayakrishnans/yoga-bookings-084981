-- 200_booking_classes
-- Booking persistence foundation — class schedule table with demo data
-- Bounded context: booking
-- Idempotent: uses IF NOT EXISTS throughout.
-- No cross-context foreign keys.
-- schema booking: Booking bounded context — owns class definitions, reservations, and waitlist.

-- ============================================================
-- Booking classes: available yoga classes in the weekly schedule.
-- ============================================================

CREATE TABLE IF NOT EXISTS booking_classes (
  id              TEXT        PRIMARY KEY,
  name            TEXT        NOT NULL,
  day_of_week     INTEGER     NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  time            TEXT        NOT NULL,
  capacity        INTEGER     NOT NULL CHECK (capacity > 0),
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Index for listing classes by day
CREATE INDEX IF NOT EXISTS booking_classes_day_idx
  ON booking_classes (day_of_week, time);

-- table booking_classes: Yoga class schedule entries.
-- column booking_classes.id: Unique class identifier, prefixed bc_.
-- column booking_classes.name: Human-readable class name, e.g. "Vinyasa Flow".
-- column booking_classes.day_of_week: 0=Sunday, 1=Monday … 6=Saturday.
-- column booking_classes.time: HH:MM 24-hour format, e.g. "09:30".
-- column booking_classes.capacity: Total available spots for the class.
-- column booking_classes.created_at: ISO 8601 timestamp.

-- ============================================================
-- Demo data: Seed a weekly yoga class schedule.
-- ============================================================

INSERT OR IGNORE INTO booking_classes (id, name, day_of_week, time, capacity) VALUES
  ('bc_monday_morning', 'Vinyasa Flow', 1, '09:30', 20),
  ('bc_monday_evening', 'Yin Yoga', 1, '18:00', 15),
  ('bc_tuesday_evening', 'Hatha Yoga', 2, '17:00', 25),
  ('bc_wednesday_morning', 'Vinyasa Flow', 3, '09:30', 20),
  ('bc_wednesday_evening', 'Restorative Yoga', 3, '18:00', 12),
  ('bc_thursday_evening', 'Hatha Yoga', 4, '17:00', 25),
  ('bc_friday_morning', 'Morning Flow', 5, '07:00', 15),
  ('bc_saturday_morning', 'Weekend Vinyasa', 6, '10:00', 20);