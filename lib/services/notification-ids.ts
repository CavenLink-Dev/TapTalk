export function routineReminderId(routineId: string): string {
  return "routine_" + routineId;
}

export function routineSnoozeReminderId(routineId: string): string {
  return routineReminderId(routineId) + "_snooze";
}

export function isRoutineReminderForRoutine(
  identifier: string,
  routineId: string,
): boolean {
  const base = routineReminderId(routineId);
  return identifier === base || identifier.startsWith(base + "_");
}

export function medicationReminderId(
  medicationId: string,
  hour: number,
  minute: number,
): string {
  return "med_" + medicationId + "_" + hour + "_" + minute;
}

export function isMedicationReminderForMedication(
  identifier: string,
  medicationId: string,
): boolean {
  return identifier.startsWith("med_" + medicationId + "_");
}

export function planReviewReminderId(
  days: number,
  planReviewDate: Date,
): string {
  return (
    "plan_review_" + days + "d_" + planReviewDate.toISOString().slice(0, 10)
  );
}

export function isPlanReviewReminderForDate(
  identifier: string,
  planReviewDate: Date,
): boolean {
  const stamp = planReviewDate.toISOString().slice(0, 10);
  return (
    identifier.endsWith("_" + stamp) && identifier.startsWith("plan_review_")
  );
}
