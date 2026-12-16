import { describe, expect, it } from 'vitest';
import { formatDuration, formatDurationLong } from './format';

describe('format', () => {
  it('durate', () => {
    expect(formatDuration(125)).toBe('2:05');
    expect(formatDuration(3725)).toBe('1:02:05');
    expect(formatDuration(-3)).toBe('0:00');
    expect(formatDurationLong(4500)).toBe('1 h 15 min');
    expect(formatDurationLong(1800)).toBe('30 min');
  });
});
