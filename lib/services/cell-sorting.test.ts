import { describe, expect, it } from 'vitest';

import { type CellSortMode, isFolder, sortCells } from './cell-sorting';
import type { Cell } from '@/types/database';

// ── Factory ───────────────────────────────────────────────────────────────────

function makeCell(overrides: Partial<Cell> = {}): Cell {
  return {
    id:           'c1',
    board_id:     'b1',
    user_id:      'u1',
    label:        'Cell',
    emoji:        null,
    color:        null,
    category:     null,
    position:     0,
    is_hidden:    false,
    sub_board_id: null,
    created_at:   '2024-01-01T00:00:00Z',
    updated_at:   '2024-01-01T00:00:00Z',
    ...overrides,
  } as Cell;
}

// ── isFolder ──────────────────────────────────────────────────────────────────

describe('isFolder', () => {
  it('returns true when sub_board_id is set', () =>
    expect(isFolder(makeCell({ sub_board_id: 'board-x' }))).toBe(true),
  );

  it('returns false when sub_board_id is null', () =>
    expect(isFolder(makeCell({ sub_board_id: null }))).toBe(false),
  );
});

// ── sortCells ─────────────────────────────────────────────────────────────────

const folder1 = makeCell({ id: 'f1', label: 'Feelings', sub_board_id: 'b2', position: 3 });
const folder2 = makeCell({ id: 'f2', label: 'Actions',  sub_board_id: 'b3', position: 1 });
const sym1    = makeCell({ id: 's1', label: 'Apple',    sub_board_id: null, position: 0 });
const sym2    = makeCell({ id: 's2', label: 'Ball',     sub_board_id: null, position: 2 });

describe('sortCells – folder-first invariant', () => {
  const MODES: CellSortMode[] = ['custom', 'name', 'date_modified', 'date_created', 'type'];

  it.each(MODES)('%s: folders always before symbols', (mode) => {
    const result = sortCells([sym1, folder1, sym2, folder2], mode);
    expect(isFolder(result[0])).toBe(true);
    expect(isFolder(result[1])).toBe(true);
    expect(isFolder(result[2])).toBe(false);
    expect(isFolder(result[3])).toBe(false);
  });
});

describe('sortCells – custom (position)', () => {
  it('sorts within groups by position', () => {
    const result = sortCells([sym2, folder1, sym1, folder2], 'custom');
    expect(result[0].id).toBe('f2'); // position 1
    expect(result[1].id).toBe('f1'); // position 3
    expect(result[2].id).toBe('s1'); // position 0
    expect(result[3].id).toBe('s2'); // position 2
  });
});

describe('sortCells – name', () => {
  it('sorts A-Z case-insensitively within each group', () => {
    const result = sortCells([sym2, folder1, sym1, folder2], 'name');
    expect(result[0].id).toBe('f2'); // Actions < Feelings
    expect(result[1].id).toBe('f1');
    expect(result[2].id).toBe('s1'); // Apple < Ball
    expect(result[3].id).toBe('s2');
  });
});

describe('sortCells – date_modified', () => {
  it('sorts newest-first within each group; null dates last', () => {
    const older  = makeCell({ id: 'a', sub_board_id: null, updated_at: '2023-01-01T00:00:00Z' });
    const newer  = makeCell({ id: 'b', sub_board_id: null, updated_at: '2024-06-01T00:00:00Z' });
    const noDate = { ...makeCell({ id: 'c', sub_board_id: null }), updated_at: null as unknown as string };
    const result = sortCells([older, noDate, newer], 'date_modified');
    expect(result[0].id).toBe('b');
    expect(result[1].id).toBe('a');
    expect(result[2].id).toBe('c');
  });
});

describe('sortCells – date_created', () => {
  it('sorts newest-first; null dates last', () => {
    const old    = makeCell({ id: 'x', sub_board_id: null, created_at: '2022-01-01T00:00:00Z' });
    const recent = makeCell({ id: 'y', sub_board_id: null, created_at: '2025-01-01T00:00:00Z' });
    const result = sortCells([old, recent], 'date_created');
    expect(result[0].id).toBe('y');
  });
});

describe('sortCells – hidden cell filtering', () => {
  it('hidden cells excluded upstream: sortCells only sees what caller passes', () => {
    const hidden  = makeCell({ id: 'h', is_hidden: true,  sub_board_id: null });
    const visible = makeCell({ id: 'v', is_hidden: false, sub_board_id: null });
    const result = sortCells([hidden, visible].filter(c => !c.is_hidden), 'name');
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('v');
  });
});

describe('sortCells – edge cases', () => {
  it('returns empty array for empty input', () => {
    expect(sortCells([], 'custom')).toEqual([]);
  });

  it('handles all-folders list', () => {
    const result = sortCells([folder2, folder1], 'name');
    expect(result[0].id).toBe('f2'); // Actions first
  });

  it('handles all-symbols list', () => {
    const result = sortCells([sym2, sym1], 'name');
    expect(result[0].id).toBe('s1'); // Apple first
  });
});
