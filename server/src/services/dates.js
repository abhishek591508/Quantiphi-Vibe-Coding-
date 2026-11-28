import { fail } from "../errors.js";

// Calendar days are stored as YYYY-MM-DD strings and stepped in UTC.
// A Date parsed in local time would move a Tokyo morning onto the previous day
// on a machine in India. String dates never cross that boundary.

function assertIso(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw fail(400, "VALIDATION", "Use dates as YYYY-MM-DD.");
  }
}

export function addDay(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

export function eachDate(start, end) {
  assertIso(start);
  assertIso(end);
  if (start > end) {
    throw fail(400, "VALIDATION", "The end date is before the start date.");
  }

  const dates = [];
  let cursor = start;
  while (cursor <= end) {
    dates.push(cursor);
    if (dates.length > 45) {
      throw fail(400, "VALIDATION", "A trip can cover at most 45 days.");
    }
    cursor = addDay(cursor);
  }
  return dates;
}

function copyActivity(activity) {
  const plain = typeof activity.toObject === "function" ? activity.toObject() : activity;
  return {
    _id: plain._id,
    destinationId: plain.destinationId || null,
    title: plain.title,
    startTime: plain.startTime || "",
    notes: plain.notes || "",
    estimatedCost: plain.estimatedCost || 0,
    actualCost: plain.actualCost || 0,
  };
}

// Days that remain in the new range keep their activities and ids.
// Days outside the range are dropped. New dates start empty.
export function mergeDayPlan(existingDays, start, end) {
  const wanted = eachDate(start, end);
  const byDate = new Map(
    (existingDays || []).map((day) => [day.date, (day.activities || []).map(copyActivity)])
  );
  return wanted.map((date) => ({
    date,
    activities: byDate.get(date) || [],
  }));
}
