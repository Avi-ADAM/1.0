import { describe, expect, it } from 'vitest';
import { reasonText } from './reasonText';

describe('reasonText', () => {
  it('joins the lines of a validation', () => {
    expect(reasonText(['Missing required parameter: name', 'Missing required parameter: kind'])).toBe(
      'Missing required parameter: name; Missing required parameter: kind'
    );
  });

  it('is text for an object too, without its secrets', () => {
    expect(reasonText({ projectId: '4', token: 'abc' })).toBe('{"projectId":"4","token":"[redacted]"}');
  });

  it('says nothing where there is nothing to say', () => {
    expect(reasonText(undefined)).toBeUndefined();
    expect(reasonText(null)).toBeUndefined();
    expect(reasonText('')).toBeUndefined();
  });

  it('is bounded, and survives a cycle', () => {
    expect(reasonText('x'.repeat(900))).toHaveLength(501);
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    expect(typeof reasonText(loop)).toBe('string');
  });
});
