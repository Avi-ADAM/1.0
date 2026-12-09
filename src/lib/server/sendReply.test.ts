import { describe, expect, it } from 'vitest';
import { hasNoAnswer, wasRefused } from './sendReply.js';

describe('wasRefused', () => {
  it('reads a guard refusal from /api/send as a refusal', () => {
    const res = { message: 'Forbidden: Only members can read the rikma’s internal details' };
    expect(wasRefused(res)).toBe(true);
    // the shape hasNoAnswer alone would take for a timeout
    expect(hasNoAnswer(res)).toBe(true);
  });

  it('does not take a timeout or an answer for a refusal', () => {
    expect(wasRefused({ message: 'The server did not answer in time' })).toBe(false);
    expect(wasRefused({ errors: [{ message: 'Forbidden' }] })).toBe(false);
    expect(wasRefused({ data: { project: { data: null } }, message: 'Forbidden: x' })).toBe(false);
    expect(wasRefused(null)).toBe(false);
    expect(wasRefused('Forbidden')).toBe(false);
  });
});
