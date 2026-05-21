/**
 * lib/services/routine-planning.ts
 *
 * Pure helpers for My Day routine planning: sorting, grouping, progress,
 * labels, templates, and step ordering.  No React, no side-effects.
 */

import type { Routine, RoutineStep } from "@/types/database";

// ── Time-of-day constants ───────────────────────────────────────────────────

export const TOD_DEFAULT_HOUR: Record<string, number> = {
  morning: 8,
  afternoon: 12,
  evening: 18,
  night: 21,
};

/** Canonical display order for time-of-day sections. */
export const TOD_ORDER: Record<string, number> = {
  morning: 0,
  afternoon: 1,
  evening: 2,
  night: 3,
};

export const TOD_LABEL: Record<string, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
  night: "Night",
};

export const TOD_ICONS: Record<string, string> = {
  morning: "sunny",
  afternoon: "partly-sunny",
  evening: "moon",
  night: "star",
};

export const TOD_COLORS: Record<string, string> = {
  morning: "#FF9F0A",
  afternoon: "#30D158",
  evening: "#5E5CE6",
  night: "#007AFF",
};

// ── Time-of-day options ──────────────────────────────────────────────────────

export const TOD_OPTIONS: Array<{ key: string; label: string; icon: string }> =
  [
    { key: "morning", label: "Morning", icon: "sunny" },
    { key: "afternoon", label: "Afternoon", icon: "partly-sunny" },
    { key: "evening", label: "Evening", icon: "moon" },
    { key: "night", label: "Night", icon: "star" },
  ];

// ── Sort modes ──────────────────────────────────────────────────────────────

export type RoutineSortMode = "time" | "name" | "reminder";

export const ROUTINE_SORT_LABELS: Record<RoutineSortMode, string> = {
  time: "By Time",
  name: "By Name",
  reminder: "Reminders First",
};

// ── Scheduling helpers ──────────────────────────────────────────────────────

/** Effective scheduled hour for a routine. */
export function effectiveHour(r: Routine): number {
  return r.reminder_hour ?? TOD_DEFAULT_HOUR[r.time_of_day ?? "morning"] ?? 8;
}

/** Effective scheduled minute for a routine. */
export function effectiveMinute(r: Routine): number {
  return r.reminder_minute ?? 0;
}

// ── Formatting ──────────────────────────────────────────────────────────────

/** Format hour+minute into locale 12-hour string, or empty string for null. */
export function formatReminderTime(
  hour: number | null,
  minute: number | null,
): string {
  if (hour == null || minute == null) return "";
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

/** Format a single hour (0-23) into a locale 12-hour label. */
export function formatHour(h: number): string {
  const d = new Date();
  d.setHours(h, 0, 0, 0);
  return d.toLocaleTimeString([], { hour: "numeric", hour12: true });
}

/** "8:00 AM" for a routine, falling back to TOD default. */
export function routineTimeLabel(r: Routine): string {
  const h = effectiveHour(r);
  const m = effectiveMinute(r);
  return formatReminderTime(h, m);
}

// ── Sort ─────────────────────────────────────────────────────────────────────

/** Sort routines by scheduled hour → minute → name. */
export function sortRoutinesByTime(routines: Routine[]): Routine[] {
  return [...routines].sort((a, b) => {
    const ah = effectiveHour(a),
      bh = effectiveHour(b);
    const am = effectiveMinute(a),
      bm = effectiveMinute(b);
    if (ah !== bh) return ah - bh;
    if (am !== bm) return am - bm;
    return (a.name ?? "").localeCompare(b.name ?? "");
  });
}

/** Sort routines alphabetically A-Z (case-insensitive). */
export function sortRoutinesByName(routines: Routine[]): Routine[] {
  return [...routines].sort((a, b) =>
    (a.name ?? "").toLowerCase().localeCompare((b.name ?? "").toLowerCase()),
  );
}

/** Sort routines: reminder-enabled first, then by time. */
export function sortRoutinesByReminder(routines: Routine[]): Routine[] {
  return [...routines].sort((a, b) => {
    const ae = a.reminder_enabled ? 0 : 1;
    const be = b.reminder_enabled ? 0 : 1;
    if (ae !== be) return ae - be;
    return effectiveHour(a) - effectiveHour(b);
  });
}

/** Apply a sort mode to a list of routines. */
export function sortRoutines(
  routines: Routine[],
  mode: RoutineSortMode,
): Routine[] {
  switch (mode) {
    case "name":
      return sortRoutinesByName(routines);
    case "reminder":
      return sortRoutinesByReminder(routines);
    case "time":
    default:
      return sortRoutinesByTime(routines);
  }
}

// ── Grouping ─────────────────────────────────────────────────────────────────

export interface RoutineTODSection {
  key: string;
  title: string;
  data: Routine[];
}

/** Group routines into time-of-day sections in canonical order. */
export function groupRoutinesByTOD(routines: Routine[]): RoutineTODSection[] {
  const map = new Map<string, Routine[]>();
  for (const r of routines) {
    const tod = r.time_of_day ?? "morning";
    if (!map.has(tod)) map.set(tod, []);
    map.get(tod)!.push(r);
  }
  return ["morning", "afternoon", "evening", "night"]
    .filter((k) => map.has(k))
    .map((k) => ({ key: k, title: TOD_LABEL[k] ?? k, data: map.get(k)! }));
}

/** Map clock hour to morning / afternoon / evening / night bucket. */
export function scheduleSectionFromHour(hour: number): string {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

/** Group by scheduled time (reminder hour), sorted within each section. */
export function groupRoutinesByScheduleTime(
  routines: Routine[],
): RoutineTODSection[] {
  const map = new Map<string, Routine[]>();
  for (const r of routines) {
    const key = scheduleSectionFromHour(effectiveHour(r));
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(r);
  }
  return ["morning", "afternoon", "evening", "night"]
    .filter((k) => map.has(k))
    .map((k) => ({
      key: k,
      title: TOD_LABEL[k] ?? k,
      data: sortRoutinesByTime(map.get(k)!),
    }));
}

const REMINDER_FREQ_HOURS_LABEL: Record<number, string> = {
  2: "Every 2 hours",
  5: "Every 5 hours",
  12: "Every 12 hours",
  24: "Once a day",
};

/** Subtitle for list cards: reminder frequency or clock time. */
export function reminderCardLabel(
  r: Routine,
  scheduledLabel?: string | null,
): string {
  if (scheduledLabel) return scheduledLabel;
  if (!r.reminder_enabled) return "";
  const freq = r.reminder_weekdays?.[0];
  if (freq != null && freq > 0 && REMINDER_FREQ_HOURS_LABEL[freq]) {
    return REMINDER_FREQ_HOURS_LABEL[freq];
  }
  const at = routineTimeLabel(r);
  return at ? `Reminder at ${at}` : "Reminder on";
}

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

/** Goal deadline copy, e.g. "Due in 3 days". */
export function goalDueLabel(
  deadlineIso: string | null | undefined,
  now: Date = new Date(),
): string {
  if (!deadlineIso) return "";
  const deadline = new Date(`${deadlineIso}T12:00:00`);
  if (Number.isNaN(deadline.getTime())) return "";
  const days = Math.round(
    (startOfDay(deadline).getTime() - startOfDay(now).getTime()) / 86400000,
  );
  if (days < 0) return "Overdue";
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `Due in ${days} days`;
}

/** Progress [0,1] for goal ring from deadline (full when due/overdue). */
export function goalDeadlineProgress(
  deadlineIso: string | null | undefined,
  now: Date = new Date(),
): number {
  if (!deadlineIso) return 0;
  const deadline = new Date(`${deadlineIso}T12:00:00`);
  if (Number.isNaN(deadline.getTime())) return 0;
  const total = 14;
  const days = Math.round(
    (startOfDay(deadline).getTime() - startOfDay(now).getTime()) / 86400000,
  );
  if (days <= 0) return 1;
  if (days >= total) return 0.15;
  return Math.min(1, Math.max(0.15, 1 - days / total));
}

export type PlanKind = "goal" | "routine";

export type RoutinePlanFields = Routine & {
  plan_kind?: string | null;
  deadline_date?: string | null;
};

export function inferPlanKind(r: RoutinePlanFields, stepCount = 0): PlanKind {
  if (r.plan_kind === "goal" || r.plan_kind === "routine") {
    return r.plan_kind;
  }
  return stepCount > 0 ? "routine" : "goal";
}

// ── Progress ─────────────────────────────────────────────────────────────────

/** Progress fraction [0, 1]. Returns 0 when total is 0. */
export function progressFraction(completed: number, total: number): number {
  if (total === 0) return 0;
  return Math.min(1, Math.max(0, completed / total));
}

/** Human-readable progress label. */
export function progressLabel(completed: number, total: number): string {
  if (total === 0) return "No steps";
  if (completed >= total) return "All done!";
  return `${completed} of ${total} steps`;
}

/** One-liner summary for Today card, e.g. "3 routines · 2 with reminders". */
export function todaySummary(routines: Routine[]): string {
  const n = routines.length;
  if (n === 0) return "No routines yet";
  const rem = routines.filter((r) => r.reminder_enabled).length;
  const parts = [`${n} routine${n !== 1 ? "s" : ""}`];
  if (rem > 0) parts.push(`${rem} reminder${rem !== 1 ? "s" : ""}`);
  return parts.join(" · ");
}

// ── Visual accents ────────────────────────────────────────────────────────────

export function routineAccentColor(r: Routine, fallback = "#2541E6"): string {
  return TOD_COLORS[r.time_of_day ?? "morning"] ?? fallback;
}

export function routineTODIcon(r: Routine): string {
  return TOD_ICONS[r.time_of_day ?? "morning"] ?? "sunny";
}

// ── Steps ─────────────────────────────────────────────────────────────────────

/** Sort steps by `position`, with graceful fallback for legacy `step_number` data. */
export function sortedSteps(steps: RoutineStep[]): RoutineStep[] {
  return [...steps].sort((a, b) => {
    const ap =
      a.position ??
      (a as unknown as Record<string, number>)["step_number"] ??
      0;
    const bp =
      b.position ??
      (b as unknown as Record<string, number>)["step_number"] ??
      0;
    return ap - bp;
  });
}

// ── Templates ─────────────────────────────────────────────────────────────────

export interface RoutineTemplate {
  name: string;
  time_of_day: string;
  reminder_hour: number;
  steps: Array<{ title: string; instruction: string; emoji?: string }>;
}

export const ROUTINE_TEMPLATES: RoutineTemplate[] = [
  {
    name: "Morning Routine",
    time_of_day: "morning",
    reminder_hour: 7,
    steps: [
      { title: "Wake up", instruction: "Get out of bed", emoji: "☀️" },
      { title: "Brush teeth", instruction: "Brush for 2 minutes", emoji: "🦷" },
      { title: "Wash face", instruction: "Fresh water, pat dry", emoji: "🚿" },
      {
        title: "Get dressed",
        instruction: "Put on clothes for today",
        emoji: "👕",
      },
      {
        title: "Breakfast",
        instruction: "Eat and drink something",
        emoji: "🥣",
      },
    ],
  },
  {
    name: "Bedtime Routine",
    time_of_day: "night",
    reminder_hour: 20,
    steps: [
      { title: "Bath or shower", instruction: "Wash up", emoji: "🛁" },
      { title: "Brush teeth", instruction: "Brush before bed", emoji: "🦷" },
      { title: "Pyjamas on", instruction: "Put on pyjamas", emoji: "😴" },
      { title: "Relax", instruction: "Story, music, or quiet", emoji: "📖" },
      {
        title: "Lights out",
        instruction: "Sleep time. Good night!",
        emoji: "🌙",
      },
    ],
  },
  {
    name: "After School",
    time_of_day: "afternoon",
    reminder_hour: 15,
    steps: [
      { title: "Put bag away", instruction: "Hang up school bag", emoji: "🎒" },
      { title: "Snack", instruction: "Have an afternoon snack", emoji: "🍎" },
      { title: "Homework", instruction: "Do homework at desk", emoji: "📚" },
      { title: "Free time", instruction: "Play or relax", emoji: "🎮" },
    ],
  },
  {
    name: "Evening Wind-down",
    time_of_day: "evening",
    reminder_hour: 18,
    steps: [
      { title: "Tidy up", instruction: "Pack away your things", emoji: "🧹" },
      { title: "Dinner", instruction: "Eat dinner", emoji: "🍽️" },
      {
        title: "Screen-free",
        instruction: "No devices for 30 minutes",
        emoji: "📵",
      },
      {
        title: "Calm activity",
        instruction: "Drawing, reading, or music",
        emoji: "🎵",
      },
    ],
  },
];
