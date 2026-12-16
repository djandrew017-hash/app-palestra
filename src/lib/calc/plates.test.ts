import { describe, expect, it } from 'vitest';
import { platesForTarget } from './plates';

const STD = [25, 20, 15, 10, 5, 2.5, 1.25];

describe('platesForTarget', () => {
  it('100 kg con bilanciere da 20: 25 + 15 per lato', () => {
    expect(platesForTarget(100, 20, STD)).toEqual({
      perSide: [
        { plateKg: 25, count: 1 },
        { plateKg: 15, count: 1 },
      ],
      achievedKg: 100,
      remainderKg: 0,
    });
  });
  it('gestisce i decimali (62,5 kg)', () => {
    const r = platesForTarget(62.5, 20, STD);
    expect(r.perSide).toEqual([
      { plateKg: 20, count: 1 },
      { plateKg: 1.25, count: 1 },
    ]);
    expect(r.achievedKg).toBe(62.5);
  });
  it('più dischi uguali (180 kg)', () => {
    expect(platesForTarget(180, 20, STD).perSide).toEqual([
      { plateKg: 25, count: 3 },
      { plateKg: 5, count: 1 },
    ]);
  });
  it('bilanciere configurabile (15 kg)', () => {
    expect(platesForTarget(35, 15, STD).perSide).toEqual([{ plateKg: 10, count: 1 }]);
  });
  it('target sotto o uguale al bilanciere: nessun disco', () => {
    expect(platesForTarget(20, 20, STD)).toEqual({ perSide: [], achievedKg: 20, remainderKg: 0 });
    expect(platesForTarget(10, 20, STD).perSide).toEqual([]);
  });
  it('target non raggiungibile: arrotonda per difetto e riporta il resto', () => {
    const r = platesForTarget(101, 20, STD);
    expect(r.achievedKg).toBe(100);
    expect(r.remainderKg).toBe(1);
  });
  it('rispetta il limite di dischi disponibili', () => {
    const r = platesForTarget(140, 20, STD, { 25: 1 });
    expect(r.perSide).toEqual([
      { plateKg: 25, count: 1 },
      { plateKg: 20, count: 1 },
      { plateKg: 15, count: 1 },
    ]);
  });
});
