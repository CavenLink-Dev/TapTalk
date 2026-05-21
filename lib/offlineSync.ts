/**
 * lib/offlineSync.ts
 *
 * Background offline sync for VocaLink.
 * Fetches ALL boards + cells for the current user and caches them in
 * AsyncStorage so the app works fully without internet after first use.
 *
 * AAC principle: a communication app that goes silent when Wi-Fi drops
 * is dangerous for non-verbal clients. This ensures that never happens.
 *
 * Design:
 *  - Runs silently in the background — never blocks the UI
 *  - 6-hour cooldown so it doesn't spam the network
 *  - Only fetches when online; never overwrites good cache on failure
 *  - Uses the same cache keys as lib/boards.ts (stale-while-revalidate)
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/lib/supabase';
import { buildCellCacheKey } from '@/lib/services/cell-cache';
import type { Cell, Board } from '@/types/database';

const SYNC_TIMESTAMP_KEY = 'vocalink_offline_sync_at';
const BOARDS_CACHE_KEY   = 'vocalink_offline_boards';
const SYNC_COOLDOWN_MS   = 1000 * 60 * 60 * 6; // 6 hours

async function isSyncFresh(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(SYNC_TIMESTAMP_KEY);
    if (!raw) return false;
    return Date.now() - Number(raw) < SYNC_COOLDOWN_MS;
  } catch {
    return false;
  }
}

/**
 * Download all boards + cells for a user and persist to AsyncStorage.
 * Safe to call on every app launch — skips automatically if recently synced.
 * Never throws; swallows errors so the app stays stable.
 */
export async function runOfflineSync(userId: string): Promise<void> {
  if (!userId) return;
  try {
    if (await isSyncFresh()) return;

    // 1. Fetch all boards for this user
    const { data: boards, error: boardErr } = await supabase
      .from('boards')
      .select('id, name, is_default')
      .eq('user_id', userId);

    if (boardErr || !boards || boards.length === 0) return;

    // 2. Cache board list for offline board switching
    await AsyncStorage.setItem(BOARDS_CACHE_KEY, JSON.stringify(boards));

    // 3. Fetch + cache cells for every board (including sub-boards)
    for (const board of boards) {
      const { data: cells, error: cellErr } = await supabase
        .from('cells')
        .select('*')
        .eq('user_id', userId)
        .eq('board_id', board.id)
        .order('position');

      if (cellErr || !cells) continue;

      await AsyncStorage.setItem(
        buildCellCacheKey(board.id),
        JSON.stringify(cells as Cell[]),
      );
    }

    // 4. Stamp sync time — suppresses re-sync for 6 hours
    await AsyncStorage.setItem(SYNC_TIMESTAMP_KEY, String(Date.now()));

    if (__DEV__) {
      console.log('[offlineSync] Full sync complete —', boards.length, 'boards cached');
    }
  } catch (e) {
    if (__DEV__) console.warn('[offlineSync] Sync failed (non-fatal):', e);
  }
}

/** Return all cached boards ([] when nothing is cached yet). */
export async function getCachedBoards(): Promise<Pick<Board, 'id' | 'name' | 'is_default'>[]> {
  try {
    const raw = await AsyncStorage.getItem(BOARDS_CACHE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

/** Force a fresh sync on next launch — call after user adds/deletes a board. */
export async function invalidateOfflineSync(): Promise<void> {
  try {
    await AsyncStorage.removeItem(SYNC_TIMESTAMP_KEY);
  } catch { /* non-fatal */ }
}
