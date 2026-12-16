import { describe, expect, it } from 'vitest';
import type { SetEntry } from '@/domain/types';
import { exerciseSeries, groupSetsBySession } from './series';

const s = (
  sessionId: string,
  performedAt: number,
  weightKg: number,
  reps: number,
  order = 0,
  p: Partial<SetEntry> = {},
) =>
  ({
    id: `${sessionId}${order}`,
    sessionId,
    performedAt,
    order,
    weightKg,
    reps,
    type: 'normal',
    completed: true,
    exerciseId: 'x',
    sessionExerciseId: 'se',
    createdAt: 0,
    updatedAt: 0,
    ...p,
  }) as SetEntry;

describe('exerciseSeries', () => {
  it('aggrega per sessione in ordine cronologico', () => {
    const r = exerciseSeries([
      s('b', 2, 100, 5, 0),
      s('a', 1, 80, 10, 0),
      s('a', 1, 90, 5, 1),
      s('a', 1, 40, 10, 2, { type: 'warmup' }),
    ]);
    expect(r.map((p) => p.sessionId)).toEqual(['a', 'b']);
    expect(r[0]).toMatchObject({ maxWeight: 90, volume: 1250, sets: 2, bestReps: 10 });
    expect(r[0]!.e1rm).toBeCloseTo(106.667, 2);
  });
});

describe('groupSetsBySession', () => {
  it("mantiene l'ordine di arrivo e ordina le serie", () => {
    const r = groupSetsBySession([s('b', 2, 100, 5, 1), s('b', 2, 100, 5, 0), s('a', 1, 80, 10, 0)]);
    expect(r.map((g) => g.sessionId)).toEqual(['b', 'a']);
    expect(r[0]!.sets.map((x) => x.order)).toEqual([0, 1]);
  });
});
