import { upsertRoutineFromTemplate } from "@/lib/services/routine-sync";
import type { RoutineTemplate } from "@/store/appStore";
import { create } from "zustand";
import {
  emptyIndex,
  getDatesWithPlansInMonth,
  getItemsForDate,
  removeFromIndex,
  upsertInIndex,
} from "./plan-index";
import { seedFromRoutineTemplates } from "./plan-migrate";
import { cancelPlanNotification, schedulePlanNotification } from "./plan-notifications";
import { planItemToSyncTemplate } from "./plan-sync-bridge";
import { loadPlanIndex, savePlanIndex } from "./plan-storage";
import type {
  PlanCategory,
  PlanColorTag,
  PlanIndex,
  PlanItem,
  ReminderOffset,
  RepeatRule,
} from "./plan-types";

function newId(): string {
  return `plan-${Math.random().toString(36).slice(2, 9)}`;
}

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export type CreatePlanInput = {
  title: string;
  description?: string | null;
  date: string;
  startTime?: string | null;
  endTime?: string | null;
  allDay?: boolean;
  category?: PlanCategory | null;
  colorTag?: PlanColorTag;
  location?: string | null;
  notes?: string | null;
  reminderOffset?: ReminderOffset;
  repeat?: RepeatRule;
};

type PlanStore = {
  index: PlanIndex;
  selectedDateKey: string;
  calendarCollapsed: boolean;
  viewMode: "month" | "week";
  isHydrated: boolean;
  isSyncing: boolean;
  isOffline: boolean;
  hydrate: (templates?: RoutineTemplate[]) => Promise<void>;
  selectDate: (dateKey: string) => void;
  setCalendarCollapsed: (v: boolean) => void;
  setViewMode: (m: "month" | "week") => void;
  setOffline: (v: boolean) => void;
  getItemsForSelectedDate: () => PlanItem[];
  getMonthDots: (year: number, month: number) => string[];
  createPlanItem: (input: CreatePlanInput) => Promise<PlanItem>;
  updatePlanItem: (id: string, patch: Partial<PlanItem>) => Promise<PlanItem>;
  deletePlanItem: (id: string) => Promise<void>;
  toggleComplete: (id: string) => Promise<void>;
  skipPlanItem: (id: string) => Promise<void>;
  reorderItems: (dateKey: string, orderedIds: string[]) => Promise<void>;
  flushSync: (userId: string, accent: string) => Promise<void>;
};

export const usePlanStore = create<PlanStore>((set, get) => ({
  index: emptyIndex(),
  selectedDateKey: todayKey(),
  calendarCollapsed: false,
  viewMode: "month",
  isHydrated: false,
  isSyncing: false,
  isOffline: false,

  hydrate: async (templates) => {
    let index = await loadPlanIndex();
    if (Object.keys(index.byId).length === 0 && templates?.length) {
      index = seedFromRoutineTemplates(templates, todayKey());
      await savePlanIndex(index);
    }
    // Backfill new fields on legacy items so the UI never sees undefined.
    const byId = { ...index.byId };
    let migrated = false;
    for (const id of Object.keys(byId)) {
      const item: Partial<PlanItem> & PlanItem = byId[id];
      if (item.description === undefined) {
        byId[id] = { ...item, description: null };
        migrated = true;
      }
      if (item.colorTag === undefined) {
        byId[id] = { ...byId[id], colorTag: null };
        migrated = true;
      }
    }
    const hydrated = migrated ? { ...index, byId } : index;
    if (migrated) await savePlanIndex(hydrated);
    set({ index: hydrated, isHydrated: true });
  },

  selectDate: (dateKey) => set({ selectedDateKey: dateKey }),
  setCalendarCollapsed: (v) => set({ calendarCollapsed: v }),
  setViewMode: (m) => set({ viewMode: m }),
  setOffline: (v) => set({ isOffline: v }),

  getItemsForSelectedDate: () => getItemsForDate(get().index, get().selectedDateKey),

  getMonthDots: (year, month) => getDatesWithPlansInMonth(get().index, year, month),

  createPlanItem: async (input) => {
    const now = new Date().toISOString();
    const ids = get().index.byDate[input.date] ?? [];
    const item: PlanItem = {
      id: newId(),
      title: input.title.trim(),
      description: input.description?.trim() || null,
      date: input.date,
      startTime: input.allDay ? null : (input.startTime ?? null),
      endTime: input.endTime ?? null,
      allDay: input.allDay ?? false,
      category: input.category ?? null,
      colorTag: input.colorTag ?? null,
      location: input.location ?? null,
      notes: input.notes ?? null,
      reminderOffset: input.reminderOffset ?? -1,
      repeat: input.repeat ?? { frequency: "none" },
      completionStatus: "incomplete",
      completedAt: null,
      sortOrder: ids.length,
      recurringParentId: null,
      remoteRoutineId: null,
      remoteStepId: null,
      createdAt: now,
      updatedAt: now,
      syncStatus: "pending",
    };
    const index = upsertInIndex(get().index, item);
    await savePlanIndex(index);
    set({ index });
    if (item.reminderOffset !== -1) await schedulePlanNotification(item);
    return item;
  },

  updatePlanItem: async (id, patch) => {
    const existing = get().index.byId[id];
    if (!existing) throw new Error("Plan item not found");
    const item: PlanItem = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
      syncStatus: patch.syncStatus ?? "pending",
    };
    let index = removeFromIndex(get().index, id);
    index = upsertInIndex(index, item);
    await savePlanIndex(index);
    set({ index });
    await cancelPlanNotification(id);
    if (item.reminderOffset !== -1) await schedulePlanNotification(item);
    return item;
  },

  deletePlanItem: async (id) => {
    await cancelPlanNotification(id);
    const index = removeFromIndex(get().index, id);
    await savePlanIndex(index);
    set({ index });
  },

  toggleComplete: async (id) => {
    const item = get().index.byId[id];
    if (!item) return;
    const done = item.completionStatus !== "done";
    await get().updatePlanItem(id, {
      completionStatus: done ? "done" : "incomplete",
      completedAt: done ? new Date().toISOString() : null,
    });
    if (done) await cancelPlanNotification(id);
  },

  skipPlanItem: async (id) => {
    await get().updatePlanItem(id, {
      completionStatus: "skipped",
      completedAt: new Date().toISOString(),
    });
  },

  reorderItems: async (dateKey, orderedIds) => {
    let index = get().index;
    orderedIds.forEach((id, i) => {
      const item = index.byId[id];
      if (item && item.date === dateKey) {
        index = upsertInIndex(index, { ...item, sortOrder: i, syncStatus: "pending" });
      }
    });
    await savePlanIndex(index);
    set({ index });
  },

  flushSync: async (userId, accent) => {
    set({ isSyncing: true });
    try {
      const pending = Object.values(get().index.byId).filter(
        (i) => i.syncStatus === "pending" || i.syncStatus === "local",
      );
      for (const item of pending) {
        const tpl = planItemToSyncTemplate(item, accent);
        const { remoteId, stepIdMap } = await upsertRoutineFromTemplate(userId, tpl);
        await get().updatePlanItem(item.id, {
          remoteRoutineId: remoteId,
          remoteStepId: stepIdMap[item.id] ?? item.remoteStepId,
          syncStatus: "synced",
        });
      }
      set({ isOffline: false });
    } catch {
      set({ isOffline: true });
    } finally {
      set({ isSyncing: false });
    }
  },
}));
