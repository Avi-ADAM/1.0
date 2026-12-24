/**
 * A resource whose proposer brings it is not offered to others once the rikma
 * approves it — by votes (voteOnPmash) or by silence (timegrama/pendM).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { sent, match, told, pmash } = vi.hoisted(() => ({
  sent: [] as string[],
  match: vi.fn(async () => undefined),
  told: vi.fn(async (..._a: any[]) => undefined),
  pmash: { attrs: {} as any }
}));
vi.mock('$lib/server/strapiUrl.js', () => ({ STRAPI_URL: 'http://strapi.test' }));
vi.mock('$lib/server/actions/index.js', () => ({ strapiClient: {} }));
vi.mock('$lib/server/matching/engine', () => ({ matchOpenMashaabimToUsers: match }));
vi.mock('$lib/server/invites/pendingInvites.js', () => ({ firePendingInvites: vi.fn(async () => []) }));
vi.mock('$lib/server/notifications/matured', () => ({ tellMatured: told }));
vi.mock('$lib/server/stake/quorum', () => ({ quorumIds: async (_e: unknown, _p: unknown, ids: string[]) => ids }));

const answer = (query: string) => {
  sent.push(query);
  if (!query.includes('mutation')) return { data: { pmash: { data: { id: '8', attributes: pmash.attrs } } } };
  return { data: query.includes('createOpenMashaabim') ? { createOpenMashaabim: { data: { id: '61' } } } : { updatePmash: { data: { id: '8' } } } };
};
vi.mock('$lib/server/sendToAdmin.js', () => ({ SendToAdmin: async (q: string) => answer(q) }));

import { voteOnPmashConfig } from '$lib/server/actions/configs/voteOnPmash';
import { PendM } from '../../routes/api/timegrama/pendM.svelte';

const byVotes = () =>
  (voteOnPmashConfig.graphqlOperation as any)(
    { pmashId: '8', projectId: '20', what: true },
    { userId: '5', jwt: 'j', fetch: async (_u: string, init: any) => ({ json: async () => answer(JSON.parse(init.body).query) }) },
    {
      strapi: {
        execute: async (qid: string) =>
          qid === '144getPmashForVote'
            ? { data: { pmash: { data: { id: '8', attributes: pmash.attrs } } } }
            : { data: { project: { data: { attributes: { user_1s: { data: [{ id: '5' }] } } } } } }
      }
    }
  );
const bySilence = () => (PendM as any)('8', '9', fetch);

beforeEach(() => {
  sent.length = 0;
  match.mockClear();
  told.mockClear();
  pmash.attrs = { name: 'fridge', kindOf: 'total', hm: 1, price: 5, easy: 5, users: [], mashaabim: { data: { id: '3' } }, project: { data: { id: '20' } } };
});

describe.each([['votes', byVotes], ['silence', bySilence]])('approved by %s', (_how, approve) => {
  it.each([['a candidacy', 'askm'], ['a delivery', 'maap']])('with %s of its proposer: approved, not opened', async (_w, rel) => {
    pmash.attrs[rel] = { data: { id: '40' } };
    await approve();
    const all = sent.join('\n');
    expect(all).toMatch(/updatePmash\([\s\S]*archived: true/);
    expect(all).not.toContain('createOpenMashaabim');
    expect(match).not.toHaveBeenCalled();
  });

  it('with nobody bringing it: opened to others as before', async () => {
    pmash.attrs.askm = { data: null };
    await approve();
    expect(sent.join('\n')).toContain('createOpenMashaabim');
    expect(match).toHaveBeenCalledOnce();
  });
});

it('the notice of a silent approval does not say the rikma is looking', async () => {
  pmash.attrs.askm = { data: { id: '40' } };
  await bySilence();
  expect(told.mock.calls[0][0].body.en).toContain('nobody else is looked for');
});
