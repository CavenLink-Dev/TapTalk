import AsyncStorage from "@react-native-async-storage/async-storage";
import { File, Paths } from "expo-file-system";

import type { VocabPack, VocabPackManifest } from "./types";

const STORAGE_BUCKET = "vocab-packs";
const MANIFEST_PATH = "vocab/manifest.json";
const META_KEY = "TapTalk_vocab_pack_meta_v1";
const CACHE_FILE_NAME = "taptalk_vocab_pack.json";
const RETRY_MS = 1000 * 60 * 10;

type CachedMeta = {
  version: number;
  checksum: string;
  updatedAt: string;
  cachedAt: string;
};

let inFlight: Promise<VocabPack | null> | null = null;
let lastFailureAt = 0;
let hasAppliedCachedPack = false;

function cacheFile(): File {
  return new File(Paths.cache, CACHE_FILE_NAME);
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

function isPack(value: unknown): value is VocabPack {
  if (!value || typeof value !== "object") return false;
  const v = value as VocabPack;
  return (
    typeof v.version === "number" &&
    typeof v.checksum === "string" &&
    typeof v.updatedAt === "string" &&
    !!v.trigrams &&
    !!v.bigrams &&
    Array.isArray(v.templates) &&
    !!v.typoSeeds &&
    Array.isArray(v.domainWords)
  );
}

async function applyPack(pack: VocabPack): Promise<void> {
  const [{ setPredictionBulkPack }, { setAutoCorrectBulkPack }] =
    await Promise.all([
      import("@/lib/prediction"),
      import("@/lib/autocorrect"),
    ]);
  setPredictionBulkPack({
    trigrams: pack.trigrams,
    bigrams: pack.bigrams,
    templates: pack.templates,
  });
  setAutoCorrectBulkPack({
    typoSeeds: pack.typoSeeds,
    domainWords: pack.domainWords,
  });
}

export type VocabPackStatus = {
  version: number | null;
  checksum: string | null;
  cachedAt: string | null;
  updatedAt: string | null;
  label: string;
};

export async function getVocabPackStatus(): Promise<VocabPackStatus> {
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

export async function loadCachedVocabPack(): Promise<VocabPack | null> {
  try {
    const file = cacheFile();
    if (!file.exists) return null;
    const raw = await file.text();
    const parsed = JSON.parse(raw) as unknown;
    if (!isPack(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function downloadManifest(): Promise<VocabPackManifest | null> {
  try {
    const { supabase } = await import("@/lib/supabase");
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .download(MANIFEST_PATH);
    if (error || !data) return null;
    const raw = await data.text();
    const parsed = JSON.parse(raw) as VocabPackManifest;
    if (!parsed?.path || typeof parsed.version !== "number") return null;
    return parsed;
  } catch {
    return null;
  }
}

async function downloadPack(path: string): Promise<VocabPack | null> {
  try {
    const { supabase } = await import("@/lib/supabase");
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .download(path);
    if (error || !data) return null;
    const raw = await data.text();
    const parsed = JSON.parse(raw) as unknown;
    return isPack(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function fetchAndCacheVocabPack(): Promise<VocabPack | null> {
  const manifest = await downloadManifest();
  if (!manifest) return null;

  const currentMeta = await readMeta();
  const cached = await loadCachedVocabPack();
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
    // Non-fatal: return downloaded so runtime still benefits.
  }

  return downloaded;
}

export async function ensureVocabPackReady(_opts?: {
  userId?: string;
}): Promise<VocabPack | null> {
  const now = Date.now();
  if (inFlight) return inFlight;
  if (now - lastFailureAt < RETRY_MS) return null;

  inFlight = (async () => {
    try {
      if (!hasAppliedCachedPack) {
        const cached = await loadCachedVocabPack();
        if (cached) {
          await applyPack(cached);
          hasAppliedCachedPack = true;
        }
      }

      const fetched = await fetchAndCacheVocabPack();
      if (fetched) {
        await applyPack(fetched);
        hasAppliedCachedPack = true;
        return fetched;
      }
      return null;
    } catch {
      lastFailureAt = Date.now();
      return null;
    } finally {
      inFlight = null;
    }
  })();

  return inFlight;
}
