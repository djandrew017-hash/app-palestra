import type { RecordType, SetEntry } from '@/domain/types';
import { epley1RM } from './oneRepMax';
import { isWorkingSet, setVolume } from './volume';

export type RecordSet = Pick<
  SetEntry,
  'id' | 'sessionId' | 'performedAt' | 'order' | 'type' | 'completed' | 'weightKg' | 'reps'
>;

export interface RecordCandidate {
  type: RecordType;
  value: number;
  /** Solo per max_reps_at_weight */
  weightKg?: number;
  setId?: string;
  sessionId: string;
  achievedAt: number;
}

/** Chiave univoca di un record: per "ripetizioni a un peso" include il peso. */
export function recordKey(r: Pick<RecordCandidate, 'type' | 'weightKg'>): string {
  return r.type === 'max_reps_at_weight' ? `${r.type}@${r.weightKg}` : r.type;
}

/**
 * Calcola i record personali di un esercizio dalle sue serie.
 * A parità di valore vince la prima volta in cui è stato ottenuto.
 */
export function computeRecords(sets: ReadonlyArray<RecordSet>): RecordCandidate[] {
  const sorted = [...sets].filter(isWorkingSet).sort((a, b) => a.performedAt - b.performedAt || a.order - b.order);
  const best = new Map<string, RecordCandidate>();
  const consider = (c: RecordCandidate) => {
    const k = recordKey(c);
    const prev = best.get(k);
    if (!prev || c.value > prev.value) best.set(k, c);
  };

  const volumeBySession = new Map<string, { value: number; at: number }>();

  for (const s of sorted) {
    const w = s.weightKg ?? 0;
    const r = s.reps ?? 0;
    if (w > 0 && r > 0) {
      const base = { setId: s.id, sessionId: s.sessionId, achievedAt: s.performedAt };
      consider({ type: 'max_weight', value: w, ...base });
      consider({ type: 'max_e1rm', value: epley1RM(w, r), ...base });
      consider({ type: 'max_reps_at_weight', value: r, weightKg: w, ...base });
    }
    const v = setVolume(s);
    if (v > 0) {
      const cur = volumeBySession.get(s.sessionId) ?? { value: 0, at: s.performedAt };
      cur.value += v;
      volumeBySession.set(s.sessionId, cur);
    }
  }

  const sessions = [...volumeBySession.entries()].sort((a, b) => a[1].at - b[1].at);
  for (const [sessionId, { value, at }] of sessions) {
    consider({ type: 'max_session_volume', value, sessionId, achievedAt: at });
  }

  return [...best.values()];
}

/**
 * Record battuti in una sessione: confronta i record calcolati sulle sessioni precedenti
 * con quelli che includono la sessione. Conta solo se esisteva già un valore precedente
 * (la prima volta che fai un esercizio non è un "record battuto").
 */
export function recordsBrokenInSession(
  allSets: ReadonlyArray<RecordSet>,
  sessionId: string,
  sessionStartedAt: number,
): RecordCandidate[] {
  const before = allSets.filter((s) => s.sessionId !== sessionId && s.performedAt < sessionStartedAt);
  const upTo = allSets.filter((s) => s.sessionId === sessionId || s.performedAt < sessionStartedAt);
  const prev = new Map(computeRecords(before).map((r) => [recordKey(r), r]));
  return computeRecords(upTo).filter((r) => {
    if (r.sessionId !== sessionId) return false;
    const p = prev.get(recordKey(r));
    return p !== undefined && r.value > p.value;
  });
}
