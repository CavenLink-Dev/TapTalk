/**
 * Daily plan item completion (goals + routines without persisted routine-level flag).
 * Keyed by user, routine id, and calendar date (ISO).
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "myplan:completions";

type Store = Record<string, boolean>;

function entryKey(userId: string, routineId: string, dateIso: string): string {
  return `${userId}:${routineId}:${dateIso}`;
}

async function readStore(): Promise<Store> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Store;
  } catch {
    return {};
  }
}

async function writeStore(store: Store): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export async function isPlanCompletedForDay(
  userId: string,
  routineId: string,
  dateIso: string,
): Promise<boolean> {
  const store = await readStore();
  return store[entryKey(userId, routineId, dateIso)] === true;
}

export async function loadCompletionsForDay(
  userId: string,
  dateIso: string,
): Promise<Set<string>> {
  const store = await readStore();
  const prefix = `${userId}:`;
  const suffix = `:${dateIso}`;
  const ids = new Set<string>();
  for (const [key, done] of Object.entries(store)) {
    if (!done || !key.startsWith(prefix) || !key.endsWith(suffix)) continue;
    const routineId = key.slice(prefix.length, key.length - suffix.length);
    if (routineId) ids.add(routineId);
  }
  return ids;
}

export async function setPlanCompletedForDay(
  userId: string,
  routineId: string,
  dateIso: string,
  completed: boolean,
): Promise<void> {
  const store = await readStore();
  const key = entryKey(userId, routineId, dateIso);
  if (completed) store[key] = true;
  else delete store[key];
  await writeStore(store);
}

export const PLAN_LAST_VIEWED_DAY_KEY = "myplan:lastViewedDay";

export async function loadLastViewedDay(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(PLAN_LAST_VIEWED_DAY_KEY);
  } catch {
    return null;
  }
}

export async function saveLastViewedDay(dateIso: string): Promise<void> {
  try {
    await AsyncStorage.setItem(PLAN_LAST_VIEWED_DAY_KEY, dateIso);
  } catch {
    /* non-fatal */
  }
}
