import { Image as ExpoImage } from "expo-image";

import { getSymbol, searchSymbols } from "@/lib/mulberry";
import { buildPhraseCandidates } from "@/lib/phraseSymbolMapping";
import { supabase } from "@/lib/supabase";
import { getAliasedSymbolId, normaliseSymbolKey } from "@/lib/symbolAliases";
import type { SymbolAssetRow } from "@/types/database";

export const MULBERRY_SYMBOL_BUCKET = "mulberry-symbols";

export const CRITICAL_AAC_SYMBOLS = [
  "yes",
  "no",
  "help",
  "toilet",
  "eat",
  "drink",
  "stop",
  "pain",
  "more",
  "finished",
] as const;

export type SymbolAsset = SymbolAssetRow & {
  imageUrl: string;
  pngUrl: string | null;
  svgUrl: string | null;
};

let loadPromise: Promise<SymbolAsset[]> | null = null;
let indexedAssets: SymbolAsset[] = [];
let byKey = new Map<string, SymbolAsset>();

// Simple in-memory cache for word lookups to prevent redundant work across tiles
const symbolLookupCache = new Map<string, SymbolAsset | null>();
const symbolLookupInFlight = new Map<string, Promise<SymbolAsset | null>>();

function normaliseKey(value: string): string {
  return normaliseSymbolKey(value);
}

function toSlug(value: string): string {
  return normaliseKey(value)
    .replace(/[^a-z0-9_,.-]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function getPublicSymbolUrl(path: string | null): string | null {
  if (!path) return null;
  return supabase.storage.from(MULBERRY_SYMBOL_BUCKET).getPublicUrl(path).data
    .publicUrl;
}

function withUrls(row: SymbolAssetRow): SymbolAsset {
  const imageUrl =
    getPublicSymbolUrl(row.webp_path) ??
    getPublicSymbolUrl(row.png_path) ??
    getPublicSymbolUrl(row.svg_path);
  return {
    ...row,
    imageUrl: imageUrl ?? "",
    pngUrl: getPublicSymbolUrl(row.png_path),
    svgUrl: getPublicSymbolUrl(row.svg_path),
  };
}

function indexRows(rows: SymbolAsset[]): SymbolAsset[] {
  indexedAssets = rows.filter((row) => row.imageUrl.length > 0);
  byKey = new Map<string, SymbolAsset>();

  for (const asset of indexedAssets) {
    const keys = [asset.id, asset.slug, asset.name, ...asset.search_terms];
    for (const key of keys) {
      const normalised = normaliseKey(key);
      if (normalised && !byKey.has(normalised)) byKey.set(normalised, asset);
    }
  }

  return indexedAssets;
}

function fallbackFromCatalogue(word: string): SymbolAsset | null {
  const local = getSymbol(word) ?? searchSymbols(word, 1)[0] ?? null;
  if (!local) return null;

  const slug = toSlug(local.id);
  return {
    id: local.id,
    slug,
    name: local.label,
    category: local.category,
    search_terms: [local.label, local.id, slug],
    svg_path: `svg/${slug}.svg`,
    webp_path: `webp/${slug}.webp`,
    png_path: `png/${slug}.png`,
    source: "Mulberry Symbols",
    source_url: "https://github.com/mulberrysymbols/mulberry-symbols",
    license: "CC BY-SA 4.0",
    attribution: "Mulberry Symbols © Cboard OÜ / Steve Lee · CC BY-SA 4.0",
    is_active: true,
    created_at: "",
    updated_at: "",
    imageUrl: getPublicSymbolUrl(`webp/${slug}.webp`) ?? "",
    pngUrl: getPublicSymbolUrl(`png/${slug}.png`),
    svgUrl: getPublicSymbolUrl(`svg/${slug}.svg`),
  };
}

function getIndexedAssetForKey(word: string): SymbolAsset | null {
  const key = normaliseKey(word);
  if (!key) return null;

  const alias = getAliasedSymbolId(word);
  if (alias) {
    const aliased = byKey.get(normaliseKey(alias));
    if (aliased) return aliased;
  }

  const exact = byKey.get(key);
  if (exact) return exact;

  const prefix = indexedAssets.find((asset) =>
    normaliseKey(asset.name).startsWith(key),
  );
  if (prefix) return prefix;

  return null;
}

export async function loadSymbolLibrary(): Promise<SymbolAsset[]> {
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    try {
      const { data, error } = await supabase
        .from("symbols")
        .select("*")
        .eq("is_active", true)
        .order("name", { ascending: true });

      if (error) {
        if (__DEV__) {
          // eslint-disable-next-line no-console
          console.warn(
            "[symbols] Could not load Supabase symbol library",
            error.message,
          );
        }
        return indexRows([]);
      }
      return indexRows((data ?? []).map(withUrls));
    } catch (e) {
      // Reset so a subsequent call can retry instead of staying rejected forever.
      loadPromise = null;
      throw e;
    }
  })();

  return loadPromise;
}

export async function getSymbolAssetForWord(
  word: string,
): Promise<SymbolAsset | null> {
  const key = normaliseKey(word);
  if (!key) return null;

  // Check cache first
  const cached = symbolLookupCache.get(key);
  if (cached !== undefined) return cached;

  // Check if there's already an in-flight request for this word
  const inFlight = symbolLookupInFlight.get(key);
  if (inFlight) return inFlight;

  const startTime = Date.now();

  const lookupPromise = (async (): Promise<SymbolAsset | null> => {
    // FAST PATH: Try simple word lookup first (bypass expensive phrase processing)
    const simpleLookup = fallbackFromCatalogue(word);
    if (simpleLookup) {
      symbolLookupCache.set(key, simpleLookup);
      if (__DEV__) {
        // eslint-disable-next-line no-console
        console.log(
          `[symbols] ✅ "${word}" fast path in ${Date.now() - startTime}ms`,
        );
      }
      return simpleLookup;
    }

    // SLOW PATH: Try phrase-level candidate expansion for complex phrases
    const phraseCandidates = buildPhraseCandidates(word, 12);
    const lookupWords =
      phraseCandidates.length > 0
        ? phraseCandidates.map((entry) => entry.word)
        : [word];

    for (const lookupWord of lookupWords) {
      const catalogue = fallbackFromCatalogue(lookupWord);
      if (catalogue) {
        symbolLookupCache.set(key, catalogue);
        if (__DEV__) {
          // eslint-disable-next-line no-console
          console.log(
            `[symbols] ✅ "${word}" found via phrase candidates in ${Date.now() - startTime}ms`,
          );
        }
        return catalogue;
      }
    }

    // Fall back to Supabase for custom/uploaded symbols only
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.log(
        `[symbols] 🌐 "${word}" not in local catalogue, trying Supabase...`,
      );
    }
    await loadSymbolLibrary();
    for (const lookupWord of lookupWords) {
      const indexed = getIndexedAssetForKey(lookupWord);
      if (indexed) {
        symbolLookupCache.set(key, indexed);
        if (__DEV__) {
          // eslint-disable-next-line no-console
          console.log(
            `[symbols] ✅ "${word}" found in Supabase in ${Date.now() - startTime}ms`,
          );
        }
        return indexed;
      }
    }

    // Cache the miss so we don't keep trying
    symbolLookupCache.set(key, null);
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.warn(
        `[symbols] ❌ "${word}" not found anywhere (${Date.now() - startTime}ms)`,
      );
    }
    return null;
  })();

  symbolLookupInFlight.set(key, lookupPromise);
  lookupPromise.finally(() => symbolLookupInFlight.delete(key));

  return lookupPromise;
}

export async function preloadCommonSymbols(
  words: readonly string[] = CRITICAL_AAC_SYMBOLS,
): Promise<void> {
  const assets = await Promise.all(
    words.map((word) => getSymbolAssetForWord(word)),
  );
  const urls = assets
    .map((asset) => asset?.imageUrl)
    .filter((url): url is string => Boolean(url));

  if (urls.length === 0) return;
  await ExpoImage.prefetch(urls, "disk").catch((err: unknown) => {
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.warn("[symbols] Critical symbol preload failed", err);
    }
  });
}
