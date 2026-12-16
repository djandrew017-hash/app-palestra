import type { SetEntry } from '@/domain/types';
import { epley1RM } from './oneRepMax';
import { isWorkingSet, setVolume } from './volume';

export interface ExerciseSessionPoint {
  sessionId: string;
  date: number;
  /** Miglior massimale stimato della sessione */
  e1rm: number;
  maxWeight: number;
  volume: number;
  sets: number;
  bestReps: number;
}

/** Aggrega le serie di un esercizio per sessione, in ordine cronologico (per i grafici). */
export function exerciseSeries(sets: ReadonlyArray<SetEntry>): ExerciseSessionPoint[] {
  const by = new Map<string, ExerciseSessionPoint>();
  for (const s of sets) {
    if (!isWorkingSet(s)) continue;
    const p = by.get(s.sessionId) ?? {
      sessionId: s.sessionId,
      date: s.performedAt,
      e1rm: 0,
      maxWeight: 0,
      volume: 0,
      sets: 0,
      bestReps: 0,
    };
    p.e1rm = Math.max(p.e1rm, epley1RM(s.weightKg ?? 0, s.reps ?? 0));
    p.maxWeight = Math.max(p.maxWeight, s.weightKg ?? 0);
    p.volume += setVolume(s);
    p.sets += 1;
    p.bestReps = Math.max(p.bestReps, s.reps ?? 0);
    by.set(s.sessionId, p);
  }
  return [...by.values()].sort((a, b) => a.date - b.date);
}

/** Raggruppa le serie per sessione mantenendo l'ordine (più recente prima). */
export function groupSetsBySession(
  sets: ReadonlyArray<SetEntry>,
): { sessionId: string; date: number; sets: SetEntry[] }[] {
  const out: { sessionId: string; date: number; sets: SetEntry[] }[] = [];
  const idx = new Map<string, number>();
  for (const s of sets) {
    let i = idx.get(s.sessionId);
    if (i === undefined) {
      i = out.length;
      idx.set(s.sessionId, i);
      out.push({ sessionId: s.sessionId, date: s.performedAt, sets: [] });
    }
    out[i]!.sets.push(s);
  }
  for (const g of out) g.sets.sort((a, b) => a.order - b.order);
  return out;
}
