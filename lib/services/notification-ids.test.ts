import { describe, expect, it } from "vitest";

import {
  isMedicationReminderForMedication,
  isPlanReviewReminderForDate,
  isRoutineReminderForRoutine,
  medicationReminderId,
  planReviewReminderId,
  routineReminderId,
  routineSnoozeReminderId,
} from "./notification-ids";

describe("notification id helpers", () => {
  it("creates and matches routine IDs", () => {
    const id = routineReminderId("routine-1");
    expect(id).toBe("routine_routine-1");
    expect(routineSnoozeReminderId("routine-1")).toBe(
      "routine_routine-1_snooze",
    );
    expect(isRoutineReminderForRoutine(id, "routine-1")).toBe(true);
    expect(
      isRoutineReminderForRoutine("routine_routine-1_extra", "routine-1"),
    ).toBe(true);
    expect(isRoutineReminderForRoutine("routine_other", "routine-1")).toBe(
      false,
    );
  });

  it("creates and matches medication IDs", () => {
    const id = medicationReminderId("medA", 9, 30);
    expect(id).toBe("med_medA_9_30");
    expect(isMedicationReminderForMedication(id, "medA")).toBe(true);
    expect(isMedicationReminderForMedication("med_medB_9_30", "medA")).toBe(
      false,
    );
  });

  it("creates and matches plan review IDs", () => {
    const date = new Date("2026-06-30T00:00:00.000Z");
    const id = planReviewReminderId(14, date);
    expect(id).toBe("plan_review_14d_2026-06-30");
    expect(isPlanReviewReminderForDate(id, date)).toBe(true);
    expect(isPlanReviewReminderForDate("plan_review_7d_2026-06-29", date)).toBe(
      false,
    );
  });
});
