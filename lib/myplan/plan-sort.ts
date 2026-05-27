import type { PlanItem } from "./plan-types";

export function sortPlanItems(items: PlanItem[]): PlanItem[] {
  return [...items].sort((a, b) => {
    if (a.allDay !== b.allDay) return a.allDay ? 1 : -1;
    const at = a.startTime ?? "99:99";
    const bt = b.startTime ?? "99:99";
    if (at !== bt) return at.localeCompare(bt);
    return a.sortOrder - b.sortOrder;
  });
}

export function partitionCompleted(items: PlanItem[]) {
  const active: PlanItem[] = [];
  const completed: PlanItem[] = [];
  for (const item of items) {
    if (item.completionStatus === "done" || item.completionStatus === "skipped") {
      completed.push(item);
    } else {
      active.push(item);
    }
  }
  return { active: sortPlanItems(active), completed: sortPlanItems(completed) };
}
