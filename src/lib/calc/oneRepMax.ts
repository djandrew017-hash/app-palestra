/**
 * Massimale stimato con la formula di Epley: 1RM = peso × (1 + ripetizioni / 30).
 * Con 1 ripetizione il massimale è il peso stesso. Restituisce 0 per input non validi.
 */
export function epley1RM(weightKg: number, reps: number): number {
  if (!Number.isFinite(weightKg) || !Number.isFinite(reps) || weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return weightKg;
  return weightKg * (1 + reps / 30);
}

/** Miglior 1RM stimato tra più serie (0 se nessuna serie valida). */
export function best1RM(sets: ReadonlyArray<{ weightKg?: number; reps?: number }>): number {
  let best = 0;
  for (const s of sets) {
    const v = epley1RM(s.weightKg ?? 0, s.reps ?? 0);
    if (v > best) best = v;
  }
  return best;
}
