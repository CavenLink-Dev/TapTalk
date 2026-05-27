import AsyncStorage from "@react-native-async-storage/async-storage";

export type RoutineDayTaskStatus = "todo" | "done" | "skipped";

const ROUTINE_DAY_STATE_KEY = "myplan:routine-day-state";

type Store = Record<string, Record<string, RoutineDayTaskStatus>>;

function bucketKey(userId: string, routineRemoteId: string, dateKey: string): string {
  return `${userId}:${routineRemoteId}:${dateKey}`;
}

async function readStore(): Promise<Store> {
  try {
    const raw = await AsyncStorage.getItem(ROUTINE_DAY_STATE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Store;
  } catch {
    return {};
  }
}

async function writeStore(store: Store): Promise<void> {
  await AsyncStorage.setItem(ROUTINE_DAY_STATE_KEY, JSON.stringify(store));
}

export async function loadDayTaskStatuses(
  userId: string,
  routineRemoteId: string,
  dateKey: string,
): Promise<Record<string, RoutineDayTaskStatus>> {
  const store = await readStore();
  return store[bucketKey(userId, routineRemoteId, dateKey)] ?? {};
}

export async function saveDayTaskStatus(
  userId: string,
  routineRemoteId: string,
  dateKey: string,
  stepRemoteId: string,
  status: RoutineDayTaskStatus,
): Promise<void> {
  const store = await readStore();
  const key = bucketKey(userId, routineRemoteId, dateKey);
  const bucket = { ...(store[key] ?? {}) };
  if (status === "todo") delete bucket[stepRemoteId];
  else bucket[stepRemoteId] = status;
  if (Object.keys(bucket).length === 0) delete store[key];
  else store[key] = bucket;
  await writeStore(store);
}

export async function clearDayStatuses(
  userId: string,
  routineRemoteId: string,
  dateKey: string,
): Promise<void> {
  const store = await readStore();
  delete store[bucketKey(userId, routineRemoteId, dateKey)];
  await writeStore(store);
}
