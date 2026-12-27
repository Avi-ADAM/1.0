/**
 * What a signed-in member may write straight through /api/send, over the real endpoint and
 * our own data engine in memory. Every other write goes through an action, which checks the
 * row first; the server's own clients never pass here with a member's session.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$env/dynamic/private', () => ({ env: { ADMINMONTHER: 'service-token' } }));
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
  ...['project', 'sp', 'matanot', 'tosplit', 'haluka', 'finnished-mission', 'sale', 'open-mashaabim', 'negotiation', 'position', 'argument'].map(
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
    if (/^\s*mutation/.test(query)) writes.push(query);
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

  /** The endpoint as a member's browser reaches it, or (`inside`) as the server does. */
  const send = async (uid: string | null, queId: string, arg: Record<string, unknown>, inside = false) => {
    const request = new Request('https://x.test/api/send', {
      method: 'POST',
      headers: inside ? { 'x-internal-secret': 'inside' } : {},
      body: JSON.stringify({ isSer: inside, data: { queId, arg } })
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
