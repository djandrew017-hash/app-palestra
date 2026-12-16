import { describe, expect, it } from 'vitest';
import { buildHeatmap, sumByDay } from './heatmap';

const d = (s: string) => new Date(s).getTime();

describe('heatmap', () => {
  it('costruisce settimane × giorni con livelli di intensità', () => {
    const values = sumByDay([
      { at: d('2026-12-14T18:00'), value: 1000 },
      { at: d('2026-12-14T19:00'), value: 1000 },
      { at: d('2026-12-08T18:00'), value: 500 },
    ]);
    const grid = buildHeatmap(values, 2, d('2026-12-16T12:00'), 1);
    expect(grid).toHaveLength(2);
    expect(grid[0]).toHaveLength(7);
    expect(grid[1]![0]).toMatchObject({ value: 2000, level: 4, future: false }); // lunedì 14
    expect(grid[0]![1]).toMatchObject({ value: 500, level: 1 }); // martedì 8
    expect(grid[1]![6]!.future).toBe(true); // domenica 20
  });
});
