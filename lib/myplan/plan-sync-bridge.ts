import type { RoutineSyncTemplate } from "@/lib/services/routine-sync";
import type { PlanItem } from "./plan-types";

export function planItemToSyncTemplate(item: PlanItem, accent: string): RoutineSyncTemplate {
  const [hour, minute] = item.startTime?.split(":").map(Number) ?? [8, 0];
  return {
    id: item.remoteRoutineId ?? item.id,
    name: item.title,
    accent,
    timeOfDay: hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening",
    reminderEnabled: item.reminderOffset !== -1,
    reminderHour: hour,
    reminderMinute: minute ?? 0,
    remoteId: item.remoteRoutineId ?? undefined,
    tasks: [
      {
        id: item.id,
        title: item.title,
        detail: item.notes ?? item.location ?? undefined,
        stepRemoteId: item.remoteStepId ?? undefined,
      },
    ],
  };
}
