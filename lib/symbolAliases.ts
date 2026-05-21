import aliasMap from '../assets/mulberry/aac-symbol-aliases.json';

export const AAC_SYMBOL_ALIASES = aliasMap as Record<string, string>;

export function normaliseSymbolKey(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[’]/g, "'")
    .replace(/[?!.]+$/g, '')
    .replace(/[\s-]+/g, '_');
}

export function normaliseAliasKey(value: string): string {
  return normaliseSymbolKey(value).replace(/_/g, ' ');
}

export function getAliasedSymbolId(value: string): string | null {
  return AAC_SYMBOL_ALIASES[normaliseAliasKey(value)] ?? null;
}
