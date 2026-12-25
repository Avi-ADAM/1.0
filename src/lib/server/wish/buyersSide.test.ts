/**
 * Several people pay for one wish, and a supplier waits for an answer
 * (docs/inprogress/PLAN_GROUP_BUYERS.md §3): inside what they signed it goes out at once,
 * outside it waits, unknown to the supplier, until the signatures cover it.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  process.env.OAUTH_SECRET = 'test-secret-that-is-at-least-32-characters-long';
});
const tell = vi.hoisted(() => vi.fn());
vi.mock('../wishPlan/tell.js', () => ({ planTeller: () => tell }));

import { mintShareKey } from '../assistant/shareKey';
import { answerSupplier, offeredToBuyers, passBuyers, sendWaiting, type Passed } from './buyersSide';
import { buyersVersion, readWishFor, requirePayers } from './payers';

const OWNER = '1';
const NEIGHBOUR = '2';
const SUPPLIER = '20';
const ENDS = '2027-12-01T00:00:00.000Z';
const people = (...ids: string[]) => ({ data: ids.map((id) => ({ id, attributes: { username: `U${id}` } })) });
const attrs = {
  name: 'Playground', entryCurrency: 'ILS', users_permissions_users: people(OWNER), extracted_resources: [],
  ai_meta: { plan: { session: '4', taken: [], off: [] } }, extracted_missions: [{ id: '60', name: 'Build', importance: 'must', hoursEst: 10 }]
};
const version = buyersVersion(attrs);

/** A plan whose top is 900, two people who signed for 1,000, and a volunteer who asks for `price`. */
function world(price: number) {
  let session: any = {
    kind: 'wish', status: 'active', version: 1, user: { data: { id: OWNER } }, ratson: { data: { id: '7' } }, shareExpiresAt: ENDS, revisions: [],
    state: { v: 1, fields: {}, items: [{ key: 'w1', group: 'wishMissions', label: 'Build', status: 'kept', spec: { idx: 0, importance: 'must', low: 500, high: 900 } }], plan: { v: 1 } }
  };
  const w = {
    payers: [{ user: OWNER, ceiling: 500, signed: version }, { user: NEIGHBOUR, ceiling: 500, signed: version }],
    offer: { kind: 'existing_project', status_proposal: 'suggested', createdAt: '2026-12-24T10:00:00Z', open_mission: { data: { id: '5' } }, proposer_users: people(SUPPLIER), covered_missions: [{ extracted_mission_idx: '60', hours: 10, price }], ratson_willingness_entry: [] as any[] },
    asks: () => session.state.plan.asks ?? [],
    async execute(qid: string, vars: any): Promise<any> {
      const node = () => ({ data: { id: '4', attributes: session } });
      if (qid === '364getAssistantSession') return { data: { assistantSession: node() } };
      if (qid === '365updateAssistantSession') {
        session = { ...session, ...vars.data };
        return { data: { updateAssistantSession: node() } };
      }
      if (qid === '105queryRatsonWithProposals') return { data: { ratson: { data: { id: '7', attributes: attrs } }, ratsonProposals: { data: [{ id: '31', attributes: w.offer }] } } };
      if (qid === '497wishPayers') return { data: { ratsonShares: { data: w.payers.map((p, i) => ({ id: `s${i}`, attributes: { maxContribution: p.ceiling, signedVersion: p.signed, users_permissions_user: { data: people(p.user).data[0] } } })) } } };
      if (qid === '388getRatsonRestime') return { data: { ratson: { data: { id: '7', attributes: { restime: 'feh' } } } } };
      throw new Error(`unexpected ${qid}`);
    }
  };
  return w;
}
type World = ReturnType<typeof world>;

const pass = async (w: World, move: { do: 'approve' | 'counter'; price: number; note?: string; silent?: boolean }, payer?: string): Promise<Passed> =>
  passBuyers(w, { userId: OWNER, payer }, { ratsonId: '7', proposalId: '31', round: 0, ...(await readWishFor(w, '7')) }, { amount: 10, ...move });
/** The action, as far as the rule goes: it answers only when the rule lets it. */
const run = (w: World) =>
  vi.fn(async (key: string, params: any, owner: string, payer: string) => {
    const passed = await pass(w, key === 'acceptRatsonProposal' ? { do: 'approve', price: w.offer.covered_missions[0].price } : { do: 'counter', price: params.price, note: params.note }, payer);
    if ('held' in passed) return { success: true };
    if (key === 'acceptRatsonProposal') w.offer.status_proposal = 'accepted';
    else w.offer.ratson_willingness_entry.push({ user: { data: { id: owner } }, agree: false, note: params.note, submittedAt: new Date().toISOString() });
    await passed.made();
    return { success: true };
  });
const news = () => tell.mock.calls.map(([n]) => [n.what, n.uids, n.terms]);

beforeEach(() => tell.mockClear());

describe('an answer to a supplier', () => {
  it('goes out at once inside what everyone signed, and the others who pay hear of it', async () => {
    const w = world(950);
    const passed = await pass(w, { do: 'approve', price: 950 }, NEIGHBOUR);
    expect(passed).toMatchObject({ joint: true });
    if ('made' in passed) await passed.made();
    expect(news()).toEqual([['agreed', [OWNER], 'Build · ₪950']]);
    expect(w.asks()).toEqual([]);
  });

  it('waits outside it, once, and asks those who have to sign', async () => {
    const w = world(1200);
    const held = { held: { data: { held: true, short: 200, waiting: 0 } } };
    expect(await pass(w, { do: 'approve', price: 1200 })).toMatchObject(held);
    expect(await pass(w, { do: 'approve', price: 1200 })).toMatchObject(held);
    expect(news()).toEqual([['held', [NEIGHBOUR], 'Build · ₪1,200']]);
    expect(w.asks()).toMatchObject([{ id: '31', do: 'approve', price: 1200, round: 0 }]);
    // A lower counter is inside what was signed: it goes, and the one that waited is dropped.
    const counter = await pass(w, { do: 'counter', price: 1000, note: 'All we can pay' });
    if ('made' in counter) await counter.made();
    expect(w.asks()).toEqual([]);
  });

  it('is not given by silence outside what was signed, and nothing is kept as if it were', async () => {
    const w = world(1200);
    expect(await pass(w, { do: 'approve', price: 1200, silent: true })).toMatchObject({ held: { data: { held: true } } });
    expect(w.asks()).toEqual([]);
    expect(news()).toEqual([['offerOut', [OWNER, NEIGHBOUR], 'Build · ₪1,200']]);
  });

  it('lets one payer through untouched', async () => {
    const w = world(5000);
    w.payers.pop();
    expect(await pass(w, { do: 'approve', price: 5000 })).toMatchObject({ joint: false });
  });
});

describe("from the plan's page", () => {
  const key = mintShareKey('4', ENDS);
  const deps = (w: World) => ({ strapi: w, fetch, saveWish: async () => true }) as any;

  it('lets anyone who pays answer for all, and nobody else', async () => {
    const w = world(950);
    const act = run(w);
    expect(await answerSupplier(key, { do: 'approve', id: '31', round: 0 }, { uid: '9' }, deps(w), act)).toEqual({ ok: false, reason: 'gone' });
    expect(await answerSupplier(key, { do: 'approve', id: '31', round: 1 }, { uid: NEIGHBOUR }, deps(w), act)).toEqual({ ok: false, reason: 'changed' });
    expect(act).not.toHaveBeenCalled();
    await answerSupplier(key, { do: 'approve', id: '31', round: 0 }, { uid: NEIGHBOUR }, deps(w), act);
    expect(act).toHaveBeenCalledWith('acceptRatsonProposal', { ratsonId: '7', proposalId: '31', expectRound: 0 }, OWNER, NEIGHBOUR);
    expect(w.offer.status_proposal).toBe('accepted');
  });

  it('sends what waited once the signatures cover it, and not before', async () => {
    const w = world(1200);
    const act = run(w);
    await pass(w, { do: 'approve', price: 1200 });
    await sendWaiting('7', NEIGHBOUR, deps(w), act);
    expect(w.offer.status_proposal).toBe('suggested');
    w.payers[1].ceiling = 700;
    await sendWaiting('7', NEIGHBOUR, deps(w), act);
    expect(w.offer.status_proposal).toBe('accepted');
    expect(w.asks()).toEqual([]);
    // One owner told that it went out; the hold itself was told once, before.
    expect(news().map(([what]) => what)).toEqual(['held', 'agreed']);
  });
});

describe('a supplier who puts a version before them', () => {
  const offered = (w: World) => offeredToBuyers(w, { userId: SUPPLIER }, attrs, '7', '31');
  it('says whether silence will approve it', async () => {
    const w = world(950);
    await offered(w);
    w.offer.ratson_willingness_entry = [
      { user: { data: { id: OWNER } }, agree: false, note: 'less', submittedAt: '2026-12-24T11:00:00Z' },
      { user: { data: { id: SUPPLIER } }, agree: false, note: 'more', submittedAt: '2026-12-24T12:00:00Z' }
    ];
    await offered(w);
    w.offer.covered_missions[0].price = 1200;
    await offered(w);
    expect(news().map(([what, uids]) => [what, uids])).toEqual([['offer', [NEIGHBOUR]], ['offerIn', [NEIGHBOUR]], ['offerOut', [NEIGHBOUR]]]);
  });
  it('leaves the closing price to the same rule', async () => {
    const w = world(950);
    expect(await requirePayers(w, { userId: OWNER }, '7', attrs, 1000)).toHaveLength(2);
    await expect(requirePayers(w, { userId: OWNER }, '7', attrs, 1001)).rejects.toMatchObject({ code: 'PAYERS_NOT_READY' });
  });
});
