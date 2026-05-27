import { describe, expect, it } from "vitest";

import { mapRemoteToLocalTemplates, type RoutineSyncTemplate } from "./routine-sync";
import type { Routine, RoutineStep } from "@/types/database";

function makeRoutine(overrides: Partial<Routine> = {}): Routine {
  return {
    id: "r1",
    user_id: "u1",
    name: "Morning Wellbeing",
    description: null,
    icon: null,
    color: "#0A84FF",
    time_of_day: "morning",
    reminder_enabled: false,
    reminder_hour: 8,
    reminder_minute: 0,
    reminder_weekdays: null,
    reminder_notification_id: null,
    plan_kind: "routine",
    deadline_date: null,
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
    ...overrides,
  } as Routine;
}

function makeStep(overrides: Partial<RoutineStep> = {}): RoutineStep {
  return {
    id: "s1",
    routine_id: "r1",
    user_id: "u1",
    instruction: "Mood and body comfort",
    title: "Wake up and check in",
    symbol_url: null,
    image_url: null,
    emoji: null,
    position: 0,
    is_done: false,
    duration_minutes: null,
    created_at: "2024-01-01T00:00:00Z",
    ...overrides,
  } as RoutineStep;
}

describe("mapRemoteToLocalTemplates", () => {
  it("maps remote routine and keeps remote ids", () => {
    const routines = [makeRoutine()];
    const steps = [makeStep({ id: "s1" }), makeStep({ id: "s2", position: 1, title: "Toileting routine" })];
    const out = mapRemoteToLocalTemplates(routines, steps);
    expect(out).toHaveLength(1);
    expect(out[0].remoteId).toBe("r1");
    expect(out[0].tasks[0].stepRemoteId).toBe("s1");
  });

  it("uses fallback template ids when names match", () => {
    const fallback: RoutineSyncTemplate[] = [
      {
        id: "morning-wellbeing",
        name: "Morning Wellbeing",
        accent: "#0A84FF",
        tasks: [{ id: "wake-check", title: "Wake up and check in" }],
      },
    ];
    const out = mapRemoteToLocalTemplates([makeRoutine()], [makeStep()], fallback);
    expect(out[0].id).toBe("morning-wellbeing");
    expect(out[0].tasks[0].id).toBe("wake-check");
  });

  it("maps reminder and colour fields for create/update sync", () => {
    const routines = [
      makeRoutine({
        id: "r-sync",
        name: "School Morning",
        color: "#30D158",
        reminder_enabled: true,
        reminder_hour: 7,
        reminder_minute: 30,
      }),
    ];
    const steps = [
      makeStep({
        id: "s-a",
        routine_id: "r-sync",
        position: 0,
        title: "Breakfast",
      }),
      makeStep({
        id: "s-b",
        routine_id: "r-sync",
        position: 1,
        title: "Pack school bag",
      }),
    ];
    const out = mapRemoteToLocalTemplates(routines, steps);
    expect(out[0].name).toBe("School Morning");
    expect(out[0].accent).toBe("#30D158");
    expect(out[0].reminderEnabled).toBe(true);
    expect(out[0].reminderHour).toBe(7);
    expect(out[0].reminderMinute).toBe(30);
    expect(out[0].tasks.map((task) => task.title)).toEqual([
      "Breakfast",
      "Pack school bag",
    ]);
  });
});
