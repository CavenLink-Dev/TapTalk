const CELL_CACHE_PREFIX = "vocalink-cells:";

export function buildCellCacheKey(boardId: string): string {
  return CELL_CACHE_PREFIX + boardId;
}

export function parseCachedCells<T>(raw: string | null): T[] | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : null;
  } catch {
    return null;
  }
}
