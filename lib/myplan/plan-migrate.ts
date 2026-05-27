import type { RoutineTemplate } from "@/store/appStore";
import { upsertInIndex } from "./plan-index";
import type { PlanIndex, PlanItem } from "./plan-types";

function newId(): string {
  return `plan-${Math.random().toString(36).slice(2, 9)}`;
}

export function seedFromRoutineTemplates(templates: RoutineTemplate[], dateKey: string): PlanIndex {
  let index: PlanIndex = { byId: {}, byDate: {}, version: 1 };
  let order = 0;
  for (const tpl of templates) {
    for (const task of tpl.tasks) {
      const item: PlanItem = {
        id: newId(),
        title: task.title,
        description: null,
        date: dateKey,
        startTime:
          tpl.reminderHour != null
            ? `${String(tpl.reminderHour).padStart(2, "0")}:${String(tpl.reminderMinute ?? 0).padStart(2, "0")}`
            : null,
        endTime: null,
        allDay: false,
        category: null,
        colorTag: null,
        location: null,
        notes: task.detail ?? null,
        reminderOffset: tpl.reminderEnabled ? 0 : -1,
        repeat: { frequency: "none" },
        completionStatus: "incomplete",
        completedAt: null,
        sortOrder: order++,
        recurringParentId: null,
        remoteRoutineId: tpl.remoteId ?? null,
        remoteStepId: task.stepRemoteId ?? null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        syncStatus: "local",
      };
      index = upsertInIndex(index, item);
    }
  }
  return index;
}
