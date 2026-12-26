import { describe, expect, it } from 'vitest';
import { nearEndStage } from './nearEnd';

const HOUR = 3_600_000;
const MIN = 60_000;

describe('nearEndStage', () => {
  it('is silent before the first line, after the end, and with no allotment', () => {
    expect(nearEndStage(8 * HOUR, 10 * HOUR)).toBeNull();
    expect(nearEndStage(10 * HOUR, 10 * HOUR)).toBeNull();
    expect(nearEndStage(1, 0)).toBeNull();
    expect(nearEndStage(1, NaN)).toBeNull();
  });

  it('holds a line that a tick stepped over', () => {
    expect(nearEndStage(9 * HOUR + 37, 10 * HOUR)).toBe('10pct');
    expect(nearEndStage(9.5 * HOUR + 37, 10 * HOUR)).toBe('5pct');
    expect(nearEndStage(10 * HOUR - 5 * MIN + 37, 10 * HOUR)).toBe('5min');
    expect(nearEndStage(10 * HOUR - MIN + 37, 10 * HOUR)).toBe('1min');
  });

  it('orders the lines by what is left when the mission is short', () => {
    expect(nearEndStage(HOUR - 5.5 * MIN, HOUR)).toBe('10pct');
    expect(nearEndStage(HOUR - 4 * MIN, HOUR)).toBe('5min');
    expect(nearEndStage(HOUR - 2 * MIN, HOUR)).toBe('5pct');
    expect(nearEndStage(1000, 2 * MIN)).toBeNull();
  });
});
