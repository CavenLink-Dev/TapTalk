import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "@/lib/supabase";
import { buildCellCacheKey } from "@/lib/services/cell-cache";
import type { Board, Cell } from "@/types/database";

const SYNC_STATE_KEY = "TapTalk_offline_sync_state_v2";
const LEGACY_SYNC_TIMESTAMP_KEY = "TapTalk_offline_sync_at";
const BOARDS_CACHE_KEY = "TapTalk_offline_boards";
const SYNC_COOLDOWN_MS = 1000 * 60 * 60 * 6;

type OfflineSyncState = {
  lastSyncedAt: string | null;
  boardUpdatedAt: Record<string, string>;
};

const EMPTY_SYNC_STATE: OfflineSyncState = {
  lastSyncedAt: null,
  boardUpdatedAt: {},
};

async function readSyncState(): Promise<OfflineSyncState> {
  try {
    const raw = await AsyncStorage.getItem(SYNC_STATE_KEY);
    if (!raw) return EMPTY_SYNC_STATE;
    const parsed = JSON.parse(raw) as OfflineSyncState;
    return {
      lastSyncedAt: parsed?.lastSyncedAt ?? null,
      boardUpdatedAt: parsed?.boardUpdatedAt ?? {},
    };
  } catch {
    return EMPTY_SYNC_STATE;
  }
}

function isSyncFresh(lastSyncedAt: string | null): boolean {
  if (!lastSyncedAt) return false;
  const timestamp = Date.parse(lastSyncedAt);
  if (Number.isNaN(timestamp)) return false;
  return Date.now() - timestamp < SYNC_COOLDOWN_MS;
}

function shouldRefreshBoard(
  boardId: string,
  updatedAt: string | null | undefined,
  previous: OfflineSyncState,
): boolean {
  const prevUpdatedAt = previous.boardUpdatedAt[boardId];
  if (!prevUpdatedAt) return true;
  if (!updatedAt) return true;
  const prevTs = Date.parse(prevUpdatedAt);
  const nextTs = Date.parse(updatedAt);
  if (Number.isNaN(prevTs) || Number.isNaN(nextTs)) return true;
  return nextTs > prevTs;
}

export async function runOfflineSync(userId: string): Promise<void> {
  if (!userId) return;
  try {
    const previousState = await readSyncState();
    if (isSyncFresh(previousState.lastSyncedAt)) return;

    const { data: boards, error: boardErr } = await supabase
      .from("boards")
      .select("id, name, is_default, updated_at")
      .eq("user_id", userId);

    if (boardErr || !boards || boards.length === 0) return;
    await AsyncStorage.setItem(BOARDS_CACHE_KEY, JSON.stringify(boards));

    const currentBoardIds = new Set(boards.map((board) => board.id));
    const staleBoardIds = Object.keys(previousState.boardUpdatedAt).filter(
      (boardId) => !currentBoardIds.has(boardId),
    );
    await Promise.all(
      staleBoardIds.map((boardId) =>
        AsyncStorage.removeItem(buildCellCacheKey(boardId)),
      ),
    );

    const changedBoards = boards.filter((board) =>
      shouldRefreshBoard(board.id, board.updated_at, previousState),
    );

    for (const board of changedBoards) {
      const { data: cells, error: cellErr } = await supabase
        .from("cells")
        .select("*")
        .eq("user_id", userId)
        .eq("board_id", board.id)
        .order("position");
      if (cellErr || !cells) continue;
      await AsyncStorage.setItem(
        buildCellCacheKey(board.id),
        JSON.stringify(cells as Cell[]),
      );
    }

    const nextState: OfflineSyncState = {
      lastSyncedAt: new Date().toISOString(),
      boardUpdatedAt: Object.fromEntries(
        boards.map((board) => [board.id, board.updated_at ?? new Date().toISOString()]),
      ),
    };
    await AsyncStorage.setItem(SYNC_STATE_KEY, JSON.stringify(nextState));
    await AsyncStorage.removeItem(LEGACY_SYNC_TIMESTAMP_KEY);

    if (__DEV__) {
      console.log(
        "[offlineSync] incremental sync complete —",
        changedBoards.length,
        "boards refreshed",
      );
    }
  } catch (error) {
    if (__DEV__) console.warn("[offlineSync] incremental sync failed:", error);
  }
}

export async function getCachedBoards(): Promise<
  Pick<Board, "id" | "name" | "is_default">[]
> {
  try {
    const raw = await AsyncStorage.getItem(BOARDS_CACHE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export async function invalidateOfflineSync(): Promise<void> {
  try {
    const state = await readSyncState();
    await AsyncStorage.setItem(
      SYNC_STATE_KEY,
      JSON.stringify({ ...state, lastSyncedAt: null }),
    );
    await AsyncStorage.removeItem(LEGACY_SYNC_TIMESTAMP_KEY);
  } catch {
    /* non-fatal */
  }
}
