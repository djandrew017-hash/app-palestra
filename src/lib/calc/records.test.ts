import { describe, expect, it } from 'vitest';
import { computeRecords, recordKey, recordsBrokenInSession, type RecordSet } from './records';

let n = 0;
const set = (
  sessionId: string,
  performedAt: number,
  weightKg: number,
  reps: number,
  p: Partial<RecordSet> = {},
): RecordSet => ({
  id: `s${++n}`,
  sessionId,
  performedAt,
  order: n,
  type: 'normal',
  completed: true,
  weightKg,
  reps,
  ...p,
});

const byKey = (rs: ReturnType<typeof computeRecords>) => Object.fromEntries(rs.map((r) => [recordKey(r), r]));

describe('computeRecords', () => {
  const sets = [
    set('a', 1, 100, 5),
    set('a', 1, 100, 5),
    set('b', 2, 105, 3),
    set('b', 2, 80, 12),
    set('b', 2, 60, 10, { type: 'warmup' }),
    set('c', 3, 110, 1, { completed: false }),
  ];
  const r = byKey(computeRecords(sets));

  it('peso massimo', () => {
    expect(r['max_weight']?.value).toBe(105);
    expect(r['max_weight']?.sessionId).toBe('b');
  });
  it('1RM stimato massimo', () => {
    // 80×12 → 112; 100×5 → 116.67; 105×3 → 115.5
    expect(r['max_e1rm']?.value).toBeCloseTo(116.667, 2);
    expect(r['max_e1rm']?.sessionId).toBe('a');
  });
  it('volume massimo per sessione', () => {
    // a: 1000, b: 315 + 960 = 1275
    expect(r['max_session_volume']?.value).toBe(1275);
    expect(r['max_session_volume']?.sessionId).toBe('b');
  });
  it('più ripetizioni a un dato peso', () => {
    expect(r['max_reps_at_weight@100']?.value).toBe(5);
    expect(r['max_reps_at_weight@80']?.value).toBe(12);
    expect(r['max_reps_at_weight@60']).toBeUndefined();
  });
  it('ignora riscaldamento e serie non completate', () => {
    expect(r['max_reps_at_weight@110']).toBeUndefined();
  });
  it('a parità vince la prima volta', () => {
    expect(r['max_reps_at_weight@100']?.setId).toBe(sets[0]!.id);
  });
});

describe('recordsBrokenInSession', () => {
  it('trova solo i record migliorati rispetto al passato', () => {
    const sets = [set('a', 1, 100, 5), set('b', 2, 100, 6), set('b', 2, 90, 5)];
    const broken = recordsBrokenInSession(sets, 'b', 2).map(recordKey).sort();
    expect(broken).toEqual(['max_e1rm', 'max_reps_at_weight@100', 'max_session_volume']);
  });
  it('la prima sessione non produce record battuti', () => {
    expect(recordsBrokenInSession([set('a', 1, 100, 5)], 'a', 1)).toEqual([]);
  });
  it('ignora le sessioni successive (modifica di una sessione passata)', () => {
    const sets = [set('a', 1, 100, 5), set('b', 2, 102.5, 5), set('c', 3, 110, 5)];
    expect(recordsBrokenInSession(sets, 'b', 2).map(recordKey)).toContain('max_weight');
  });
});
