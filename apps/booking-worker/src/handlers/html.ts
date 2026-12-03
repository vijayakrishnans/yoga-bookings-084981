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

const DAY_NAMES = [
  "Sunday", "Monday", "Tuesday", "Wednesday",
  "Thursday", "Friday", "Saturday",
];

export async function handleHtmlPage(env: Env): Promise<Response> {
  if (!env.PLATFORM_DB) {
    return renderErrorPage("Database unavailable. Please try again later.");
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
    return renderErrorPage("Could not load classes. Please try again.");
  }

  // Group by day of week
  const days: Map<number, ClassRow[]> = new Map();
  for (const row of result.results) {
    const list = days.get(row.day_of_week) ?? [];
    list.push(row);
    days.set(row.day_of_week, list);
  }

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Yoga Classes</title>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    line-height: 1.6;
    color: #1a1a2e;
    background: #f8f9fa;
    min-height: 100vh;
  }
  header {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: #fff;
    padding: 2.5rem 1rem;
    text-align: center;
  }
  header h1 { font-size: 1.75rem; font-weight: 700; margin-bottom: 0.25rem; }
  header p { font-size: 0.95rem; opacity: 0.9; }
  main { max-width: 720px; margin: 2rem auto; padding: 0 1rem; }
  .day-group { margin-bottom: 2rem; }
  .day-group h2 {
    font-size: 1.1rem;
    font-weight: 600;
    color: #667eea;
    margin-bottom: 0.75rem;
    padding-bottom: 0.5rem;
    border-bottom: 2px solid #e2e8f0;
  }
  .class-card {
    background: #fff;
    border-radius: 8px;
    padding: 1rem;
    margin-bottom: 0.5rem;
    box-shadow: 0 1px 3px rgba(0,0,0,0.08);
    cursor: pointer;
    transition: box-shadow 0.15s;
  }
  .class-card:hover { box-shadow: 0 2px 8px rgba(0,0,0,0.12); }
  .class-card .name { font-weight: 600; font-size: 1rem; }
  .class-card .meta {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 0.25rem;
    font-size: 0.85rem;
    color: #64748b;
  }
  .class-card .spots {
    display: inline-block;
    padding: 0.1rem 0.5rem;
    border-radius: 999px;
    font-weight: 600;
    font-size: 0.75rem;
  }
  .spots.available { background: #dcfce7; color: #166534; }
  .spots.full { background: #fee2e2; color: #991b1b; }
  .spots.waitlist { background: #e0e7ff; color: #3730a3; margin-left: 0.25rem; }
  .booking-form {
    display: none;
    background: #f1f5f9;
    border-radius: 8px;
    padding: 1rem;
    margin-top: 0.5rem;
    margin-bottom: 0.5rem;
  }
  .booking-form.open { display: block; }
  .booking-form label { font-size: 0.85rem; font-weight: 500; color: #334155; display: block; margin-bottom: 0.25rem; }
  .booking-form input {
    width: 100%;
    padding: 0.5rem 0.75rem;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    font-size: 0.9rem;
    margin-bottom: 0.75rem;
  }
  .booking-form input:focus { outline: 2px solid #667eea; outline-offset: -1px; }
  .booking-form button {
    background: #667eea;
    color: #fff;
    border: none;
    padding: 0.5rem 1.25rem;
    border-radius: 6px;
    font-size: 0.9rem;
    cursor: pointer;
    font-weight: 500;
    width: 100%;
  }
  .booking-form button:hover { background: #5a6fd6; }
  .booking-form .cancel {
    background: transparent;
    color: #64748b;
    margin-top: 0.5rem;
    font-size: 0.8rem;
    cursor: pointer;
    text-align: center;
    display: block;
    border: none;
    width: 100%;
    padding: 0.25rem;
  }
  #booking-message {
    display: none;
    padding: 1rem;
    border-radius: 8px;
    margin-bottom: 1rem;
    font-size: 0.95rem;
  }
  #booking-message.success {
    display: block;
    background: #dcfce7;
    color: #166534;
    border-left: 4px solid #166534;
  }
  #booking-message.error {
    display: block;
    background: #fee2e2;
    color: #991b1b;
    border-left: 4px solid #991b1b;
  }
  #booking-message.info {
    display: block;
    background: #e0e7ff;
    color: #334155;
    border-left: 4px solid #667eea;
  }
</style>
</head>
<body>
<header>
  <h1>Yoga Classes</h1>
  <p>Browse our weekly schedule and book your spot</p>
</header>
<main>
<div id="booking-message"></div>${Array.from(days.entries()).map(([dayNum, classes]) => `
  <div class="day-group">
    <h2>${DAY_NAMES[dayNum] ?? `Day ${dayNum}`}</h2>
    ${classes.map(cls => `
    <div class="class-card" onclick="toggleForm('${cls.id}')">
      <div class="name">${escHtml(cls.name)}</div>
      <div class="meta">
        <span>${escHtml(cls.time)}</span>
        <span>
          <span class="spots ${cls.available_spots > 0 ? 'available' : 'full'}">
            ${cls.available_spots > 0 ? `${cls.available_spots} / ${cls.capacity} spots` : 'Full'}
          </span>
          ${cls.waitlist_count > 0 ? `<span class="spots waitlist">${cls.waitlist_count} on waitlist</span>` : ''}
        </span>
      </div>
    </div>
    <div class="booking-form" id="form-${cls.id}">
      <label for="name-${cls.id}">Your name</label>
      <input type="text" id="name-${cls.id}" name="name" placeholder="Enter your name" required>
      <label for="email-${cls.id}">Email</label>
      <input type="email" id="email-${cls.id}" name="email" placeholder="you@example.com" required>
      <button onclick="bookClass('${cls.id}')">${cls.available_spots > 0 ? 'Book Now' : 'Join waitlist'}</button>
      <button class="cancel" onclick="toggleForm('${cls.id}')">Cancel</button>
    </div>
    `).join('\n    ')}
  </div>
`).join('\n')}
</main>
<script>
function showMessage(text, type) {
  var el = document.getElementById('booking-message');
  el.textContent = text;
  el.className = type;
}
function toggleForm(id) {
  var form = document.getElementById('form-' + id);
  form.classList.toggle('open');
  showMessage('', '');
}
function bookClass(classId) {
  var form = document.getElementById('form-' + classId);
  var name = form.querySelector('input[name="name"]').value;
  var email = form.querySelector('input[name="email"]').value;
  if (!name || !email) { showMessage('Please fill in your name and email.', 'error'); return; }
  var btn = form.querySelector('button');
  btn.disabled = true;
  btn.textContent = 'Booking…';
  showMessage('Submitting your booking…', 'info');
  fetch('/v1/classes/' + classId + '/reserve', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: name, email: email })
  })
  .then(function(r) { return r.json(); })
  .then(function(data) {
    if (data.confirmed) {
      showMessage('Booking confirmed! Your reservation ID: ' + data.reservationId, 'success');
      setTimeout(function() { window.location.reload(); }, 2000);
    } else if (data.waitlisted) {
      showMessage('Class is full. You\'ve been added to the waitlist at position ' + data.position + '.', 'info');
      setTimeout(function() { window.location.reload(); }, 2000);
    } else {
      showMessage('Booking failed: ' + (data.message || 'Unknown error'), 'error');
      btn.disabled = false;
      btn.textContent = 'Book Now';
    }
  })
  .catch(function() {
    showMessage('Could not complete booking. Please try again.', 'error');
    btn.disabled = false;
    btn.textContent = 'Book Now';
  });
}
</script>
</body>
</html>`;

  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function escHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function renderErrorPage(message: string): Response {
  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>Yoga Classes</title><style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; color: #1a1a2e; background: #f8f9fa; }
  .error { text-align: center; padding: 2rem; }
  .error h1 { font-size: 1.5rem; margin-bottom: 0.5rem; }
  .error p { color: #64748b; }
</style></head>
<body><div class="error"><h1>Something went wrong</h1><p>${escHtml(message)}</p></div></body>
</html>`;
  return new Response(html, {
    status: 503,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}