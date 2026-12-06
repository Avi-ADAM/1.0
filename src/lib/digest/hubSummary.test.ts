import { describe, expect, it } from 'vitest';
import {
  clockStalled,
  clockStillRuns,
  compareFeedItems,
  isUrgent,
  maapSilenceCounts,
  needsOrderedVote,
  needsSimpleVote,
  processHubSummary,
  type HubFeedItem
} from './hubSummary';

const NOW = Date.parse('2026-09-11T06:00:00.000Z');
const HOUR = 60 * 60 * 1000;
const at = (ms: number) => new Date(ms).toISOString();
const vote = (uid: string, order?: number) => ({
  what: true,
  order,
  users_permissions_user: { data: { id: uid } }
});
const tg = (date: string | null) => ({ data: date ? { attributes: { date } } : null });

function raw(project: Record<string, unknown>, extra: Record<string, unknown> = {}) {
  return {
    data: {
      usersPermissionsUser: {
        data: {
          id: '7',
          attributes: {
            username: 'dana',
            projects_1s: { data: [{ id: '3', attributes: { projectName: 'Garden', ...project } }] },
            ...extra
          }
        }
      }
    }
  };
}

describe('vote predicates', () => {
  it('simple vote: owed until the user has any vote entry', () => {
    expect(needsSimpleVote([], '7')).toBe(true);
    expect(needsSimpleVote([vote('8')], '7')).toBe(true);
    expect(needsSimpleVote([vote('7')], '7')).toBe(false);
  });

  it('ordered vote: owed again when a new round opens', () => {
    expect(needsOrderedVote([vote('7', 1)], 1, '7')).toBe(false);
    // someone countered → round 2; the user's round-1 vote no longer covers it
    expect(needsOrderedVote([vote('7', 1), vote('8', 2)], 1, '7')).toBe(true);
    // the nego count alone can open the round
    expect(needsOrderedVote([vote('7', 1)], 2, '7')).toBe(true);
  });

  it('matches a numeric uid against string GraphQL ids', () => {
    expect(needsSimpleVote([vote('7')], 7 as unknown as string)).toBe(false);
  });

  it('urgent = deadline inside the next 24h, not in the past', () => {
    expect(isUrgent(at(NOW + 2 * HOUR), NOW)).toBe(true);
    expect(isUrgent(at(NOW + 30 * HOUR), NOW)).toBe(false);
    expect(isUrgent(at(NOW - HOUR), NOW)).toBe(false);
    expect(isUrgent(null, NOW)).toBe(false);
  });
});

describe('processHubSummary', () => {
  it('returns the empty summary for a missing user', () => {
    const s = processHubSummary({ data: { usersPermissionsUser: { data: null } } }, '7', NOW);
    expect(s.kpi.votes).toBe(0);
    expect(s.feed).toEqual([]);
    expect(s.projectIds).toEqual([]);
  });

  it('counts owed votes across kinds and sorts urgent first', () => {
    const s = processHubSummary(
      raw({
        decisions: {
          data: [
            { id: '1', attributes: { vots: [], createdAt: at(NOW - 50 * HOUR), timegrama: tg(at(NOW + 40 * HOUR)) } }
          ]
        },
        finiapruvals: {
          data: [
            { id: '2', attributes: { missname: 'Fence', vots: [], timegrama: tg(at(NOW + 3 * HOUR)) } },
            { id: '9', attributes: { missname: 'Done', vots: [vote('7')], timegrama: tg(null) } }
          ]
        },
        tosplits: { data: [{ id: '4', attributes: { name: 'Q3 split', vots: [vote('8', 1)] } }] }
      }),
      '7',
      NOW
    );
    expect(s.kpi.votes).toBe(3);
    expect(s.kpi.urgent).toBe(1);
    expect(s.feed.map((f) => `${f.type}:${f.id}`)).toEqual(['fiapp:2', 'hachla:1', 'haluk:4']);
    expect(s.topFive).toHaveLength(3);
    expect(s.projectIds).toEqual(['3']);
    expect(s.feed[0]).toMatchObject({ projectId: '3', projectName: 'Garden', urgent: true, title: 'Fence' });
  });

  it('topFive is the head of the full feed', () => {
    const decisions = Array.from({ length: 7 }, (_, i) => ({ id: String(i), attributes: { vots: [] } }));
    const s = processHubSummary(raw({ decisions: { data: decisions } }), '7', NOW);
    expect(s.feed).toHaveLength(7);
    expect(s.topFive).toEqual(s.feed.slice(0, 5));
  });

  it('keeps the hub KPIs it always had', () => {
    const s = processHubSummary(
      raw(
        { sheiruts: { data: [{ attributes: { moneyTransfered: true, productExepted: false } }] } },
        {
          sheiruts: { data: [{ attributes: { moneyTransfered: true, productExepted: true } }] },
          mesimabetahaliches: { data: [{ id: '1' }, { id: '2' }] }
        }
      ),
      '7',
      NOW
    );
    expect(s.kpi).toMatchObject({ activePurchases: 0, activeSales: 1, suggestions: 2 });
    expect(s.username).toBe('dana');
  });
});

// docs/inprogress/PLAN_CONVERSION_FUNNEL.md C1: the queue promised "approved
// automatically" on cycles whose deadline passed in July — silence was never
// going to approve them (PLAN_TIMEGRAMA D1).
describe('silence clock', () => {
  const closedTg = (date: string) => ({ data: { attributes: { date, done: true } } });
  const responsible = (uid: string) => ({
    data: { attributes: { name: 'Server', users_permissions_user: { data: { id: uid } } } }
  });
  const no = (uid: string, order?: number) => ({ ...vote(uid, order), what: false });

  it('clockStillRuns: only a deadline ahead, on a clock not closed', () => {
    expect(clockStillRuns(at(NOW + HOUR), NOW)).toBe(true);
    expect(clockStillRuns(at(NOW - HOUR), NOW)).toBe(false);
    expect(clockStillRuns(at(NOW + HOUR), NOW, true)).toBe(false);
    expect(clockStillRuns(null, NOW)).toBe(false);
    expect(clockStillRuns('not a date', NOW)).toBe(false);
  });

  it('maapSilenceCounts: the responsible member signed the standing round', () => {
    expect(maapSilenceCounts({ mashabetahalich: responsible('5'), vots: [vote('5')] })).toBe(true);
    expect(maapSilenceCounts({ mashabetahalich: responsible('5'), vots: [vote('8')] })).toBe(false);
    // a "no" is not a signature
    expect(maapSilenceCounts({ mashabetahalich: responsible('5'), vots: [no('5')] })).toBe(false);
    // a counter opened round 1; the responsible member's round-0 yes no longer stands
    expect(maapSilenceCounts({ mashabetahalich: responsible('5'), vots: [vote('5', 0), vote('8', 1)] })).toBe(false);
    expect(maapSilenceCounts({ mashabetahalich: responsible('5'), vots: [vote('8', 1), vote('5', 1)] })).toBe(true);
    // nobody is on the hook: the handler ends the clock, nothing matures
    expect(maapSilenceCounts({ mashabetahalich: { data: { attributes: { name: 'x' } } }, vots: [vote('5')] })).toBe(false);
  });

  it('a passed deadline or a closed clock waits for a signature, not silence', () => {
    const s = processHubSummary(
      raw({
        decisions: {
          data: [
            { id: '1', attributes: { vots: [], timegrama: tg(at(NOW + 40 * HOUR)) } },
            { id: '2', attributes: { vots: [], timegrama: tg(at(NOW - 2000 * HOUR)) } },
            { id: '3', attributes: { vots: [], timegrama: closedTg(at(NOW + 3 * HOUR)) } }
          ]
        }
      }),
      '7',
      NOW
    );
    const byId = Object.fromEntries(s.feed.map((f) => [f.id, f]));
    expect(byId['1'].clockRuns).toBe(true);
    expect(byId['2'].clockRuns).toBe(false);
    expect(byId['3']).toMatchObject({ clockRuns: false, urgent: false });
  });

  it("a monthly cycle runs on silence only after its responsible member's own yes", () => {
    const s = processHubSummary(
      raw({
        maaps: {
          data: [
            { id: '10', attributes: { name: 'Server', mashabetahalich: responsible('5'), vots: [], timegrama: tg(at(NOW + 5 * HOUR)) } },
            { id: '11', attributes: { name: 'Server', mashabetahalich: responsible('5'), vots: [vote('5')], timegrama: tg(at(NOW + 5 * HOUR)) } },
            // the viewer is the responsible member: their silence never signs a figure
            { id: '12', attributes: { name: 'Soap', mashabetahalich: responsible('7'), vots: [], timegrama: tg(at(NOW + 5 * HOUR)) } }
          ]
        }
      }),
      '7',
      NOW
    );
    const byId = Object.fromEntries(s.feed.map((f) => [f.id, f]));
    expect(byId['10'].clockRuns).toBe(false);
    expect(byId['11'].clockRuns).toBe(true);
    expect(byId['12'].clockRuns).toBe(false);
  });

  // C1.4: the safety net's signal.
  it('clockStalled: a clock still open a day after silence should have decided', () => {
    expect(clockStalled(at(NOW - 25 * HOUR), NOW)).toBe(true);
    // within the grace day the hourly run may not have reached it yet
    expect(clockStalled(at(NOW - 23 * HOUR), NOW)).toBe(false);
    expect(clockStalled(at(NOW + HOUR), NOW)).toBe(false);
    // closed: it was decided (or ended) — not stuck
    expect(clockStalled(at(NOW - 99 * HOUR), NOW, true)).toBe(false);
    // waiting for a signature by design (an unsigned cycle) — not stuck
    expect(clockStalled(at(NOW - 99 * HOUR), NOW, false, false)).toBe(false);
    expect(clockStalled(null, NOW)).toBe(false);
  });

  it('marks a stuck clock on the feed, never an unsigned cycle', () => {
    const s = processHubSummary(
      raw({
        decisions: { data: [{ id: '1', attributes: { vots: [], timegrama: tg(at(NOW - 30 * HOUR)) } }] },
        maaps: {
          data: [
            { id: '10', attributes: { name: 'Server', mashabetahalich: responsible('5'), vots: [], timegrama: tg(at(NOW - 30 * HOUR)) } },
            { id: '11', attributes: { name: 'Server', mashabetahalich: responsible('5'), vots: [vote('5')], timegrama: tg(at(NOW - 30 * HOUR)) } }
          ]
        }
      }),
      '7',
      NOW
    );
    const byId = Object.fromEntries(s.feed.map((f) => [f.id, f]));
    expect(byId['1'].clockStalled).toBe(true);
    expect(byId['10'].clockStalled).toBe(false);
    expect(byId['11'].clockStalled).toBe(true);
  });

  // C1.2: the cycles of one expense lead to one page.
  it('a monthly cycle carries its recurring resource; other kinds carry none', () => {
    const engine = (id: string) => ({ data: { id, attributes: { name: 'Server', users_permissions_user: { data: { id: '5' } } } } });
    const s = processHubSummary(
      raw({
        decisions: { data: [{ id: '1', attributes: { vots: [] } }] },
        maaps: { data: [{ id: '10', attributes: { name: 'Server', mashabetahalich: engine('33'), vots: [] } }] }
      }),
      '7',
      NOW
    );
    const byId = Object.fromEntries(s.feed.map((f) => [f.id, f]));
    expect(byId['10'].groupId).toBe('33');
    expect(byId['1'].groupId).toBeNull();
  });

  it('a deadline that passed sorts after the live clocks, not ahead of them', () => {
    const item = (id: string, deadline: string | null, clockRuns: boolean, createdAt: string): HubFeedItem => ({
      id,
      type: 'hachla',
      title: '',
      projectId: '3',
      projectName: 'Garden',
      urgent: false,
      deadline,
      clockRuns,
      clockStalled: false,
      groupId: null,
      createdAt
    });
    const stale = item('stale', at(NOW - 2000 * HOUR), false, at(NOW - 3000 * HOUR));
    const live = item('live', at(NOW + 40 * HOUR), true, at(NOW - HOUR));
    const none = item('none', null, false, at(NOW - 4000 * HOUR));
    expect([stale, live, none].sort(compareFeedItems).map((f) => f.id)).toEqual(['live', 'none', 'stale']);
  });
});
