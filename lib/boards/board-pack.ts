import AsyncStorage from "@react-native-async-storage/async-storage";
import { File, Paths } from "expo-file-system";

import type { BoardPack, BoardPackManifest } from "./types";

const STORAGE_BUCKET = "board-packs";
const MANIFEST_PATH = "boards/manifest.json";
const META_KEY = "TapTalk_board_pack_meta_v1";
const CACHE_FILE_NAME = "taptalk_board_pack.json";
const RETRY_MS = 1000 * 60 * 10;

type CachedMeta = {
  version: number;
  checksum: string;
  updatedAt: string;
  cachedAt: string;
};

let inFlight: Promise<BoardPack | null> | null = null;
let lastFailureAt = 0;
let extraCategoryPresets: Record<string, string[]> = {};
let hasAppliedCachedPack = false;

function cacheFile(): File {
  return new File(Paths.cache, CACHE_FILE_NAME);
}

function isBoardPack(value: unknown): value is BoardPack {
  if (!value || typeof value !== "object") return false;
  const v = value as BoardPack;
  return (
    typeof v.version === "number" &&
    typeof v.checksum === "string" &&
    typeof v.updatedAt === "string" &&
    !!v.categoryPresets &&
    typeof v.categoryPresets === "object"
  );
}

function mergeUnique(base: string[], incoming: string[]): string[] {
  return Array.from(new Set([...base, ...incoming]));
}

function applyPack(pack: BoardPack): void {
  extraCategoryPresets = pack.categoryPresets ?? {};
}

async function readMeta(): Promise<CachedMeta | null> {
  try {
    const raw = await AsyncStorage.getItem(META_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CachedMeta;
  } catch {
    return null;
  }
}

async function writeMeta(meta: CachedMeta): Promise<void> {
  await AsyncStorage.setItem(META_KEY, JSON.stringify(meta));
}

async function downloadManifest(): Promise<BoardPackManifest | null> {
  try {
    const { supabase } = await import("@/lib/supabase");
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .download(MANIFEST_PATH);
    if (error || !data) return null;
    const raw = await data.text();
    const parsed = JSON.parse(raw) as BoardPackManifest;
    if (!parsed?.path || typeof parsed.version !== "number") return null;
    return parsed;
  } catch {
    return null;
  }
}

async function downloadPack(path: string): Promise<BoardPack | null> {
  try {
    const { supabase } = await import("@/lib/supabase");
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .download(path);
    if (error || !data) return null;
    const raw = await data.text();
    const parsed = JSON.parse(raw) as unknown;
    return isBoardPack(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function loadCachedBoardPack(): Promise<BoardPack | null> {
  try {
    const file = cacheFile();
    if (!file.exists) return null;
    const raw = await file.text();
    const parsed = JSON.parse(raw) as unknown;
    return isBoardPack(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function fetchAndCacheBoardPack(): Promise<BoardPack | null> {
  const manifest = await downloadManifest();
  if (!manifest) return null;

  const currentMeta = await readMeta();
  const cached = await loadCachedBoardPack();
  if (
    cached &&
    currentMeta &&
    currentMeta.version === manifest.version &&
    currentMeta.checksum === manifest.checksum
  ) {
    return cached;
  }

  const downloaded = await downloadPack(manifest.path);
  if (!downloaded) return null;

  try {
    const file = cacheFile();
    file.create({ overwrite: true });
    file.write(JSON.stringify(downloaded));
    await writeMeta({
      version: downloaded.version,
      checksum: downloaded.checksum,
      updatedAt: downloaded.updatedAt,
      cachedAt: new Date().toISOString(),
    });
  } catch {
    // Non-fatal: runtime can still apply downloaded payload.
  }

  return downloaded;
}

export type BoardPackStatus = {
  version: number | null;
  checksum: string | null;
  cachedAt: string | null;
  updatedAt: string | null;
  label: string;
};

export async function getBoardPackStatus(): Promise<BoardPackStatus> {
  const meta = await readMeta();
  if (!meta) {
    return {
      version: null,
      checksum: null,
      cachedAt: null,
      updatedAt: null,
      label: "Core only",
    };
  }
  const cachedDate = new Date(meta.cachedAt);
  const isToday = cachedDate.toDateString() === new Date().toDateString();
  const datePart = isToday
    ? "cached today"
    : `cached ${cachedDate.toLocaleDateString()}`;
  return {
    version: meta.version,
    checksum: meta.checksum,
    cachedAt: meta.cachedAt,
    updatedAt: meta.updatedAt,
    label: `v${meta.version} · ${datePart}`,
  };
}

export function getBoardPresetWords(
  categoryKey: string,
  baseWords: string[],
): string[] {
  const extra = extraCategoryPresets[categoryKey] ?? [];
  if (extra.length === 0) return baseWords;
  return mergeUnique(baseWords, extra);
}

export async function ensureBoardPackReady(): Promise<BoardPack | null> {
  const now = Date.now();
  if (inFlight) return inFlight;
  if (now - lastFailureAt < RETRY_MS) return null;

  inFlight = (async () => {
    try {
      if (!hasAppliedCachedPack) {
        const cached = await loadCachedBoardPack();
        if (cached) {
          applyPack(cached);
          hasAppliedCachedPack = true;
        }
      }
      const fetched = await fetchAndCacheBoardPack();
      if (fetched) {
        applyPack(fetched);
        hasAppliedCachedPack = true;
        // #region agent log
        fetch(
          "http://127.0.0.1:7927/ingest/5209b5f3-3aae-4733-a517-aeb1235a5d67",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Debug-Session-Id": "2d91c2",
            },
            body: JSON.stringify({
              sessionId: "2d91c2",
              runId: "pre-fix",
              hypothesisId: "D",
              location: "lib/boards/board-pack.ts:ensureBoardPackReady",
              message: "board pack fetched",
              data: { fetched: true, hadCached: hasAppliedCachedPack },
              timestamp: Date.now(),
            }),
          },
        ).catch(() => {});
        // #endregion
        return fetched;
      }
      // #region agent log
      fetch(
        "http://127.0.0.1:7927/ingest/5209b5f3-3aae-4733-a517-aeb1235a5d67",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Debug-Session-Id": "2d91c2",
          },
          body: JSON.stringify({
            sessionId: "2d91c2",
            runId: "pre-fix",
            hypothesisId: "D",
            location: "lib/boards/board-pack.ts:ensureBoardPackReady",
            message: "board pack ready result",
            data: {
              fetched: !!fetched,
              hadCached: hasAppliedCachedPack,
            },
            timestamp: Date.now(),
          }),
        },
      ).catch(() => {});
      // #endregion
      return null;
    } catch (err) {
      // #region agent log
      fetch(
        "http://127.0.0.1:7927/ingest/5209b5f3-3aae-4733-a517-aeb1235a5d67",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Debug-Session-Id": "2d91c2",
          },
          body: JSON.stringify({
            sessionId: "2d91c2",
            runId: "pre-fix",
            hypothesisId: "D",
            location: "lib/boards/board-pack.ts:ensureBoardPackReady",
            message: "board pack ready failed",
            data: {
              error: err instanceof Error ? err.message : "unknown",
            },
            timestamp: Date.now(),
          }),
        },
      ).catch(() => {});
      // #endregion
      lastFailureAt = Date.now();
      return null;
    } finally {
      inFlight = null;
    }
  })();

  return inFlight;
}
