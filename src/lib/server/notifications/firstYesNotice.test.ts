import { describe, expect, it } from 'vitest';
import { candidacyFirstYes, formatDeadline } from './firstYesNotice';
import { CHANNELS_BY_INTENT } from './intent';

const DEADLINE = '2026-12-14T16:00:00Z';

describe('candidacyFirstYes', () => {
  it('tells only the candidate, on every channel including email', () => {
    const n = candidacyFirstYes({ kind: 'ask', candidateId: 42, name: 'Logo', projectName: 'Bakery', deadline: DEADLINE, url: '/lev' });
    expect(n.to).toEqual({ userIds: [42] });
    expect(n.intent).toBe('milestone');
    expect(CHANNELS_BY_INTENT.milestone).toEqual(expect.arrayContaining(['email', 'push', 'telegram', 'socket']));
    expect(n.kind).toBe('firstYes:ask');
  });

  it('names what was applied for, the rikma, and when silence approves it', () => {
    const n = candidacyFirstYes({ kind: 'ask', candidateId: 1, name: 'Logo', projectName: 'Bakery', deadline: DEADLINE, url: '/lev' });
    expect(n.title.he).toContain('"Logo"');
    expect(n.body.he).toContain('"Bakery"');
    expect(n.body.he).toContain(formatDeadline(DEADLINE, 'he')!);
    expect(n.body.en).toContain(formatDeadline(DEADLINE, 'en')!);
    expect(n.body.en).toMatch(/approved automatically/);
  });

  it('without a deadline it still says silence approves it, never an empty date', () => {
    const n = candidacyFirstYes({ kind: 'product', candidateId: 1, name: 'Bread', deadline: null, url: '/deals/request/9' });
    expect(n.body.he).toContain('בזמן התגובה של הרקמה');
    expect(n.body.en).toContain("rikma's response time");
    expect(n.url).toBe('/deals/request/9');
  });

  it('formats in the site timezone and survives a bad date', () => {
    expect(formatDeadline('not a date', 'en')).toBeNull();
    expect(formatDeadline(null, 'he')).toBeNull();
    // 16:00Z is 18:00 in Jerusalem in December.
    expect(formatDeadline(DEADLINE, 'en')).toContain('18:00');
  });
});
