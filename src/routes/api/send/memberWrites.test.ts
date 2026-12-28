/**
 * What a signed-in member may write straight through /api/send, over the real endpoint and
 * our own data engine in memory. Every other write goes through an action, which checks the
 * row first; the server's own clients never pass here with a member's session.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$env/dynamic/private', () => ({ env: { ADMINMONTHER: 'service-token', CONSENSUS_PUBLIC_TOKEN: 'consensus-token', CONSENSUS_PROXY_SECRET: 'consensus-secret' } }));
vi.mock('$lib/server/strapiUrl.js', () => ({ STRAPI_GRAPHQL: 'http://strapi/graphql', STRAPI_URL: 'http://strapi' }));
vi.mock('$lib/server/internalSecret.js', () => ({
  isInternalRequest: (r: Request) => r.headers.get('x-internal-secret') === 'inside'
}));

import { sqlite } from '$lib/dataLayer/dialect';
import { memoryDb } from '$lib/dataLayer/memoryDb';
import { mutate } from '$lib/dataLayer/mutate';
import { createEngine } from '$lib/dataLayer/read';
import { createWriter } from '$lib/dataLayer/write';
import { StrapiClient } from '$lib/server/actions/StrapiClient';
import { qids } from './qids.js';
import { qidsAccess } from './qidsAccess.js';
import { POST } from './+server.js';

const TABLES = [
  'plugin::users-permissions.user',
  'plugin::upload.file',
  ...['project', 'sp', 'matanot', 'tosplit', 'haluka', 'finnished-mission', 'sale', 'open-mashaabim', 'negotiation', 'position', 'argument', 'issue', 'clause'].map(
    (name) => `api::${name}.${name}`
  )
];

async function world() {
  const { run } = memoryDb(TABLES);
  const writer = createWriter(run, sqlite);
  const engine = createEngine(run, sqlite);
  const writes: string[] = [];

  const answer = async (query: string, variables: any = {}): Promise<any> => {
    try {
      return { data: /^\s*mutation/.test(query) ? await mutate(writer, engine, query, variables) : await engine.read(query, variables) };
    } catch (e) {
      return { errors: [{ message: (e as Error).message }] };
    }
  };
  vi.stubGlobal('fetch', async (_url: string, init: any) => {
    const { query, variables } = JSON.parse(init.body);
    if (/^\s*mutation/.test(query)) writes.push(init.body);
    return new Response(JSON.stringify(await answer(query, variables)));
  });

  const make = async (type: string, data: Record<string, unknown>): Promise<string> => {
    const r = await answer(`mutation($d: ${type}Input!) { m: create${type}(data: $d) { data { id } } }`, { d: data });
    if (r.errors) throw new Error(`${type}: ${r.errors[0].message}`);
    return String(r.data.m.data.id);
  };
  const person = async (username: string) =>
    String(await writer.create('plugin::users-permissions.user', { username, email: `${username}@example.test` }));

  const owner = await person('owner');
  const other = await person('other');
  const publishedAt = new Date().toISOString();
  const rikma = await make('Project', { publishedAt, projectName: 'garden', user_1s: [owner] });
  const van = await make('Sp', { publishedAt, name: 'van', price: 100, users_permissions_user: owner });
  // A personal product belongs to no rikma, so the row itself names nobody.
  const ride = await make('Matanot', { publishedAt, name: 'a ride', price: 50 });
  const need = await make('OpenMashaabim', { publishedAt, name: 'a van', project: rikma });
  const split = await make('Tosplit', { publishedAt, project: rikma });
  const talk = await make('Negotiation', { publishedAt, topic: 'roof', visibility: 'unlisted' });
  const mine = await make('Position', { publishedAt, heading: 'tiles', location: 10, negotiation: talk, authorExternalId: owner });
  const nobodys = await make('Position', { publishedAt, heading: 'old', negotiation: talk });
  const point = await make('Argument', { publishedAt, body: 'cheap', stance: 'pro', position: mine, authorExternalId: owner });

  /** The endpoint as a member's browser reaches it, or (`inside`) as the server or the consensus site does. */
  const send = async (uid: string | null, queId: string, arg: Record<string, unknown>, inside: boolean | 'consensus' = false) => {
    const request = new Request('https://x.test/api/send', {
      method: 'POST',
      headers: inside === 'consensus' ? { 'x-consensus-secret': 'consensus-secret' } : inside ? { 'x-internal-secret': 'inside' } : {},
      body: JSON.stringify({ isSer: Boolean(inside), data: { queId, arg } })
    });
    const cookies = { get: (k: string) => (uid && k === 'jwt' ? 'member-token' : undefined) };
    try {
      const res: Response = await (POST as any)({ request, cookies, locals: { uid, un: uid ? `user${uid}` : undefined } });
      return { status: res.status, body: await res.json() };
    } catch (e: any) {
      return { status: e.status as number, body: e.body };
    }
  };
  const row = async (field: string, id: string, selection: string) =>
    (await answer(`{ ${field}(id: "${id}") { data { attributes { ${selection} } } } }`)).data[field].data.attributes;

  return { owner, other, rikma, van, ride, need, split, talk, mine, nobodys, point, writes, make, send, row };
}

let w: Awaited<ReturnType<typeof world>>;
beforeEach(async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  w = await world();
});

/** The consensus site writes these on the member's own session; guards.js checks the row. */
const MEMBER_WRITES = [
  '40CreateNegotiation',
  '41CreatePosition',
  '42UpdatePosition',
  '43SetNegotiationResolution',
  'CreateArgument',
  'UpdateArgument',
  'CreateIssue',
  'CreateClause',
  'UpdateClause'
];

describe('writes open to a member', () => {
  it('are the consensus ones only; anything else is an action', () => {
    const open = Object.entries(qids as Record<string, string>)
      .filter(([, doc]) => /\bmutation\b/.test(doc))
      .map(([qid]) => qid)
      .filter((qid) =>
        ((qidsAccess as any)[qid]?.allow ?? []).some((k: string) => k !== 'serviceAdmin' && k !== 'serviceConsensus')
      );
    expect(open.sort()).toEqual([...MEMBER_WRITES].sort());
  });
});

describe('a write only the server makes', () => {
  const cases: [string, () => Record<string, unknown>][] = [
    ['254updateSpOfferState', () => ({ spId: w.van, offerScope: 'both' })],
    ['126updateSpDeclined', () => ({ id: w.van, openMashaabimId: w.need })],
    ['255setMatanotArchived', () => ({ id: w.ride, archived: true })],
    ['256syncPersonalMatanotFromSp', () => ({ id: w.ride, name: 'taken', price: 1 })],
    ['74addUserToProject', () => ({ projectId: w.rikma, userIds: [w.owner, w.other] })],
    ['79approveTosplit', () => ({ tosplitId: w.split })],
    ['103createFinnishedMission', () => ({ projectId: w.rikma, userId: w.other })],
    ['69createHaluka', () => ({ data: { project: w.rikma, userrecive: w.other, amount: 9 } })]
  ];

  it.each(cases)('%s refuses a member, their own row or not, and nothing is written', async (qid, arg) => {
    expect((await w.send(w.other, qid, arg())).status).toBe(403);
    expect((await w.send(w.owner, qid, arg())).status).toBe(403);
    expect(w.writes).toEqual([]);
  });

  it('still runs for the server, through the proxy and through the actions’ client', async () => {
    expect((await w.send(null, '255setMatanotArchived', { id: w.ride, archived: true }, true)).status).toBe(200);
    expect(await w.row('matanot', w.ride, 'archived')).toEqual({ archived: true });

    const strapi = new StrapiClient('http://strapi/graphql', 'service-token');
    await strapi.execute('255setMatanotArchived', { id: w.ride, archived: false });
    strapi.destroy();
    expect(await w.row('matanot', w.ride, 'archived')).toEqual({ archived: false });
  });
});

describe('a discussion’s texts', () => {
  it('a position is edited by its author alone', async () => {
    expect((await w.send(w.other, '42UpdatePosition', { id: w.mine, heading: 'mud', location: 99 })).status).toBe(403);
    expect((await w.send(w.other, '42UpdatePosition', { id: w.nobodys, heading: 'mud' })).status).toBe(403);
    expect(w.writes).toEqual([]);
    expect((await w.send(w.owner, '42UpdatePosition', { id: w.mine, location: 30 })).status).toBe(200);
    expect(await w.row('position', w.mine, 'heading location')).toEqual({ heading: 'tiles', location: 30 });
  });

  it('a bridged position is moved, never reworded, by a party to its source', async () => {
    const r = await w.send(w.owner, '40CreateNegotiation', { topic: 't', sourceType: 'tosplit', sourceId: w.split });
    const seed = await w.make('Position', { heading: 'as it is', negotiation: r.body.data.createNegotiation.data.id, authorExternalId: '99' });
    expect((await w.send(w.owner, '42UpdatePosition', { id: seed, heading: 'mine' })).status).toBe(403);
    expect((await w.send(w.other, '42UpdatePosition', { id: seed, location: 5 })).status).toBe(403);
    expect((await w.send(w.owner, '42UpdatePosition', { id: seed, location: 5 })).status).toBe(200);
    expect(await w.row('position', seed, 'heading location')).toEqual({ heading: 'as it is', location: 5 });
  });

  it('an argument too', async () => {
    expect((await w.send(w.other, 'UpdateArgument', { id: w.point, body: 'dear' })).status).toBe(403);
    expect(w.writes).toEqual([]);
    expect((await w.send(w.owner, 'UpdateArgument', { id: w.point, body: 'cheaper' })).status).toBe(200);
    expect(await w.row('argument', w.point, 'body')).toEqual({ body: 'cheaper' });
  });

  it('a new position starts with no votes, whatever was sent', async () => {
    const r = await w.send(w.other, '41CreatePosition', {
      negotiationId: w.talk, heading: 'straw', votes: 40, voters: ['a', 'b'], publishedAt: new Date().toISOString()
    });
    expect(r.status).toBe(200);
    expect(r.body.data.createPosition.data.attributes).toMatchObject({ votes: 0, voters: [], authorExternalId: w.other });
  });

  it('a discussion is opened in the caller’s own name', async () => {
    const r = await w.send(w.other, '40CreateNegotiation', {
      topic: 'x', createdBy: w.owner, ownerExternalId: w.owner, publishedAt: new Date().toISOString()
    });
    expect(r.status).toBe(200);
    expect(await w.row('negotiation', r.body.data.createNegotiation.data.id, 'ownerExternalId creator { data { id } }')).toMatchObject({
      ownerExternalId: w.other, creator: { data: { id: w.other } }
    });
  });

  it('a discussion about a rikma’s split is opened by its members only', async () => {
    const about = { topic: 'the split', sourceType: 'tosplit', sourceId: w.split, publishedAt: new Date().toISOString() };
    expect((await w.send(w.other, '40CreateNegotiation', about)).status).toBe(403);
    expect(w.writes).toEqual([]);
    expect((await w.send(w.owner, '40CreateNegotiation', about)).status).toBe(200);
  });
});

describe('a private discussion, by its number', () => {
  let talk: string, position: string, argument: string, issue: string;
  const publishedAt = new Date().toISOString();

  beforeEach(async () => {
    talk = await w.make('Negotiation', { publishedAt, topic: 'ours', visibility: 'private', shareToken: 'invite', ownerExternalId: w.owner });
    position = await w.make('Position', { publishedAt, heading: 'a', negotiation: talk, authorExternalId: w.owner, votes: 0, voters: [] });
    argument = await w.make('Argument', { publishedAt, body: 'b', stance: 'pro', negotiation: talk, position, authorExternalId: w.owner, votes: 0, voters: [] });
    issue = await w.make('Issue', { publishedAt, title: 'when', negotiation: talk });
  });

  const cases: [string, () => Record<string, unknown>][] = [
    ['CreateIssue', () => ({ negotiationId: talk, title: 'how much', publishedAt })],
    ['CreateClause', () => ({ negotiationId: talk, positionId: position, issueId: issue, body: 'c', publishedAt })],
    ['CreateArgument', () => ({ negotiationId: talk, positionId: position, stance: 'con', body: 'd', publishedAt })],
    ['42UpdatePosition', () => ({ id: position, support: true })],
    ['UpdateArgument', () => ({ id: argument, support: true })]
  ];

  it.each(cases)('%s refuses an outsider, with a wrong token too, and nothing is written', async (qid, arg) => {
    expect((await w.send(w.other, qid, arg())).status).toBe(403);
    expect((await w.send(w.other, qid, { ...arg(), inviteToken: 'guess' })).status).toBe(403);
    expect(w.writes).toEqual([]);
  });

  it.each(cases)('%s passes for someone in it', async (qid, arg) => {
    const r = await w.send(w.owner, qid, arg());
    expect(r).toMatchObject({ status: 200 });
    expect(r.body.errors).toBeUndefined();
    expect(w.writes).toHaveLength(1);
  });

  it.each(cases)('%s passes for a visitor with the invite link, and the token is not written', async (qid, arg) => {
    const r = await w.send(w.other, qid, { ...arg(), inviteToken: 'invite' });
    expect(r).toMatchObject({ status: 200 });
    expect(r.body.errors).toBeUndefined();
    expect(w.writes).toHaveLength(1);
    expect(w.writes[0]).not.toContain('invite');
  });

  it('a position’s author is in it, and votes once', async () => {
    await w.make('Position', { publishedAt, heading: 'mine', negotiation: talk, authorExternalId: w.other });
    expect((await w.send(w.other, '42UpdatePosition', { id: position, support: true })).status).toBe(200);
    expect((await w.send(w.other, '42UpdatePosition', { id: position, support: true })).body.data.alreadyVoted).toBe(true);
    expect(await w.row('position', position, 'votes voters')).toEqual({ votes: 1, voters: [`user${w.other}`] });
  });

  it('naming another discussion does not open its positions or issues', async () => {
    const say = { negotiationId: w.talk, body: 'x', publishedAt };
    expect((await w.send(w.other, 'CreateArgument', { ...say, positionId: position, stance: 'pro' })).status).toBe(403);
    expect((await w.send(w.other, 'CreateClause', { ...say, positionId: position })).status).toBe(403);
    expect((await w.send(w.other, 'CreateClause', { ...say, positionId: w.mine, issueId: issue })).status).toBe(403);
    expect((await w.send(w.other, '42UpdatePosition', { id: position, support: true, negotiationId: w.talk })).status).toBe(403);
    expect(w.writes).toEqual([]);
  });

  it('an argument filed under two discussions is voted on by whoever may write in both', async () => {
    const crossed = await w.make('Argument', { publishedAt, body: 'x', stance: 'pro', negotiation: w.talk, position });
    expect((await w.send(w.other, 'UpdateArgument', { id: crossed, support: true })).status).toBe(403);
    expect(w.writes).toEqual([]);
  });

  it('a discussion or a position that is not there takes nothing', async () => {
    expect((await w.send(w.other, 'CreateIssue', { negotiationId: '999', title: 't' })).status).toBe(403);
    expect((await w.send(w.other, '41CreatePosition', { negotiationId: '999', heading: 't' })).status).toBe(403);
    expect((await w.send(w.other, '42UpdatePosition', { id: '999', support: true })).status).toBe(403);
    expect(w.writes).toEqual([]);
  });

  it('a discussion open to all still takes everyone’s words and votes', async () => {
    const say = { negotiationId: w.talk, publishedAt };
    expect((await w.send(w.other, 'CreateIssue', { ...say, title: 't' })).status).toBe(200);
    expect((await w.send(w.other, 'CreateArgument', { ...say, positionId: w.mine, stance: 'pro', body: 'x' })).status).toBe(200);
    expect((await w.send(w.other, 'CreateClause', { ...say, positionId: w.mine, body: 'x' })).status).toBe(200);
    expect((await w.send(w.other, '42UpdatePosition', { id: w.mine, support: true })).status).toBe(200);
    // An argument from before arguments named their discussion: its position does.
    expect((await w.send(w.other, 'UpdateArgument', { id: w.point, support: true })).status).toBe(200);
  });

  it('a private discussion about a split takes its terms from the rikma, not from the link', async () => {
    const about = await w.make('Negotiation', { publishedAt, topic: 's', visibility: 'private', shareToken: 'bridge', sourceType: 'tosplit', sourceId: w.split });
    const side = await w.make('Position', { publishedAt, heading: 's', negotiation: about, authorExternalId: '99' });
    const term = { negotiationId: about, title: 't', inviteToken: 'bridge', publishedAt };
    expect((await w.send(w.other, 'CreateIssue', term)).status).toBe(403);
    expect((await w.send(w.other, '42UpdatePosition', { id: side, support: true })).status).toBe(403);
    expect(w.writes).toEqual([]);
    expect((await w.send(w.owner, 'CreateIssue', { ...term, inviteToken: undefined })).status).toBe(200);
    expect((await w.send(w.owner, '42UpdatePosition', { id: side, support: true })).status).toBe(200);
  });

  it.each(cases)('%s still passes for an agreement signer the consensus site sent', async (qid, arg) => {
    const r = await w.send(null, qid, { ...arg(), inviteToken: 'invite', __identity: { externalId: 'charter-1', type: 'charter' } }, 'consensus');
    expect(r).toMatchObject({ status: 200 });
    expect(w.writes).toHaveLength(1);
    expect(w.writes[0]).not.toContain('invite');
  });

  const signer = { __identity: { externalId: 'charter-1', type: 'charter' } };
  const votes = cases.filter(([qid]) => qid.startsWith('42') || qid === 'UpdateArgument');

  it.each(votes)('%s refuses an agreement signer without the token, and nothing is written', async (qid, arg) => {
    expect((await w.send(null, qid, { ...arg(), ...signer }, 'consensus')).status).toBe(403);
    expect((await w.send(null, qid, { ...arg(), ...signer, inviteToken: 'guess' }, 'consensus')).status).toBe(403);
    // The signer's identity is a cookie: claiming the owner's number opens nothing.
    const posing = { ...arg(), __identity: { externalId: w.owner, type: 'charter' } };
    expect((await w.send(null, qid, posing, 'consensus')).status).toBe(403);
    expect(w.writes).toEqual([]);
  });

  it('a signer votes freely in a discussion open to all, and by the token in a bridged one', async () => {
    expect((await w.send(null, '42UpdatePosition', { id: w.mine, support: true, ...signer }, 'consensus')).status).toBe(200);
    expect((await w.send(null, 'UpdateArgument', { id: w.point, support: true, ...signer }, 'consensus')).status).toBe(200);
    w.writes.length = 0;

    const about = await w.make('Negotiation', { publishedAt, topic: 's', visibility: 'unlisted', shareToken: 'bridge', sourceType: 'tosplit', sourceId: w.split });
    const side = await w.make('Position', { publishedAt, heading: 's', negotiation: about });
    const vote = { id: side, support: true, ...signer };
    expect((await w.send(null, '42UpdatePosition', vote, 'consensus')).status).toBe(403);
    expect(w.writes).toEqual([]);
    expect((await w.send(null, '42UpdatePosition', { ...vote, inviteToken: 'bridge' }, 'consensus')).status).toBe(200);
  });

  describe('its content', () => {
    beforeEach(async () => {
      await w.make('Clause', { publishedAt, body: 'by May', negotiation: talk, position, issue });
    });

    const reads: [string, string, () => Record<string, unknown>][] = [
      ['ListIssues', 'issues', () => ({ negotiationId: talk })],
      ['ListClauses', 'clauses', () => ({ negotiationId: talk })],
      ['ListArguments', 'arguments', () => ({ positionId: position })]
    ];

    it.each(reads)('%s refuses an outsider, with a wrong token too', async (qid, _field, arg) => {
      expect((await w.send(w.other, qid, arg())).status).toBe(403);
      expect((await w.send(w.other, qid, { ...arg(), inviteToken: 'guess' })).status).toBe(403);
    });

    it.each(reads)('%s answers someone in it, a visitor with the invite link, and the consensus site', async (qid, field, arg) => {
      const answers = [
        await w.send(w.owner, qid, arg()),
        await w.send(w.other, qid, { ...arg(), inviteToken: 'invite' }),
        await w.send(null, qid, { ...arg(), inviteToken: 'invite', ...signer }, 'consensus')
      ];
      for (const r of answers) {
        expect(r.status).toBe(200);
        expect(r.body.data[field].data).toHaveLength(1);
      }
    });

    it('naming an open discussion does not open a private position’s arguments', async () => {
      expect((await w.send(w.other, 'ListArguments', { positionId: position, negotiationId: w.talk })).status).toBe(403);
    });

    it('a discussion open to all is read by everyone, one that is not there by nobody', async () => {
      expect((await w.send(w.other, 'ListIssues', { negotiationId: w.talk })).status).toBe(200);
      expect((await w.send(w.other, 'ListClauses', { negotiationId: w.talk })).status).toBe(200);
      expect((await w.send(w.other, 'ListArguments', { positionId: w.mine })).body.data.arguments.data).toHaveLength(1);
      expect((await w.send(w.other, 'ListIssues', { negotiationId: '999' })).status).toBe(403);
      expect((await w.send(w.other, 'ListArguments', { positionId: '999' })).status).toBe(403);
    });

    it('the terms of a discussion about a split stay the rikma’s, whatever the link', async () => {
      const about = await w.make('Negotiation', { publishedAt, topic: 's', visibility: 'private', shareToken: 'bridge', sourceType: 'tosplit', sourceId: w.split });
      expect((await w.send(w.other, 'ListIssues', { negotiationId: about, inviteToken: 'bridge' })).status).toBe(403);
      expect((await w.send(w.owner, 'ListIssues', { negotiationId: about })).status).toBe(200);
    });
  });
});
