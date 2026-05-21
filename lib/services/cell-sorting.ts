/**
 * lib/services/cell-sorting.ts
 *
 * Folder-first cell sorting helpers for the Talk board.
 * Folders always render before symbol cells regardless of sort mode.
 * Hidden cells and add-tile sentinels must be filtered/appended by the caller.
 */

import type { Cell } from '@/types/database';

// ── Sort modes ────────────────────────────────────────────────────────────────

export type CellSortMode = 'custom' | 'name' | 'date_modified' | 'date_created' | 'type';

export const CELL_SORT_MODE_LABELS: Record<CellSortMode, string> = {
  custom:       'Custom Order',
  name:         'Name (A–Z)',
  date_modified:'Date Modified',
  date_created: 'Date Created',
  type:         'Type (Folders First)',
};

// ── Helpers ───────────────────────────────────────────────────────────────────

/** True when the cell opens a sub-board (i.e. it is a folder). */
export function isFolder(cell: Cell): boolean {
  return cell.sub_board_id != null;
}

// ── Private comparators ───────────────────────────────────────────────────────

function byName(a: Cell, b: Cell): number {
  return (a.label ?? '').toLowerCase().localeCompare((b.label ?? '').toLowerCase());
}

function byDateModified(a: Cell, b: Cell): number {
  const av = (a.updated_at as string | null | undefined) ?? '';
  const bv = (b.updated_at as string | null | undefined) ?? '';
  if (!av && !bv) return 0;
  if (!av) return 1;  // null last
  if (!bv) return -1;
  return av < bv ? 1 : av > bv ? -1 : 0; // newest first
}

function byDateCreated(a: Cell, b: Cell): number {
  const av = (a.created_at as string | null | undefined) ?? '';
  const bv = (b.created_at as string | null | undefined) ?? '';
  if (!av && !bv) return 0;
  if (!av) return 1;
  if (!bv) return -1;
  return av < bv ? 1 : av > bv ? -1 : 0; // newest first
}

function byPosition(a: Cell, b: Cell): number {
  return (a.position ?? 0) - (b.position ?? 0);
}

function getSortFn(mode: CellSortMode): (a: Cell, b: Cell) => number {
  switch (mode) {
    case 'name':          return byName;
    case 'date_modified': return byDateModified;
    case 'date_created':  return byDateCreated;
    case 'type':          return byName;     // within type groups, A-Z
    case 'custom':
    default:              return byPosition;
  }
}

// ── Main export ───────────────────────────────────────────────────────────────

/**
 * Apply folder-first grouping + sort mode to a pre-filtered list of cells.
 *
 * Folders are placed before symbols in both groups, then sorted by the chosen
 * comparator within each group.  Hidden cells and sentinels must be handled
 * by the caller before and after this call.
 */
export function sortCells(cells: Cell[], mode: CellSortMode): Cell[] {
  const folders = cells.filter(isFolder);
  const symbols = cells.filter(c => !isFolder(c));
  const fn = getSortFn(mode);
  return [...folders.sort((a, b) => fn(a, b)), ...symbols.sort((a, b) => fn(a, b))];
}
