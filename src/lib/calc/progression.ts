import type { Equipment, ProgressionSettings, SetEntry } from '@/domain/types';

export interface ProgressionInput {
  /** Serie dell'ultima sessione per questo esercizio */
  lastSets: ReadonlyArray<Pick<SetEntry, 'type' | 'completed' | 'weightKg' | 'reps'>>;
  repMax?: number;
  /** Serie target della scheda: se indicate, bisogna averle completate tutte */
  targetSets?: number;
  equipment: Equipment;
  settings: ProgressionSettings;
}

export type ProgressionSuggestion =
  { kind: 'increase'; weightKg: number; fromKg: number; incrementKg: number } | { kind: 'repeat'; weightKg: number };

/**
 * Regola "tutte le serie al massimo del range": se nell'ultima sessione tutte le serie
 * di lavoro (normali o a cedimento) hanno raggiunto repMax, propone il peso + incremento.
 * Altrimenti propone di ripetere il peso. null se non ci sono dati sufficienti.
 */
export function suggestProgression(input: ProgressionInput): ProgressionSuggestion | null {
  const working = input.lastSets.filter(
    (s) => s.completed && (s.type === 'normal' || s.type === 'failure') && (s.weightKg ?? 0) > 0,
  );
  if (working.length === 0) return null;

  const topWeight = Math.max(...working.map((s) => s.weightKg ?? 0));
  if (!input.settings.enabled || input.repMax === undefined) return { kind: 'repeat', weightKg: topWeight };

  const atTop = working.filter((s) => (s.weightKg ?? 0) === topWeight);
  const enoughSets = input.targetSets === undefined || atTop.length >= input.targetSets;
  const allAtMax = atTop.every((s) => (s.reps ?? 0) >= (input.repMax ?? Infinity));

  if (enoughSets && allAtMax) {
    const incrementKg = input.equipment === 'manubri' ? input.settings.incrementKgDumbbell : input.settings.incrementKg;
    return { kind: 'increase', weightKg: round2(topWeight + incrementKg), fromKg: topWeight, incrementKg };
  }
  return { kind: 'repeat', weightKg: topWeight };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
