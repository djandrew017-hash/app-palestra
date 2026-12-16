import { describe, expect, it } from 'vitest';
import type { Session } from '@/domain/types';
import { restAfterSet } from './actions';

const session = {
  exercises: [
    { id: 'a', exerciseId: 'x', restSec: 90 },
    { id: 'b', exerciseId: 'y', restSec: 60, groupId: 'g' },
    { id: 'c', exerciseId: 'z', restSec: 75, groupId: 'g' },
  ],
  groups: [{ id: 'g', type: 'superset' }],
} as unknown as Session;

describe('restAfterSet', () => {
  it("esercizio singolo: recupero dell'esercizio", () => {
    expect(restAfterSet(session, session.exercises[0]!)).toBe(90);
  });
  it("superserie: nessun recupero tra gli esercizi, poi quello dell'ultimo", () => {
    expect(restAfterSet(session, session.exercises[1]!)).toBeNull();
    expect(restAfterSet(session, session.exercises[2]!)).toBe(75);
  });
  it('circuito: recupero tra i giri', () => {
    const c = { ...session, groups: [{ id: 'g', type: 'circuit', restAfterRoundSec: 120 }] } as Session;
    expect(restAfterSet(c, c.exercises[2]!)).toBe(120);
  });
});
