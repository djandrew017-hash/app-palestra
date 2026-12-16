import { describe, expect, it } from 'vitest';
import { formatVolume, formatWeight, fromKg, toKg } from './units';

describe('units', () => {
  it('conversione kg ↔ lb andata e ritorno', () => {
    expect(fromKg(100, 'lb')).toBeCloseTo(220.462, 2);
    expect(toKg(fromKg(82.5, 'lb'), 'lb')).toBeCloseTo(82.5, 6);
    expect(fromKg(100, 'kg')).toBe(100);
  });
  it('formattazione italiana', () => {
    expect(formatWeight(82.5, 'kg')).toBe('82,5 kg');
    expect(formatVolume(12345, 'kg')).toBe('12,3 t');
    expect(formatVolume(5657, 'kg', true)).toBe('5,7 t');
    expect(formatVolume(4500, 'kg')).toBe('4500 kg'); // in italiano il separatore delle migliaia parte da 5 cifre;
  });
});
