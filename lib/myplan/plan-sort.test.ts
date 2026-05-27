import { describe, expect, it } from "vitest";
import { partitionCompleted, sortPlanItems } from "./plan-sort";
import type { PlanItem } from "./plan-types";

function item(
  id: string,
  time: string | null,
  status: PlanItem["completionStatus"],
): PlanItem {
  return {
    id,
    title: id,
    description: null,
    date: "2026-05-28",
    startTime: time,
    endTime: null,
    allDay: false,
    category: null,
    colorTag: null,
    location: null,
    notes: null,
    reminderOffset: -1,
    repeat: { frequency: "none" },
    completionStatus: status,
    completedAt: status === "done" ? new Date().toISOString() : null,
    sortOrder: 0,
    recurringParentId: null,
    remoteRoutineId: null,
    remoteStepId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    syncStatus: "local",
  };
}

describe("sortPlanItems", () => {
  it("sorts by startTime then sortOrder", () => {
    const sorted = sortPlanItems([
      item("a", "09:00", "incomplete"),
      item("b", "08:00", "incomplete"),
    ]);
    expect(sorted.map((x) => x.id)).toEqual(["b", "a"]);
  });
});

describe("partitionCompleted", () => {
  it("splits active and completed", () => {
    const { active, completed } = partitionCompleted([
      item("b", "10:00", "done"),
      item("a", "09:00", "incomplete"),
    ]);
    expect(active.map((x) => x.id)).toEqual(["a"]);
    expect(completed.map((x) => x.id)).toEqual(["b"]);
  });
});
