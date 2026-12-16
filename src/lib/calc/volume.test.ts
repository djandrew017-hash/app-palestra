import { describe, expect, it } from 'vitest';
import type { SetEntry } from '@/domain/types';
import { mergeMuscleCounts, setVolume, setsByMuscle, totalVolume } from './volume';

const s = (p: Partial<SetEntry>): Pick<SetEntry, 'type' | 'completed' | 'weightKg' | 'reps' | 'exerciseId'> => ({
  type: 'normal',
  completed: true,
  exerciseId: 'panca',
  ...p,
});

describe('setVolume', () => {
  it('peso × ripetizioni per una serie valida', () => {
    expect(setVolume(s({ weightKg: 100, reps: 5 }))).toBe(500);
  });
  it('esclude riscaldamento e serie non completate', () => {
    expect(setVolume(s({ weightKg: 60, reps: 10, type: 'warmup' }))).toBe(0);
    expect(setVolume(s({ weightKg: 100, reps: 5, completed: false }))).toBe(0);
  });
  it('conta drop set e cedimento', () => {
    expect(setVolume(s({ weightKg: 50, reps: 10, type: 'drop' }))).toBe(500);
    expect(setVolume(s({ weightKg: 50, reps: 8, type: 'failure' }))).toBe(400);
  });
  it('senza peso il volume è 0', () => {
    expect(setVolume(s({ reps: 15 }))).toBe(0);
  });
});

describe('totalVolume', () => {
  it('somma le serie valide', () => {
    expect(
      totalVolume([
        s({ weightKg: 100, reps: 5 }),
        s({ weightKg: 100, reps: 5 }),
        s({ weightKg: 40, reps: 10, type: 'warmup' }),
      ]),
    ).toBe(1000);
  });
});

describe('setsByMuscle', () => {
  const exercises = new Map([
    [
      'panca',
      { primaryMuscle: 'petto' as const, secondaryMuscles: ['tricipiti' as const, 'spalle_anteriori' as const] },
    ],
    ['curl', { primaryMuscle: 'bicipiti' as const, secondaryMuscles: [] }],
  ]);
  it('1 per il primario, 0,5 per i secondari', () => {
    const r = setsByMuscle([s({}), s({}), s({ exerciseId: 'curl' }), s({ type: 'warmup' })], exercises);
    expect(r).toEqual({ petto: 2, tricipiti: 1, spalle_anteriori: 1, bicipiti: 1 });
  });
  it('ignora esercizi sconosciuti', () => {
    expect(setsByMuscle([s({ exerciseId: 'boh' })], exercises)).toEqual({});
  });
  it('mergeMuscleCounts somma le mappe', () => {
    expect(mergeMuscleCounts({ petto: 2 }, { petto: 1, glutei: 3 })).toEqual({ petto: 3, glutei: 3 });
  });
});
