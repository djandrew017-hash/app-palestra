import { addDays, startOfDay, startOfWeek } from 'date-fns';

export interface HeatCell {
  date: number;
  value: number;
  /** 0 = nessun allenamento, 1–4 = intensità */
  level: 0 | 1 | 2 | 3 | 4;
  future: boolean;
}

/**
 * Griglia stile GitHub: una colonna per settimana (dalla più vecchia), 7 righe per i giorni.
 * `values` associa l'inizio del giorno (ms) a un valore (es. volume o numero di sessioni).
 */
export function buildHeatmap(
  values: ReadonlyMap<number, number>,
  weeks: number,
  now: number,
  weekStartsOn: 0 | 1 = 1,
): HeatCell[][] {
  const today = startOfDay(now).getTime();
  const firstWeek = addDays(startOfWeek(now, { weekStartsOn }), -7 * (weeks - 1));
  const max = Math.max(0, ...values.values());
  const cols: HeatCell[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col: HeatCell[] = [];
    for (let d = 0; d < 7; d++) {
      const date = addDays(firstWeek, w * 7 + d).getTime();
      const value = values.get(date) ?? 0;
      const level =
        value <= 0 || max <= 0 ? 0 : (Math.min(4, Math.max(1, Math.ceil((value / max) * 4))) as 1 | 2 | 3 | 4);
      col.push({ date, value, level, future: date > today });
    }
    cols.push(col);
  }
  return cols;
}

/** Somma valori per giorno. */
export function sumByDay(items: ReadonlyArray<{ at: number; value: number }>): Map<number, number> {
  const m = new Map<number, number>();
  for (const it of items) {
    const k = startOfDay(it.at).getTime();
    m.set(k, (m.get(k) ?? 0) + it.value);
  }
  return m;
}
