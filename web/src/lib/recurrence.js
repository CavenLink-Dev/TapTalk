/**
 * Recurrence helpers.
 * Materialises a "forever" recurring shift into concrete dates within a horizon.
 *
 * For storage simplicity, when an owner schedules a recurring shift we create
 * one Shift row per occurrence *within the next N weeks* and tag it with a
 * shared recurrence_id + the recurrence_rule. A nightly/weekly top-up can
 * extend the horizon; stopping the series flips `stopped_at` on the master.
 */

const HORIZON_WEEKS = 12; // schedule 12 weeks ahead

export function generateOccurrences({ rule, startDate, startTime, endTime, weeksAhead = HORIZON_WEEKS }) {
  const occurrences = [];
  if (!rule || !rule.days_of_week?.length) return occurrences;

  const stepWeeks = rule.frequency === 'fortnightly' ? 2 : 1;
  const start = new Date(`${startDate}T00:00:00`);
  const until = rule.until ? new Date(`${rule.until}T23:59:59`) : null;
  const horizonEnd = new Date(start);
  horizonEnd.setDate(horizonEnd.getDate() + weeksAhead * 7);

  // Walk week-by-week (or fortnight)
  for (let w = 0; w < weeksAhead; w += stepWeeks) {
    rule.days_of_week.forEach(dow => {
      const occurrence = new Date(start);
      const baseDow = start.getDay();
      const diff = (dow - baseDow + 7) % 7;
      occurrence.setDate(start.getDate() + w * 7 + diff);

      if (until && occurrence > until) return;
      if (occurrence > horizonEnd) return;
      if (occurrence < start) return;

      const yyyy = occurrence.getFullYear();
      const mm = String(occurrence.getMonth() + 1).padStart(2, '0');
      const dd = String(occurrence.getDate()).padStart(2, '0');
      const dateStr = `${yyyy}-${mm}-${dd}`;

      const startIso = new Date(`${dateStr}T${startTime}:00`);
      let endIso = new Date(`${dateStr}T${endTime}:00`);
      if (endIso <= startIso) endIso = new Date(endIso.getTime() + 24 * 3600000); // overnight

      occurrences.push({ start_time: startIso.toISOString(), end_time: endIso.toISOString() });
    });
  }
  // De-dupe + sort
  const seen = new Set();
  return occurrences
    .filter(o => (seen.has(o.start_time) ? false : (seen.add(o.start_time), true)))
    .sort((a, b) => new Date(a.start_time) - new Date(b.start_time));
}

export function newRecurrenceId() {
  return `rec_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}