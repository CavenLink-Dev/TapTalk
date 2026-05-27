import type { PlanIndex, PlanItem } from "./plan-types";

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
