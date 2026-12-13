import { describe, expect, it } from 'vitest';
import { processBacked, isBacked, MAX_BACKED_ITEMS } from './backed';
import { briefClauses } from './briefSentence';
import { composeDigest, digestCounts } from './compose';
import { emptyHubSummary } from './hubSummary';
import { emptyWorkSummary } from './work';
import { emptySuggestionSummary } from './suggestions';
import { emptyWhatsNew } from './whatsNew';

const NOW = Date.parse('2026-12-12T10:00:00Z');
const inHours = (h: number) => new Date(NOW + h * 3600_000).toISOString();
const ME = '9';
const MEMBER = '3';
const OTHER = '4';

const rel = (id: string) => ({ data: { id } });
const vote = (by: string, order = 0, what = true) => ({ what, order, users_permissions_user: rel(by) });
const project = { data: { id: '50', attributes: { projectName: 'Bakery', user_1s: { data: [{ id: MEMBER }, { id: OTHER }] } } } };

const askClock = (over: { date?: string; vots?: any[]; ordern?: number; isRishon?: boolean; done?: boolean; id?: string } = {}) => ({
  id: 't' + (over.id ?? '1'),
  attributes: {
    date: over.date ?? inHours(30),
    done: over.done ?? false,
    ask: { data: { id: over.id ?? '1', attributes: {
      archived: false,
      users_permissions_user: rel(ME),
      vots: over.vots ?? [vote(MEMBER)],
      open_mission: { data: { attributes: { name: 'Logo', isRishon: over.isRishon ?? false } } },
      project,
      negopendmissions: { data: over.ordern ? [{ attributes: { ordern: over.ordern } }] : [] }
    } } },
    askm: { data: null },
    sheirutpend: { data: null }
  }
});

const productClock = (over: { votes?: any[]; negos?: number; price?: number | null } = {}) => ({
  id: 'tp',
  attributes: {
    date: inHours(10),
    done: false,
    ask: { data: null },
    askm: { data: null },
    sheirutpend: { data: { id: '77', attributes: {
      archived: false, appruved: false,
      price: over.price === undefined ? 20 : over.price,
      users_permissions_user: rel(ME),
      votes: { data: (over.votes ?? [vote(MEMBER)]).map((v) => ({ attributes: v })) },
      sheirutnegos: { data: Array.from({ length: over.negos ?? 0 }, (_, i) => ({ id: String(i) })) },
      sheirut: { data: null },
      matanots: { data: [{ attributes: { name: 'Bread' } }] },
      project
    } } }
  }
});

const raw = (...rows: any[]) => ({ data: { backedClocks: { data: rows } } });

describe('processBacked', () => {
  it("keeps the reader's candidacy a member said yes to, with when silence approves it", () => {
    const out = processBacked(raw(askClock()), ME, NOW);
    expect(out.count).toBe(1);
    expect(out.items[0]).toMatchObject({ kind: 'ask', title: 'Logo', projectName: 'Bakery', deadline: inHours(30), url: '/lev' });
  });

  it('a running clock with no member yes is not news (a counter started it)', () => {
    expect(processBacked(raw(askClock({ vots: [vote(ME)] })), ME, NOW).count).toBe(0);
  });

  it('an objection at the standing round, or a yes only on an older round, is not backed', () => {
    expect(processBacked(raw(askClock({ vots: [vote(MEMBER), vote(OTHER, 0, false)] })), ME, NOW).count).toBe(0);
    expect(processBacked(raw(askClock({ vots: [vote(MEMBER, 0)], ordern: 1 })), ME, NOW).count).toBe(0);
    expect(processBacked(raw(askClock({ vots: [vote(MEMBER, 1)], ordern: 1 })), ME, NOW).count).toBe(1);
  });

  it('leaves out assigned offers, past and closed clocks', () => {
    expect(processBacked(raw(askClock({ isRishon: true })), ME, NOW).count).toBe(0);
    expect(processBacked(raw(askClock({ date: inHours(-1) })), ME, NOW).count).toBe(0);
    expect(processBacked(raw(askClock({ done: true })), ME, NOW).count).toBe(0);
  });

  it('a purchase backed by a member of the shop, at the version on the table', () => {
    expect(processBacked(raw(productClock()), ME, NOW).items[0]).toMatchObject({ kind: 'product', title: 'Bread', url: '/deals/request/77' });
    expect(processBacked(raw(productClock({ votes: [vote(MEMBER, 0)], negos: 1 })), ME, NOW).count).toBe(0);
    expect(processBacked(raw(productClock({ price: null })), ME, NOW).count).toBe(0);
  });

  it('nearest first, capped, counted in full', () => {
    const rows = Array.from({ length: MAX_BACKED_ITEMS + 2 }, (_, i) => askClock({ id: String(i), date: inHours(50 - i) }));
    const out = processBacked(raw(...rows), ME, NOW);
    expect(out.count).toBe(MAX_BACKED_ITEMS + 2);
    expect(out.items).toHaveLength(MAX_BACKED_ITEMS);
    expect(out.items[0].deadline).toBe(inHours(50 - (MAX_BACKED_ITEMS + 1)));
  });

  it('tolerates an empty or failed answer', () => {
    expect(processBacked(null, ME, NOW).count).toBe(0);
    expect(isBacked([], { round: 0, memberIds: [MEMBER], candidateId: ME, atOrAbove: true })).toBe(false);
  });
});

describe('the brief', () => {
  const compose = (backed: ReturnType<typeof processBacked>) =>
    composeDigest({
      userId: ME,
      hub: emptyHubSummary(),
      work: emptyWorkSummary(),
      suggestions: emptySuggestionSummary(),
      whatsNew: emptyWhatsNew(inHours(-24)),
      backed,
      now: NOW
    });

  it('a backed application alone makes the brief worth sending', () => {
    const p = compose(processBacked(raw(askClock()), ME, NOW));
    expect(p.isEmpty).toBe(false);
    expect(digestCounts(p).backed).toBe(1);
  });

  it('the hub paragraph says it, with the nearest auto-approval', () => {
    const p = compose(processBacked(raw(askClock(), productClock()), ME, NOW));
    const c = briefClauses({ kpi: { votes: 0 }, topFive: [] }, p, NOW).find((x) => x.key === 'backed');
    expect(c).toEqual({ key: 'backed', count: 2, at: inHours(10), href: '/deals/request/77' });
  });

  it('nothing backed, no clause', () => {
    const p = compose(processBacked(raw(), ME, NOW));
    expect(p.isEmpty).toBe(true);
    expect(briefClauses({ kpi: { votes: 0 }, topFive: [] }, p, NOW).some((x) => x.key === 'backed')).toBe(false);
  });
});
