import { getPlanTagColor, type PlanIndex, type PlanItem } from "./plan-types";

export type PlanDateMarker = { date: string; color: string | null };

export function emptyIndex(): PlanIndex {
  return { byId: {}, byDate: {}, version: 1 };
}

export function upsertInIndex(index: PlanIndex, item: PlanItem): PlanIndex {
  const byId = { ...index.byId, [item.id]: item };
  const ids = [...(index.byDate[item.date] ?? []).filter((id) => id !== item.id), item.id];
  return { ...index, byId, byDate: { ...index.byDate, [item.date]: ids } };
}

export function removeFromIndex(index: PlanIndex, id: string): PlanIndex {
  const item = index.byId[id];
  if (!item) return index;
  const byId = { ...index.byId };
  delete byId[id];
  const byDate = { ...index.byDate };
  byDate[item.date] = (byDate[item.date] ?? []).filter((x) => x !== id);
  if (byDate[item.date]?.length === 0) delete byDate[item.date];
  return { ...index, byId, byDate };
}

export function getItemsForDate(index: PlanIndex, dateKey: string): PlanItem[] {
  return (index.byDate[dateKey] ?? []).map((id) => index.byId[id]).filter(Boolean) as PlanItem[];
}

export function getDatesWithPlansInMonth(index: PlanIndex, year: number, month: number): string[] {
  const prefix = `${year}-${String(month).padStart(2, "0")}`;
  return Object.keys(index.byDate).filter((d) => d.startsWith(prefix) && index.byDate[d]?.length);
}

export function getMonthMarkers(index: PlanIndex, year: number, month: number): PlanDateMarker[] {
  const prefix = `${year}-${String(month).padStart(2, "0")}`;
  return Object.keys(index.byDate)
    .filter((d) => d.startsWith(prefix) && index.byDate[d]?.length)
    .map((d) => {
      const ids = index.byDate[d] ?? [];
      let color: string | null = null;
      for (const id of ids) {
        const candidate = getPlanTagColor(index.byId[id]?.colorTag ?? null);
        if (candidate) {
          color = candidate;
          break;
        }
      }
      return { date: d, color };
    });
}
