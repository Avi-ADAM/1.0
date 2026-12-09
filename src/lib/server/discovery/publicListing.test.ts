import { describe, it, expect } from 'vitest';
import { byRecentActivity, groupIdentical, isJunkText, isPastEnd, openingKey } from './publicListing';
import { excerptOf } from './normalizeCards';

describe('isJunkText', () => {
  it('treats what a broken form saved as no text', () => {
    for (const junk of ['', '   ', 'undefined', 'Undefined', ' null ', 'NaN', '[object Object]', null, undefined, 3]) {
      expect(isJunkText(junk)).toBe(true);
    }
  });

  it('keeps anything a person could have written', () => {
    for (const real of ['null pointer hunt', 'undefined behaviour in C', 'נגר', 'x']) {
      expect(isJunkText(real)).toBe(false);
    }
  });

  it('is what excerptOf applies, so the card and the translation walker agree', () => {
    expect(excerptOf('<p>undefined</p>')).toBeNull();
    expect(excerptOf('<p>two days of sanding</p>')).toBe('two days of sanding');
  });
});

describe('isPastEnd', () => {
  const NOW = Date.parse('2026-12-06T12:00:00Z');

  it('expires a mission whose end date passed', () => {
    expect(isPastEnd('2026-12-01', NOW)).toBe(true);
    expect(isPastEnd('2026-12-06T11:59:00Z', NOW)).toBe(true);
  });

  it('keeps a mission that ends later', () => {
    expect(isPastEnd('2027-01-01', NOW)).toBe(false);
  });

  it('never expires a mission with no date, or one it cannot read', () => {
    expect(isPastEnd(null, NOW)).toBe(false);
    expect(isPastEnd(undefined, NOW)).toBe(false);
    expect(isPastEnd('', NOW)).toBe(false);
    expect(isPastEnd('soon', NOW)).toBe(false);
  });
});

describe('groupIdentical / openingKey', () => {
  const card = (id: string, projectId: string, name: string, excerpt: string | null) => ({ id, projectId, name, excerpt });
  const key = (c: ReturnType<typeof card>) => openingKey(c.projectId, c.name, c.excerpt);

  it('folds identical openings of one rikma into one entry with its seats and ids', () => {
    const out = groupIdentical(
      [card('1', '7', 'Sand', 'two days'), card('2', '7', 'Paint', null), card('3', '7', ' sand ', 'Two  days'), card('4', '7', 'Sand', 'two days')],
      key
    );
    expect(out.map((c) => [c.id, c.seats, c.ids])).toEqual([
      ['1', 3, ['1', '3', '4']],
      ['2', 1, ['2']]
    ]);
  });

  it('keeps the same opening in two rikmas apart', () => {
    const out = groupIdentical([card('1', '7', 'Sand', null), card('2', '8', 'Sand', null)], key);
    expect(out).toHaveLength(2);
  });

  it('keeps openings whose descriptions differ apart', () => {
    const out = groupIdentical([card('1', '7', 'Sand', 'two days'), card('2', '7', 'Sand', 'one day')], key);
    expect(out).toHaveLength(2);
  });
});

describe('byRecentActivity', () => {
  it('puts the most recently active first, the founding date only as a fallback', () => {
    const rows = [
      { id: 'old-busy', createdAt: '2024-01-01T00:00:00Z', lastActiveAt: '2026-12-01T00:00:00Z' },
      { id: 'new-quiet', createdAt: '2026-06-01T00:00:00Z', lastActiveAt: '2026-06-01T00:00:00Z' },
      { id: 'only-created', createdAt: '2026-09-01T00:00:00Z' },
      { id: 'undated' }
    ];
    expect([...rows].sort(byRecentActivity).map((r) => r.id)).toEqual(['old-busy', 'only-created', 'new-quiet', 'undated']);
  });
});