import type { Exercise, MuscleGroup, SetEntry } from '@/domain/types';

type VolumeSet = Pick<SetEntry, 'type' | 'completed' | 'weightKg' | 'reps'>;

/** Una serie "conta" se è completata e non è di riscaldamento. */
export function isWorkingSet(s: Pick<SetEntry, 'type' | 'completed'>): boolean {
  return s.completed && s.type !== 'warmup';
}

/** Volume di una serie: peso × ripetizioni (0 per riscaldamento, non completate o senza peso). */
export function setVolume(s: VolumeSet): number {
  if (!isWorkingSet(s)) return 0;
  const w = s.weightKg ?? 0;
  const r = s.reps ?? 0;
  return w > 0 && r > 0 ? w * r : 0;
}

export function totalVolume(sets: ReadonlyArray<VolumeSet>): number {
  let sum = 0;
  for (const s of sets) sum += setVolume(s);
  return sum;
}

/**
 * Serie per gruppo muscolare: ogni serie valida conta 1 per il muscolo principale
 * e 0,5 per ciascun muscolo secondario.
 */
export function setsByMuscle(
  sets: ReadonlyArray<Pick<SetEntry, 'type' | 'completed' | 'exerciseId'>>,
  exercisesById: ReadonlyMap<string, Pick<Exercise, 'primaryMuscle' | 'secondaryMuscles'>>,
): Partial<Record<MuscleGroup, number>> {
  const out: Partial<Record<MuscleGroup, number>> = {};
  for (const s of sets) {
    if (!isWorkingSet(s)) continue;
    const ex = exercisesById.get(s.exerciseId);
    if (!ex) continue;
    out[ex.primaryMuscle] = (out[ex.primaryMuscle] ?? 0) + 1;
    for (const m of ex.secondaryMuscles) {
      if (m === ex.primaryMuscle) continue;
      out[m] = (out[m] ?? 0) + 0.5;
    }
  }
  return out;
}

/** Somma due mappe muscolo → serie. */
export function mergeMuscleCounts(
  a: Partial<Record<MuscleGroup, number>>,
  b: Partial<Record<MuscleGroup, number>>,
): Partial<Record<MuscleGroup, number>> {
  const out = { ...a };
  for (const [k, v] of Object.entries(b) as [MuscleGroup, number][]) out[k] = (out[k] ?? 0) + v;
  return out;
}
