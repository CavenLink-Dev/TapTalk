/**
 * lib/mulberry.ts
 *
 * Mulberry symbol lookup & search engine.
 * Loads the catalogue JSON once at startup, builds a keyword index,
 * and resolves symbols to optimized Supabase Storage WebP URLs.
 * SVG files are kept as backend masters only.
 *
 * ATTRIBUTION (required by CC BY-SA 4.0):
 *   Mulberry Symbols © Cboard OÜ / Steve Lee
 *   https://mulberrysymbols.org — CC BY-SA 4.0
 */

import type { ImageSourcePropType } from "react-native";

import catalogue from "../assets/mulberry/mulberry-catalogue.json";
import { supabase } from "./supabase";
import { normaliseAliasKey } from "./symbol-normalize";
import { AAC_SYMBOL_ALIASES, getAliasedSymbolId } from "./symbolAliases";

export interface MulberrySymbol {
  id: string;
  label: string;
  category: string;
  filename: string;
}

// ── Index ────────────────────────────────────────────────────────────────

const _all: MulberrySymbol[] = (catalogue as any).symbols as MulberrySymbol[];
const _byId = new Map<string, MulberrySymbol>();
const _byLabel = new Map<string, MulberrySymbol>();

const MULBERRY_SYMBOL_BUCKET = "mulberry-symbols";

function toStorageSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_,.-]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

(function buildIndex() {
  for (const sym of _all) {
    _byId.set(sym.id, sym);
    const key = sym.label.toLowerCase().trim();
    const base = key.replace(/\s*\d+[a-b]?$/, "").trim();
    if (!_byLabel.has(key)) _byLabel.set(key, sym);
    if (base && !_byLabel.has(base)) _byLabel.set(base, sym);
  }
})();

// ── Public API ───────────────────────────────────────────────────────────

export function getSymbolById(id: string): MulberrySymbol | null {
  return _byId.get(id) ?? null;
}

export function getSymbol(word: string): MulberrySymbol | null {
  const key = normaliseAliasKey(word);
  if (_byLabel.has(key)) return _byLabel.get(key)!;
  const alias = getAliasedSymbolId(key);
  if (alias && _byId.has(alias)) return _byId.get(alias)!;
  const underscored = key.replace(/\s+/g, "_");
  if (_byId.has(underscored)) return _byId.get(underscored)!;
  // Verb form: "brush teeth" → "brush_teeth_,_to"
  if (_byId.has(underscored + "_,_to"))
    return _byId.get(underscored + "_,_to")!;
  for (const [k, sym] of _byLabel) {
    if (k.startsWith(key)) return sym;
  }
  return null;
}

/**
 * Returns the public Supabase Storage URL for a symbol's optimized WebP.
 * The upload script stores assets as webp/<symbol-id>.webp, with PNG/SVG
 * siblings kept available in Storage for fallback/admin workflows.
 */
export function getSymbolUrl(sym: MulberrySymbol): string {
  return supabase.storage
    .from(MULBERRY_SYMBOL_BUCKET)
    .getPublicUrl(`webp/${toStorageSlug(sym.id)}.webp`).data.publicUrl;
}

export function getUrlForWord(word: string): string | null {
  const sym = getSymbol(word);
  return sym ? getSymbolUrl(sym) : null;
}

// Alias used by SymbolImage for the image source (CDN URL; cache is warmed async by SymbolImage)
export function getSymbolImage(id: string): ImageSourcePropType | null {
  const sym = _byId.get(id);
  if (!sym) return null;
  return { uri: getSymbolUrl(sym) };
}

export function getImageForWord(word: string): ImageSourcePropType | null {
  const sym = getSymbol(word);
  if (!sym) return null;
  return getSymbolImage(sym.id);
}

export function resolveSymbolSource(
  symbolUrl?: string | null,
): ImageSourcePropType | null {
  const value = symbolUrl?.trim();
  if (!value) return null;
  if (value.startsWith("mulberry:")) {
    const key = value.slice("mulberry:".length);
    // Try ID lookup first (exact match like 'yes_,_good')
    const byId = getSymbolImage(key);
    if (byId) return byId;
    // Fall back to label lookup (for human-readable labels like 'yes', 'help')
    const sym = getSymbol(key);
    if (sym) return { uri: getSymbolUrl(sym) };
    return null;
  }
  return { uri: value };
}

export function searchSymbols(query: string, limit = 50): MulberrySymbol[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  const terms = q.split(/\s+/).filter(Boolean);

  // --- Alias expansion: collect any symbol IDs that match via aliases ---
  const aliasMatchIds = new Set<string>();
  for (const [phrase, id] of Object.entries(AAC_SYMBOL_ALIASES)) {
    if (phrase.includes(q) || q.includes(phrase)) {
      aliasMatchIds.add(id);
    }
  }
  // Also try exact alias lookup
  const exactAliasId = AAC_SYMBOL_ALIASES[q];
  if (exactAliasId) aliasMatchIds.add(exactAliasId);

  const scored = _all
    .map((sym) => {
      const label = sym.label.toLowerCase();
      const cat = sym.category.toLowerCase();
      const id = sym.id.toLowerCase();
      let score = 0;

      // Label matches
      if (label === q) score += 1000;
      else if (label.startsWith(q)) score += 650;
      else if (label.includes(q)) score += 350;

      // Category match
      if (cat.includes(q)) score += 120;

      // ID match (useful for direct id searches)
      if (id === q) score += 900;
      else if (id.startsWith(q)) score += 400;
      else if (id.includes(q)) score += 150;

      // Alias match bonus
      if (aliasMatchIds.has(sym.id)) score += 500;

      // Multi-word term matching
      if (terms.length > 1) {
        const allTermsInLabel = terms.every((term) => label.includes(term));
        if (allTermsInLabel) score += 300;
        const startsWithFirstTerm = label.startsWith(terms[0] ?? "");
        if (startsWithFirstTerm) score += 120;
        // Check alias phrases too
        const allTermsInAlias = Array.from(aliasMatchIds).length > 0;
        if (allTermsInAlias) score += 200;
      }

      // Mild preference for shorter labels when scores tie.
      score -= Math.min(label.length, 40) * 0.2;
      return { sym, score };
    })
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) => b.score - a.score || a.sym.label.localeCompare(b.sym.label),
    );

  return scored.slice(0, limit).map((entry) => entry.sym);
}

export function getByCategory(category: string): MulberrySymbol[] {
  return _all.filter((s) => s.category === category);
}

export function getAllSymbols(): MulberrySymbol[] {
  return _all;
}

export function getCategories(): string[] {
  return Array.from(new Set(_all.map((s) => s.category))).sort();
}

export const SYMBOL_COUNT = _all.length;

export const MULBERRY_ATTRIBUTION =
  "Mulberry Symbols © Cboard OÜ (mulberrysymbols.org) · CC BY-SA 4.0";
