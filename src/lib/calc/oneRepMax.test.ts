import { describe, expect, it } from 'vitest';
import { best1RM, epley1RM } from './oneRepMax';

describe('epley1RM', () => {
  it('con 1 ripetizione restituisce il peso', () => {
    expect(epley1RM(100, 1)).toBe(100);
  });
  it('applica la formula di Epley', () => {
    expect(epley1RM(100, 10)).toBeCloseTo(133.333, 2);
    expect(epley1RM(80, 5)).toBeCloseTo(93.333, 2);
  });
  it('restituisce 0 per valori non validi', () => {
    expect(epley1RM(0, 5)).toBe(0);
    expect(epley1RM(100, 0)).toBe(0);
    expect(epley1RM(-10, 5)).toBe(0);
    expect(epley1RM(Number.NaN, 5)).toBe(0);
  });
});

describe('best1RM', () => {
  it('sceglie la serie con il massimale stimato più alto', () => {
    expect(best1RM([{ weightKg: 100, reps: 5 }, { weightKg: 90, reps: 10 }, { reps: 12 }])).toBeCloseTo(120, 5);
  });
  it('restituisce 0 senza serie valide', () => {
    expect(best1RM([])).toBe(0);
    expect(best1RM([{ reps: 10 }])).toBe(0);
  });
});
