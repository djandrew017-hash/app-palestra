import { describe, expect, it } from 'vitest';
import { formatDecimal, parseDecimal, parseDuration } from './parse';

describe('parse', () => {
  it('decimali con virgola o punto', () => {
    expect(parseDecimal('82,5')).toBe(82.5);
    expect(parseDecimal('82.5')).toBe(82.5);
    expect(parseDecimal(' 100 ')).toBe(100);
    expect(parseDecimal('')).toBeUndefined();
    expect(parseDecimal('abc')).toBeUndefined();
    expect(parseDecimal('-5')).toBeUndefined();
  });
  it('durate', () => {
    expect(parseDuration('1:30')).toBe(90);
    expect(parseDuration('45')).toBe(45);
    expect(parseDuration('1:02:03')).toBe(3723);
    expect(parseDuration('x')).toBeUndefined();
  });
  it('formato italiano', () => {
    expect(formatDecimal(82.5)).toBe('82,5');
    expect(formatDecimal(1000)).toBe('1000');
    expect(formatDecimal(undefined)).toBe('');
  });
});
