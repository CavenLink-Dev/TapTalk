/**
 * lib/boards.ts — resolves the default board ID for the current user.
 *
 * NEVER returns a fake/local ID as a board_id — that causes Postgres UUID
 * validation errors. If Supabase is unreachable, returns null and the caller
 * must handle it gracefully (show offline state, skip query, etc.).
 */

import { ensureProfileExists } from "@/lib/profiles";
import { buildCellCacheKey, parseCachedCells } from "@/lib/services/cell-cache";
import { supabase } from "@/lib/supabase";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAppStore } from "@/store/appStore";
import type { Cell } from "@/types/database";

export async function getCachedCells(boardId: string): Promise<Cell[] | null> {
  try {
    const raw = await AsyncStorage.getItem(buildCellCacheKey(boardId));
    return parseCachedCells<Cell>(raw);
  } catch {
    return null;
  }
}

export async function setCachedCells(
  boardId: string,
  cells: Cell[],
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      buildCellCacheKey(boardId),
      JSON.stringify(cells),
    );
  } catch {
    /* non-fatal */
  }
}
import { CATEGORY_PRESETS, DEFAULT_CATEGORIES } from "@/constants/data";
import { folderMulberryUrl } from "@/lib/categories";

// Default board layout: one folder per category from DEFAULT_CATEGORIES.
// Each folder is a child board pre-populated from CATEGORY_PRESETS so a
// brand-new user lands on a clean Springboard-style folder grid instead of
// a long vertically-scrolling wall of flat symbols. Tapping a folder pushes
// the sub-board onto boardHistory and loads its child cells (existing
// sub_board_id navigation in app/(app)/index.tsx).

/** Returns a valid UUID board id, or null on failure. Never returns a fake string. */
export async function getOrCreateDefaultBoard(
  userId: string,
): Promise<string | null> {
  if (!userId || !isValidUUID(userId)) return null;

  try {
    // 1. Look for an existing default board
    const { data: existing, error: fetchErr } = await supabase
      .from("boards")
      .select("id")
      .eq("user_id", userId)
      .eq("is_default", true)
      .limit(1)
      .maybeSingle();

    if (!fetchErr && existing?.id) return existing.id;

    // 2. Fall back: any board belonging to the user
    const { data: anyBoard } = await supabase
      .from("boards")
      .select("id")
      .eq("user_id", userId)
      .limit(1)
      .maybeSingle();

    if (anyBoard?.id) return anyBoard.id;

    // 3. Ensure the profile row exists before inserting the board.
    //    boards.user_id FK references public.profiles, not auth.users.
    //    The handle_new_user trigger usually creates this, but there is a
    //    race window on fresh sign-ups where the client receives the session
    //    before the trigger commits.  Upserting here closes that gap and
    //    also handles users who pre-dated the trigger.
    const hasProfile = await ensureProfileExists(userId);
    if (!hasProfile) {
      console.warn(
        "[boards] Could not create default board: missing profile row for current user. Apply the latest Supabase migrations.",
      );
      return null;
    }

    // 4. Create a brand-new default board + seed preset cells
    const { data: created, error: createErr } = await supabase
      .from("boards")
      .insert({
        user_id: userId,
        name: "My Board",
        description: "Default communication board",
        is_default: true,
      })
      .select("id")
      .single();

    if (createErr || !created?.id) {
      console.warn(
        "[boards] Could not create default board:",
        createErr?.message,
      );
      return null;
    }

    // Await seeding so folders are present before the caller renders the board.
    // The cost is ~200-400ms on a fresh sign-up; negligible compared to the
    // confusing empty-board experience it prevents.
    await seedPresetCells(created.id, userId).catch((e) =>
      console.warn("[boards] Seed error:", e),
    );

    return created.id;
  } catch (err) {
    console.warn("[boards] Unexpected error:", err);
    return null;
  }
}

/**
 * Seeds a new default board with one folder tile per category.
 * For each DEFAULT_CATEGORIES entry we:
 *   1. Create a child board (the folder's contents).
 *   2. Insert preset cells from CATEGORY_PRESETS into that child board.
 *   3. Insert a folder cell on the parent board pointing at the child via sub_board_id.
 * Failures are logged and skipped so partial seeding never blocks app load.
 */
async function seedPresetCells(boardId: string, userId: string): Promise<void> {
  for (let i = 0; i < DEFAULT_CATEGORIES.length; i++) {
    const cat = DEFAULT_CATEGORIES[i];
    try {
      // 1. Create sub-board for this category
      const { data: sub, error: subErr } = await supabase
        .from("boards")
        .insert({
          user_id: userId,
          name: cat.label,
          description: `${cat.label} symbols`,
          is_default: false,
        })
        .select("id")
        .single();

      if (subErr || !sub?.id) {
        console.warn(
          `[boards] sub-board create failed for ${cat.key}:`,
          subErr?.message,
        );
        continue;
      }

      // 2. Seed child cells from CATEGORY_PRESETS
      const presetWords = CATEGORY_PRESETS[cat.key] ?? [];
      if (presetWords.length > 0) {
        const childRows = presetWords.map((label, pos) => ({
          board_id: sub.id,
          user_id: userId,
          label,
          symbol_url: `mulberry:${label}`,
          color: cat.color,
          category: cat.key,
          position: pos,
          is_hidden: false,
          sub_board_id: null,
          emoji: null,
        }));
        const { error: childErr } = await supabase
          .from("cells")
          .insert(childRows);
        if (childErr)
          console.warn(
            `[boards] seed child cells failed (${cat.key}):`,
            childErr.message,
          );
      }

      // 3. Insert folder tile on parent board
      const { error: folderErr } = await supabase.from("cells").insert({
        board_id: boardId,
        user_id: userId,
        label: cat.label,
        symbol_url: folderMulberryUrl(cat.key),
        color: cat.color,
        category: cat.key,
        position: i,
        is_hidden: false,
        sub_board_id: sub.id,
        emoji: null,
      });
      if (folderErr)
        console.warn(
          `[boards] folder tile failed (${cat.key}):`,
          folderErr.message,
        );
    } catch (e) {
      console.warn(`[boards] seed exception (${cat.key}):`, e);
    }
  }
}

/** Returns the cached board id, fetching/creating if needed. Returns null if unavailable. */
export async function ensureDefaultBoard(
  userId: string,
): Promise<string | null> {
  if (!userId || !isValidUUID(userId)) return null;

  try {
    const cached = useAppStore.getState().defaultBoardId;
    // Only use cache if it's a valid UUID (not a stale fake ID)
    if (cached && isValidUUID(cached)) {
      // Background check: if the board has no folder cells, reseed it.
      // This handles the case where a previous fire-and-forget seed failed.
      checkAndReseedIfEmpty(cached, userId);
      return cached;
    }

    const boardId = await getOrCreateDefaultBoard(userId);
    if (boardId) {
      useAppStore.getState().setDefaultBoardId(boardId);
    }
    return boardId;
  } catch {
    return null;
  }
}

/**
 * Checks whether the board has any folder tiles (cells with sub_board_id set).
 * If none exist the board was either just created or seeding failed previously.
 * Re-seeds in the background so folders appear on the next refresh without
 * blocking the current render cycle.
 */
async function checkAndReseedIfEmpty(
  boardId: string,
  userId: string,
): Promise<void> {
  try {
    const { count } = await supabase
      .from("cells")
      .select("id", { count: "exact", head: true })
      .eq("board_id", boardId)
      .not("sub_board_id", "is", null);

    if ((count ?? 0) === 0) {
      if (__DEV__) console.log("[boards] Board has no folders, re-seeding…");
      seedPresetCells(boardId, userId).catch((e) =>
        console.warn("[boards] Re-seed error:", e),
      );
    } else {
      backfillFolderMulberryIcons(boardId).catch((e) =>
        console.warn("[boards] Folder icon backfill error:", e),
      );
    }
  } catch {
    // Non-fatal — seeding check failure never blocks the caller.
  }
}

/** One-time style backfill: folder tiles created before folderSymbol existed. */
async function backfillFolderMulberryIcons(boardId: string): Promise<void> {
  const { data: folders, error } = await supabase
    .from("cells")
    .select("id, category, symbol_url")
    .eq("board_id", boardId)
    .not("sub_board_id", "is", null)
    .is("symbol_url", null);

  if (error || !folders?.length) return;

  await Promise.all(
    folders.map((row) =>
      supabase
        .from("cells")
        .update({ symbol_url: folderMulberryUrl(row.category) })
        .eq("id", row.id),
    ),
  );
}

/** Returns true if the string looks like a proper UUID (v4 format). */
export function isValidUUID(str: string | null | undefined): boolean {
  if (!str) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    str,
  );
}
