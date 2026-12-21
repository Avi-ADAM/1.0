import { describe, expect, it } from 'vitest';
import { EXTRACT_PER_MINUTE, takeExtract } from './publicQuota';

describe('takeExtract', () => {
  it('stops one guest without touching another', () => {
    for (let i = 0; i < EXTRACT_PER_MINUTE.guest; i++) expect(takeExtract(undefined, '203.0.113.1').ok).toBe(true);
    const refused = takeExtract(undefined, '203.0.113.1');
    expect(refused.ok).toBe(false);
    expect(refused.retryAfterSeconds).toBeGreaterThan(0);
    expect(takeExtract(undefined, '203.0.113.2').ok).toBe(true);
  });

  it('gives a member the wider allowance, by account and not by address', () => {
    for (let i = 0; i < EXTRACT_PER_MINUTE.member; i++) expect(takeExtract('7', '203.0.113.1').ok).toBe(true);
    expect(takeExtract('7', '203.0.113.99').ok).toBe(false);
  });
});
