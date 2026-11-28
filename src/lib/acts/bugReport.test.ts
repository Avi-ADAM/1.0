import { describe, it, expect } from 'vitest';
import { BUG_TAG, formatBug, parseBug } from './bugReport';

describe('bug template', () => {
  it('round-trips, multi-line fields included', () => {
    const bug = { happened: 'the pay button does nothing\nno error either', expected: 'go to payment', where: 'checkout, iPhone Safari' };
    const des = formatBug(bug);
    expect(des.startsWith(BUG_TAG)).toBe(true);
    expect(parseBug(des)).toEqual(bug);
  });

  it('leaves out empty fields', () => {
    const des = formatBug({ happened: 'no sound', expected: '  ' });
    expect(des).toBe(`${BUG_TAG}\n🐞 no sound`);
    expect(parseBug(des)).toEqual({ happened: 'no sound', expected: '', where: '' });
  });

  it('an ordinary description is not a bug', () => {
    expect(parseBug('just do it')).toBeNull();
    expect(parseBug(null)).toBeNull();
  });
});
