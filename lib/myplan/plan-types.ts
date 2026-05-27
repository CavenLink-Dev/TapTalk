export type PlanCategory =
  | "health"
  | "personal"
  | "support"
  | "home"
  | "transport"
  | "other";
export type ReminderOffset = -1 | 0 | 5 | 15 | 30 | 60 | 1440;
export type PlanCompletionStatus = "incomplete" | "done" | "skipped";
export type SyncStatus = "local" | "synced" | "pending" | "error";

export type PlanColorTag =
  | "blue"
  | "green"
  | "orange"
  | "purple"
  | "red"
  | null;

export const PLAN_COLOR_TAGS: {
  key: Exclude<PlanColorTag, null>;
  label: string;
  color: string;
}[] = [
  { key: "blue", label: "Blue", color: "#007AFF" },
  { key: "green", label: "Green", color: "#34C759" },
  { key: "orange", label: "Orange", color: "#FF9F0A" },
  { key: "purple", label: "Purple", color: "#BF5AF2" },
  { key: "red", label: "Red", color: "#FF3B30" },
];

export function getPlanTagColor(tag: PlanColorTag): string | null {
  if (!tag) return null;
  return PLAN_COLOR_TAGS.find((t) => t.key === tag)?.color ?? null;
}

export interface RepeatRule {
  frequency: "none" | "daily" | "weekdays" | "weekly";
  endDate?: string | null;
}

export interface PlanItem {
  id: string;
  title: string;
  description: string | null;
  date: string;
  startTime: string | null;
  endTime: string | null;
  allDay: boolean;
  category: PlanCategory | null;
  colorTag: PlanColorTag;
  location: string | null;
  notes: string | null;
  reminderOffset: ReminderOffset;
  repeat: RepeatRule;
  completionStatus: PlanCompletionStatus;
  completedAt: string | null;
  sortOrder: number;
  recurringParentId: string | null;
  remoteRoutineId: string | null;
  remoteStepId: string | null;
  createdAt: string;
  updatedAt: string;
  syncStatus: SyncStatus;
}

export interface PlanIndex {
  byId: Record<string, PlanItem>;
  byDate: Record<string, string[]>;
  version: 1;
}

export const PLAN_STORAGE_KEY = "myplan:index:v1";
