import type { Env } from "../env.js";

interface ClassRow {
  id: string;
  name: string;
  day_of_week: number;
  time: string;
  capacity: number;
  available_spots: number;
  waitlist_count: number;
  created_at: string;
}

interface DayGroup {
  day: string;
  classes: Array<{
    id: string;
    name: string;
    time: string;
    capacity: number;
    available_spots: number;
    waitlist_count: number;
  }>;
}

const DAY_NAMES = [
  "Sunday", "Monday", "Tuesday", "Wednesday",
  "Thursday", "Friday", "Saturday",
];

export async function handleClasses(env: Env): Promise<Response> {
  if (!env.PLATFORM_DB) {
    return Response.json(
      { error: "internal_error", message: "Database unavailable" },
      { status: 503 },
    );
  }

  const result = await env.PLATFORM_DB.prepare(`
    SELECT
      bc.id,
      bc.name,
      bc.day_of_week,
      bc.time,
      bc.capacity,
      bc.capacity - COALESCE(br.reservation_count, 0) AS available_spots,
      COALESCE(bw.waitlist_count, 0) AS waitlist_count,
      bc.created_at
    FROM booking_classes bc
    LEFT JOIN (
      SELECT class_id, COUNT(*) AS reservation_count
      FROM booking_reservations
      GROUP BY class_id
    ) br ON br.class_id = bc.id
    LEFT JOIN (
      SELECT class_id, COUNT(*) AS waitlist_count
      FROM booking_waitlist
      GROUP BY class_id
    ) bw ON bw.class_id = bc.id
    ORDER BY bc.day_of_week, bc.time
  `).all<ClassRow>();

  if (!result.success) {
    return Response.json(
      { error: "internal_error", message: "Query failed" },
      { status: 500 },
    );
  }

  // Group by day of week
  const grouped: DayGroup[] = [];
  let currentDay: number | null = null;
  let currentGroup: DayGroup | null = null;

  for (const row of result.results) {
    if (row.day_of_week !== currentDay) {
      currentDay = row.day_of_week;
      currentGroup = {
        day: DAY_NAMES[currentDay] ?? `Day ${currentDay}`,
        classes: [],
      };
      grouped.push(currentGroup);
    }
    currentGroup!.classes.push({
      id: row.id,
      name: row.name,
      time: row.time,
      capacity: row.capacity,
      available_spots: row.available_spots,
      waitlist_count: row.waitlist_count,
    });
  }

  return Response.json({ data: grouped }, {
    headers: { "content-type": "application/json" },
  });
}