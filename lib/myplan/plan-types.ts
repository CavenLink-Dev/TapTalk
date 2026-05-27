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

export interface RepeatRule {
  frequency: "none" | "daily" | "weekdays" | "weekly";
  endDate?: string | null;
}

export interface PlanItem {
  id: string;
  title: string;
  date: string;
  startTime: string | null;
  endTime: string | null;
  allDay: boolean;
  category: PlanCategory | null;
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
