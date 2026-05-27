/**
 * lib/categories.ts — single source of truth for category key normalisation.
 *
 * The home board was consolidated from 16 ad-hoc category buckets down to
 * 10 curated folders. Existing user data may reference the old keys
 * (clothing, hygiene, transport, nature, home, school, medical, social).
 *
 * This module exposes:
 *   • normaliseCategory(key) — maps any legacy key to its current bucket.
 *   • resolveCategory(key)   — returns the CategoryDef, with a safe fallback.
 *
 * Anywhere in the app that does `DEFAULT_CATEGORIES.find(c => c.key === x)`
 * should run `x` through `normaliseCategory` first so legacy cells render
 * correctly with their new merged folder's colour + icon.
 */

import {
  DEFAULT_CATEGORIES,
  LEGACY_CATEGORY_MAP,
  type CategoryDef,
} from "@/constants/categories";

export function normaliseCategory(raw: string | null | undefined): string {
  if (!raw) return "core";
  const key = raw.toLowerCase().trim();
  if (key === "quick answers") return "quick_answers";
  if (key === "quick questions") return "quick_questions";
  if (key === "road signs") return "road_signs";
  if (LEGACY_CATEGORY_MAP[key]) return LEGACY_CATEGORY_MAP[key];
  return key;
}

export function resolveCategory(raw: string | null | undefined): CategoryDef {
  const key = normaliseCategory(raw);
  return (
    DEFAULT_CATEGORIES.find((c) => c.key === key) ?? DEFAULT_CATEGORIES[0] // 'core' is the universal safe fallback
  );
}

/** Mulberry pictogram key for a folder tile (saved URL or category default). */
export function getFolderMulberryWord(cell: {
  category?: string | null;
  label?: string | null;
  symbol_url?: string | null;
}): string {
  const url = cell.symbol_url?.trim();
  if (url?.startsWith("mulberry:")) {
    return url.slice("mulberry:".length).trim();
  }
  const cat = resolveCategory(cell.category);
  return cat.folderSymbol || cell.label?.trim() || "help";
}

export function folderMulberryUrl(
  categoryKey: string | null | undefined,
): string {
  const cat = resolveCategory(categoryKey);
  return `mulberry:${cat.folderSymbol}`;
}
