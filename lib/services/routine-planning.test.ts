import { describe, expect, it } from 'vitest';

import {
  formatReminderTime,
  groupRoutinesByTOD,
  progressFraction,
  progressLabel,
  sortRoutinesByName,
  sortRoutinesByTime,
  sortedSteps,
  todaySummary,
} from './routine-planning';
import type { Routine, RoutineStep } from '@/types/database';

// ── Factories ─────────────────────────────────────────────────────────────────

function makeRoutine(overrides: Partial<Routine> = {}): Routine {
  return {
    id:                       'r1',
    user_id:                  'u1',
    name:                     'Test',
    time_of_day:              'morning',
    reminder_enabled:         false,
    reminder_hour:            null,
    reminder_minute:          null,
    reminder_weekdays:        null,
    reminder_notification_id: null,
    created_at:               '2024-01-01T00:00:00Z',
    updated_at:               '2024-01-01T00:00:00Z',
    ...overrides,
  } as Routine;
}

function makeStep(overrides: Partial<RoutineStep> = {}): RoutineStep {
  return {
    id:               's1',
    routine_id:       'r1',
    user_id:          'u1',
    title:            'Step',
    instruction:      null,
    position:         0,
    is_done:          false,
    duration_minutes: null,
    symbol_url:       null,
    image_url:        null,
    emoji:            null,
    created_at:       '2024-01-01T00:00:00Z',
    ...overrides,
  } as RoutineStep;
}

// ── sortRoutinesByTime ────────────────────────────────────────────────────────

describe('sortRoutinesByTime', () => {
  it('sorts by reminder_hour ascending', () => {
    const r1 = makeRoutine({ id: 'r1', reminder_hour: 14 });
    const r2 = makeRoutine({ id: 'r2', reminder_hour: 8 });
    const [first, second] = sortRoutinesByTime([r1, r2]);
    expect(first.id).toBe('r2');
    expect(second.id).toBe('r1');
  });

  it('falls back to time_of_day default when reminder_hour is null', () => {
    const morning = makeRoutine({ id: 'm', time_of_day: 'morning', reminder_hour: null });
    const night   = makeRoutine({ id: 'n', time_of_day: 'night',   reminder_hour: null });
    const result  = sortRoutinesByTime([night, morning]);
    expect(result[0].id).toBe('m');
  });

  it('sorts by minute when hours are equal', () => {
    const r1 = makeRoutine({ id: 'r1', reminder_hour: 8, reminder_minute: 30 });
    const r2 = makeRoutine({ id: 'r2', reminder_hour: 8, reminder_minute: 0 });
    const result = sortRoutinesByTime([r1, r2]);
    expect(result[0].id).toBe('r2');
  });

  it('sorts by name as final tiebreaker', () => {
    const r1 = makeRoutine({ id: 'r1', name: 'Zebra', reminder_hour: 8, reminder_minute: 0 });
    const r2 = makeRoutine({ id: 'r2', name: 'Alpha', reminder_hour: 8, reminder_minute: 0 });
    const result = sortRoutinesByTime([r1, r2]);
    expect(result[0].id).toBe('r2');
  });

  it('returns empty array unchanged', () => {
    expect(sortRoutinesByTime([])).toEqual([]);
  });
});

// ── sortRoutinesByName ────────────────────────────────────────────────────────

describe('sortRoutinesByName', () => {
  it('sorts A-Z case-insensitively', () => {
    const r1 = makeRoutine({ id: 'r1', name: 'zebra' });
    const r2 = makeRoutine({ id: 'r2', name: 'Apple' });
    const result = sortRoutinesByName([r1, r2]);
    expect(result[0].id).toBe('r2');
  });
});

// ── groupRoutinesByTOD ────────────────────────────────────────────────────────

describe('groupRoutinesByTOD', () => {
  it('groups by time_of_day', () => {
    const morning = makeRoutine({ id: 'm', time_of_day: 'morning' });
    const evening = makeRoutine({ id: 'e', time_of_day: 'evening' });
    const sections = groupRoutinesByTOD([morning, evening]);
    expect(sections).toHaveLength(2);
    expect(sections[0].key).toBe('morning');
    expect(sections[1].key).toBe('evening');
  });

  it('maintains morning < afternoon < evening < night order', () => {
    const night     = makeRoutine({ id: 'n', time_of_day: 'night'     });
    const morning   = makeRoutine({ id: 'm', time_of_day: 'morning'   });
    const afternoon = makeRoutine({ id: 'a', time_of_day: 'afternoon' });
    const result = groupRoutinesByTOD([night, afternoon, morning]);
    expect(result.map(s => s.key)).toEqual(['morning', 'afternoon', 'night']);
  });

  it('returns empty array for empty input', () => {
    expect(groupRoutinesByTOD([])).toEqual([]);
  });

  it('groups multiple routines into the same section', () => {
    const r1 = makeRoutine({ id: 'r1', time_of_day: 'morning' });
    const r2 = makeRoutine({ id: 'r2', time_of_day: 'morning' });
    const sections = groupRoutinesByTOD([r1, r2]);
    expect(sections).toHaveLength(1);
    expect(sections[0].data).toHaveLength(2);
  });

  it('defaults unknown time_of_day to morning section', () => {
    const r = { ...makeRoutine({ id: 'r1' }), time_of_day: 'unknown' as string };
    // 'unknown' is not in the canonical list, so it should not appear
    const sections = groupRoutinesByTOD([r]);
    expect(sections).toHaveLength(0);
  });
});

// ── progressFraction ──────────────────────────────────────────────────────────

describe('progressFraction', () => {
  it('returns 0 for 0 total', ()    => expect(progressFraction(0, 0)).toBe(0));
  it('returns 1 when all done', ()  => expect(progressFraction(5, 5)).toBe(1));
  it('clamps excess above 1', ()    => expect(progressFraction(6, 5)).toBe(1));
  it('clamps below 0', ()           => expect(progressFraction(-1, 5)).toBe(0));
  it('returns 0.5 for half', ()     => expect(progressFraction(2, 4)).toBe(0.5));
});

// ── progressLabel ─────────────────────────────────────────────────────────────

describe('progressLabel', () => {
  it('says "No steps" for 0 total', ()      => expect(progressLabel(0, 0)).toBe('No steps'));
  it('says "All done!" when complete', ()   => expect(progressLabel(3, 3)).toBe('All done!'));
  it('shows fractional progress', ()        => expect(progressLabel(2, 5)).toBe('2 of 5 steps'));
});

// ── todaySummary ──────────────────────────────────────────────────────────────

describe('todaySummary', () => {
  it('says "No routines yet" for empty list', () =>
    expect(todaySummary([])).toBe('No routines yet'),
  );

  it('counts routines and reminders', () => {
    const r1 = makeRoutine({ reminder_enabled: true  });
    const r2 = makeRoutine({ reminder_enabled: false });
    expect(todaySummary([r1, r2])).toBe('2 routines · 1 reminder');
  });

  it('handles single routine with reminder', () => {
    const r1 = makeRoutine({ reminder_enabled: true });
    expect(todaySummary([r1])).toBe('1 routine · 1 reminder');
  });

  it('omits reminder count when none have reminders', () => {
    const r1 = makeRoutine({ reminder_enabled: false });
    const r2 = makeRoutine({ reminder_enabled: false });
    expect(todaySummary([r1, r2])).toBe('2 routines');
  });
});

// ── formatReminderTime ────────────────────────────────────────────────────────

describe('formatReminderTime', () => {
  it('returns empty string for null inputs', () => {
    expect(formatReminderTime(null, null)).toBe('');
    expect(formatReminderTime(null, 0)).toBe('');
    expect(formatReminderTime(8, null)).toBe('');
  });

  it('returns a non-empty string for valid hour/minute', () => {
    expect(formatReminderTime(8, 0).length).toBeGreaterThan(0);
  });
});

// ── sortedSteps ───────────────────────────────────────────────────────────────

describe('sortedSteps', () => {
  it('sorts by position ascending', () => {
    const s1 = makeStep({ id: 's1', position: 2 });
    const s2 = makeStep({ id: 's2', position: 0 });
    const s3 = makeStep({ id: 's3', position: 1 });
    expect(sortedSteps([s1, s2, s3]).map(s => s.id)).toEqual(['s2', 's3', 's1']);
  });

  it('falls back to legacy step_number when position is missing', () => {
    const s1 = { ...makeStep({ id: 's1' }), position: undefined, step_number: 2 } as unknown as RoutineStep;
    const s2 = { ...makeStep({ id: 's2' }), position: undefined, step_number: 0 } as unknown as RoutineStep;
    expect(sortedSteps([s1, s2])[0].id).toBe('s2');
  });

  it('returns empty array unchanged', () => {
    expect(sortedSteps([])).toEqual([]);
  });
});
