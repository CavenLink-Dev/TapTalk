import AsyncStorage from "@react-native-async-storage/async-storage";
import { upsertInIndex } from "./plan-index";
import { PLAN_STORAGE_KEY, type PlanIndex, type PlanItem } from "./plan-types";

export async function loadPlanIndex(): Promise<PlanIndex> {
  try {
    const raw = await AsyncStorage.getItem(PLAN_STORAGE_KEY);
    if (!raw) return { byId: {}, byDate: {}, version: 1 };
    return JSON.parse(raw) as PlanIndex;
  } catch {
    return { byId: {}, byDate: {}, version: 1 };
  }
}

export async function savePlanIndex(index: PlanIndex): Promise<void> {
  await AsyncStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(index));
}

export async function persistItem(index: PlanIndex, item: PlanItem): Promise<PlanIndex> {
  const next = upsertInIndex(index, item);
  await savePlanIndex(next);
  return next;
}
