import { describe, expect, it } from 'vitest';
import { currentDayStreak, currentWeekStreak, longestDayStreak, sessionsPerWeek } from './streaks';

const d = (s: string) => new Date(s).getTime();

describe('streaks', () => {
  const now = d('2026-12-16T18:00:00'); // mercoledì
  it('giorni consecutivi fino a oggi', () => {
    expect(currentDayStreak([d('2026-12-14T10:00'), d('2026-12-15T10:00'), d('2026-12-16T09:00')], now)).toBe(3);
  });
  it("vale anche se l'ultimo allenamento è ieri", () => {
    expect(currentDayStreak([d('2026-12-14T10:00'), d('2026-12-15T10:00')], now)).toBe(2);
  });
  it('si azzera dopo un giorno di pausa', () => {
    expect(currentDayStreak([d('2026-12-13T10:00')], now)).toBe(0);
  });
  it('settimane consecutive', () => {
    expect(currentWeekStreak([d('2026-12-01T10:00'), d('2026-12-08T10:00'), d('2026-12-15T10:00')], now)).toBe(3);
    expect(currentWeekStreak([d('2026-11-24T10:00'), d('2026-12-08T10:00')], now)).toBe(1);
  });
  it('serie più lunga', () => {
    expect(
      longestDayStreak([
        d('2026-12-01T10:00'),
        d('2026-12-02T10:00'),
        d('2026-12-02T19:00'),
        d('2026-12-03T10:00'),
        d('2026-12-10T10:00'),
      ]),
    ).toBe(3);
    expect(longestDayStreak([])).toBe(0);
  });
  it('sessioni per settimana (lunedì)', () => {
    const m = sessionsPerWeek([d('2026-12-14T10:00'), d('2026-12-16T10:00'), d('2026-12-13T10:00')], 1);
    expect(m.get(d('2026-12-14T00:00'))).toBe(2);
    expect(m.get(d('2026-12-07T00:00'))).toBe(1);
  });
});
