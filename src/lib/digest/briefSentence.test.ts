import { describe, expect, it } from 'vitest';
import { briefClauses, nearestSilence } from './briefSentence.js';
import { composeDigest } from './compose.js';
import { emptyHubSummary } from './hubSummary.js';
import { emptyWorkSummary } from './work.js';
import { emptySuggestionSummary } from './suggestions.js';
import { emptyWhatsNew } from './whatsNew.js';

const NOW = Date.parse('2026-12-09T10:00:00Z');
const inHours = (h: number) => new Date(NOW + h * 3600_000).toISOString();

function payload(over: {
  missions?: number;
  overdue?: number;
  sales?: number;
  newMissions?: number;
  messages?: number;
  suggestions?: number;
  leads?: number;
}) {
  const work = emptyWorkSummary();
  work.missions.active = over.missions ?? 0;
  work.tasks.overdue = over.overdue ?? 0;
  work.tasks.open = over.overdue ?? 0;
  const whatsNew = emptyWhatsNew(inHours(-24));
  whatsNew.byKind.sales = over.sales ?? 0;
  whatsNew.byKind.missions = over.newMissions ?? 0;
  whatsNew.byKind.messages = over.messages ?? 0;
  whatsNew.total = (over.sales ?? 0) + (over.newMissions ?? 0) + (over.messages ?? 0);
  const suggestions = emptySuggestionSummary();
  suggestions.count = over.suggestions ?? 0;
  return composeDigest({
    userId: '1',
    hub: emptyHubSummary(),
    work,
    suggestions,
    whatsNew,
    leads: { attention: over.leads ?? 0, projects: [] },
    now: NOW
  });
}

describe('nearestSilence', () => {
  it('picks the soonest deadline whose clock still runs', () => {
    expect(
      nearestSilence(
        [
          { deadline: inHours(30), clockRuns: true },
          { deadline: inHours(5), clockRuns: false }, // waits for a signature
          { deadline: inHours(12), clockRuns: true },
          { deadline: inHours(-2), clockRuns: true } // already past
        ],
        NOW
      )
    ).toBe(inHours(12));
  });

  it('is null when silence will decide nothing', () => {
    expect(nearestSilence([{ deadline: null, clockRuns: true }], NOW)).toBeNull();
    expect(nearestSilence([{ deadline: inHours(3), clockRuns: false }], NOW)).toBeNull();
  });
});

describe('briefClauses', () => {
  it('says "nothing waits" rather than "0 votes"', () => {
    expect(briefClauses({ kpi: { votes: 0 }, topFive: [] }, null, NOW)).toEqual([{ key: 'caughtUp' }]);
  });

  it('names the votes and when silence approves the nearest one', () => {
    const clauses = briefClauses(
      { kpi: { votes: 2 }, topFive: [{ deadline: inHours(20), clockRuns: true }] },
      null,
      NOW
    );
    expect(clauses).toEqual([
      { key: 'waiting', count: 2, href: '/lev?focus=votes' },
      { key: 'silence', at: inHours(20) }
    ]);
  });

  it('promises no silence for votes that wait for a signature', () => {
    const keys = briefClauses(
      { kpi: { votes: 1 }, topFive: [{ deadline: inHours(20), clockRuns: false }] },
      null,
      NOW
    ).map((c) => c.key);
    expect(keys).toEqual(['waiting']);
  });

  it('grows with the brief, in a fixed order, and skips what is zero', () => {
    const clauses = briefClauses(
      { kpi: { votes: 0 }, topFive: [] },
      payload({ missions: 3, overdue: 1, sales: 2, newMissions: 4, suggestions: 1, leads: 0 }),
      NOW
    );
    expect(clauses.map((c) => [c.key, c.count])).toEqual([
      ['caughtUp', undefined],
      ['missions', 3],
      ['overdue', 1],
      ['sales', 2],
      ['whatsNew', 4],
      ['found', 1]
    ]);
  });

  it('counts rikma-conversation messages apart, and leads to the conversations', () => {
    const clauses = briefClauses({ kpi: { votes: 0 }, topFive: [] }, payload({ newMissions: 2, messages: 5 }), NOW);
    expect(clauses.map((c) => [c.key, c.count])).toEqual([
      ['caughtUp', undefined],
      ['whatsNew', 2],
      ['rikmaMessages', 5]
    ]);
    expect(clauses.at(-1)?.href).toBe('/forum');
  });

  it('counts sales apart from the rest of what is new', () => {
    const keys = briefClauses({ kpi: { votes: 0 }, topFive: [] }, payload({ sales: 1 }), NOW).map((c) => c.key);
    expect(keys).toEqual(['caughtUp', 'sales']);
  });

  it('includes enquiries waiting on the member', () => {
    const c = briefClauses({ kpi: { votes: 0 }, topFive: [] }, payload({ leads: 2 }), NOW);
    expect(c.find((x) => x.key === 'leads')?.count).toBe(2);
  });
});
