import { addDays, addWeeks, differenceInCalendarDays, startOfDay, startOfWeek } from 'date-fns';

/** Numero di sessioni per settimana (chiave = inizio settimana in ms). */
export function sessionsPerWeek(timestamps: ReadonlyArray<number>, weekStartsOn: 0 | 1 = 1): Map<number, number> {
  const out = new Map<number, number>();
  for (const t of timestamps) {
    const k = startOfWeek(t, { weekStartsOn }).getTime();
    out.set(k, (out.get(k) ?? 0) + 1);
  }
  return out;
}

/**
 * Giorni consecutivi di allenamento che arrivano a oggi (o a ieri, se oggi non ti sei
 * ancora allenato).
 */
export function currentDayStreak(timestamps: ReadonlyArray<number>, now: number = Date.now()): number {
  const days = new Set(timestamps.map((t) => startOfDay(t).getTime()));
  let cursor = startOfDay(now);
  if (!days.has(cursor.getTime())) cursor = addDays(cursor, -1);
  let streak = 0;
  while (days.has(cursor.getTime())) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Settimane consecutive con almeno una sessione, fino alla settimana corrente (o la precedente). */
export function currentWeekStreak(
  timestamps: ReadonlyArray<number>,
  now: number = Date.now(),
  weekStartsOn: 0 | 1 = 1,
): number {
  const weeks = new Set(timestamps.map((t) => startOfWeek(t, { weekStartsOn }).getTime()));
  let cursor = startOfWeek(now, { weekStartsOn });
  if (!weeks.has(cursor.getTime())) cursor = addWeeks(cursor, -1);
  let streak = 0;
  while (weeks.has(cursor.getTime())) {
    streak++;
    cursor = addWeeks(cursor, -1);
  }
  return streak;
}

/** Serie di giorni consecutivi più lunga di sempre. */
export function longestDayStreak(timestamps: ReadonlyArray<number>): number {
  const days = [...new Set(timestamps.map((t) => startOfDay(t).getTime()))].sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  let prev: number | undefined;
  for (const d of days) {
    run = prev !== undefined && differenceInCalendarDays(d, prev) === 1 ? run + 1 : 1;
    if (run > best) best = run;
    prev = d;
  }
  return best;
}
