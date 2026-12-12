import { describe, expect, it } from 'vitest';
import { compareByBand, levQueue, noticeBand, splitByBand } from './queue';
import type { Notice } from './types';

const NOW = Date.parse('2026-12-11T12:00:00Z');

function notice(over: Partial<Notice>): Notice {
  return {
    key: 'k',
    subject: 's',
    source: 'lev',
    kind: 'pends',
    sentence: { text: 'x' },
    detail: null,
    terms: [],
    where: null,
    deadline: null,
    urgent: false,
    clockRuns: false,
    approve: null,
    expand: { kind: 'href', href: '/lev' },
    at: null,
    ...over
  };
}

describe('noticeBand', () => {
  it('a running silence clock is "closes without you"', () => {
    expect(noticeBand(notice({ clockRuns: true, deadline: '2026-12-12T00:00:00Z' }))).toBe('silence');
  });

  it('no clock, or a clock that already ran out, is "only you can"', () => {
    expect(noticeBand(notice({ clockRuns: false }))).toBe('mine');
    expect(noticeBand(notice({ clockRuns: false, deadline: '2026-12-01T00:00:00Z' }))).toBe('mine');
  });
});

describe('compareByBand', () => {
  it('puts "only you can" first, even before an urgent silence item', () => {
    const silence = notice({ key: 'a', clockRuns: true, urgent: true, deadline: '2026-12-11T13:00:00Z' });
    const mine = notice({ key: 'b', clockRuns: false });
    expect([silence, mine].sort(compareByBand).map((n) => n.key)).toEqual(['b', 'a']);
  });

  it('inside a band keeps the notices order: urgent, then nearest deadline', () => {
    const late = notice({ key: 'late', clockRuns: true, deadline: '2026-12-20T00:00:00Z' });
    const soon = notice({ key: 'soon', clockRuns: true, deadline: '2026-12-12T00:00:00Z' });
    expect([late, soon].sort(compareByBand).map((n) => n.key)).toEqual(['soon', 'late']);
  });
});

describe('offer band', () => {
  it('comes after both bands that wait for me', () => {
    const offer = notice({ key: 'o', kind: 'meData' });
    const silence = notice({ key: 's', clockRuns: true });
    const mine = notice({ key: 'm' });
    expect([offer, silence, mine].sort(compareByBand).map((n) => n.key)).toEqual(['m', 's', 'o']);
    expect(splitByBand([offer, mine]).offer.map((n) => n.key)).toEqual(['o']);
  });
});

describe('splitByBand', () => {
  it('splits without reordering inside a band', () => {
    const list = [
      notice({ key: '1', clockRuns: true }),
      notice({ key: '2' }),
      notice({ key: '3', clockRuns: true }),
      notice({ key: '4' })
    ];
    const { mine, silence } = splitByBand(list);
    expect(mine.map((n) => n.key)).toEqual(['2', '4']);
    expect(silence.map((n) => n.key)).toEqual(['1', '3']);
  });
});

describe('levQueue', () => {
  const vote = { ani: 'pends', pl: 100, id: 1, coinlapach: 'p1', projectId: 7, projectName: 'Gefen', name: 'Logo' };
  const signed = { ...vote, id: 2, coinlapach: 'p2', already: true, pl: 700 };
  const timer = { ani: 'mtaha', pl: 0, id: 3, coinlapach: 'm3', projectId: 7 };
  const suggestion = { ani: 'meData', pl: 400, id: 4, coinlapach: 's4', projectId: 7 };

  it('puts every item in exactly one place, in order', () => {
    const q = levQueue([timer, vote, suggestion, signed], NOW);
    expect(q.notices.map((n) => n.expand.kind === 'lev' && n.expand.coinlapach)).toEqual(['p1', 's4']);
    expect(q.doing.map((r) => r.coinlapach)).toEqual(['m3']);
    expect(q.others.map((r) => r.coinlapach)).toEqual(['p2']);
  });

  it('a suggestion is a sentence in the offer band, never "only you can"', () => {
    const q = levQueue([suggestion], NOW);
    expect(q.notices).toHaveLength(1);
    expect(noticeBand(q.notices[0])).toBe('offer');
  });

  it('a vote I already cast waits on others, not on me', () => {
    const q = levQueue([signed], NOW);
    expect(q.notices).toEqual([]);
    expect(q.others).toHaveLength(1);
  });
});
