/**
 * HoursWorkedSummary — a single horizontal bar showing scheduled hours
 * Today / This Week / This Fortnight for the currently visible day's shifts.
 *
 * Sits between the calendar and the shift list. Counts scheduled
 * end-start time so it answers: "how much am I going to be working?"
 */
import { useMemo } from 'react';

function hoursBetween(a, b) {
  if (!a || !b) return 0;
  const ms = new Date(b) - new Date(a);
  return Math.max(0, ms / 3600000);
}
function startOfDay(d) { const x = new Date(d); x.setHours(0,0,0,0); return x; }
function startOfWeek(d) {
  // Monday-start week (AU)
  const x = startOfDay(d);
  const day = x.getDay();
  x.setDate(x.getDate() + (day === 0 ? -6 : 1 - day));
  return x;
}

function Cell({ label, value }) {
  return (
    <div className="flex-1 min-w-0 text-center px-2">
      <p className="ios-caption uppercase tracking-wider text-muted-foreground/80">{label}</p>
      <p className="ios-title-1 tabular text-foreground leading-tight mt-0.5">
        {value.toFixed(1)}<span className="text-muted-foreground text-[14px] font-medium ml-0.5">h</span>
      </p>
    </div>
  );
}

export default function HoursWorkedSummary({ shifts, referenceDate }) {
  const totals = useMemo(() => {
    const ref = referenceDate || new Date();
    const today = startOfDay(ref);
    const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
    const weekStart = startOfWeek(ref);
    const weekEnd = new Date(weekStart); weekEnd.setDate(weekEnd.getDate() + 7);
    const fortnightStart = new Date(weekStart); // fortnight = this week + next week
    const fortnightEnd = new Date(weekStart); fortnightEnd.setDate(fortnightEnd.getDate() + 14);

    let t = 0, w = 0, f = 0;
    (shifts || []).forEach((s) => {
      if (!s.start_time || !s.end_time) return;
      const start = new Date(s.start_time);
      const h = hoursBetween(s.start_time, s.end_time);
      if (start >= today && start < tomorrow) t += h;
      if (start >= weekStart && start < weekEnd) w += h;
      if (start >= fortnightStart && start < fortnightEnd) f += h;
    });
    return { today: t, week: w, fortnight: f };
  }, [shifts, referenceDate]);

  return (
    <div
      className="mx-4 my-3 rounded-2xl overflow-hidden flex items-stretch"
      style={{
        background: 'hsl(var(--card) / 0.7)',
        backdropFilter: 'saturate(180%) blur(20px)',
        WebkitBackdropFilter: 'saturate(180%) blur(20px)',
        border: '0.5px solid hsl(var(--border) / 0.7)',
        boxShadow: '0 1px 2px hsl(0 0% 0% / 0.04), 0 6px 16px hsl(0 0% 0% / 0.04)',
      }}
    >
      <div className="flex items-stretch flex-1 py-2.5 divide-x divide-border/60">
        <Cell label="Today" value={totals.today} />
        <Cell label="This Week" value={totals.week} />
        <Cell label="Fortnight" value={totals.fortnight} />
      </div>
    </div>
  );
}