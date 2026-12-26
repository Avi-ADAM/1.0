import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Who may touch the booking ledger (docs/inprogress/PLAN_RESOURCE_CALENDAR.md §14),
 * through the real rules and handlers, over our own data engine in memory: the
 * queries are the ones the backend gets, so a field or a filter it would refuse
 * fails here too.
 *
 * The people: `owner` holds the van. `asker` and `partner` are the rikma it was
 * offered to. `customer` buys from that rikma. `stranger` has a rikma of their own.
 */

const { dynamicEnv } = vi.hoisted(() => ({ dynamicEnv: { RESOURCE_BOOKINGS: 'shadow' } as Record<string, string> }));
vi.mock('$env/dynamic/private', () => ({ env: dynamicEnv }));
vi.mock('$lib/server/strapiUrl.js', () => ({ STRAPI_GRAPHQL: 'http://strapi/graphql', STRAPI_URL: 'http://strapi' }));

import { qids } from '../../../../routes/api/send/qids.js';
import { sqlite } from '$lib/dataLayer/dialect';
import { memoryDb } from '$lib/dataLayer/memoryDb';
import { mutate } from '$lib/dataLayer/mutate';
import { createEngine } from '$lib/dataLayer/read';
import { createWriter } from '$lib/dataLayer/write';
import { bookingsFromLegacy } from '$lib/resources/bookingsFromLegacy.js';
import { ledgerNodes, withLedger } from '$lib/resources/ledgerView.js';
import { runBackfill } from '$lib/server/resources/backfill.js';
import { openGrantBooking } from '$lib/server/resources/grantBooking.js';
import { execFromContext } from '$lib/server/archive/exec.js';
import { AuthorizationEngine } from '../AuthorizationEngine';
import type { ActionConfig, ActionExecutionHandler } from '../types';
import { blockResourceDatesConfig } from './blockResourceDates';
import { cancelResourceBookingConfig } from './cancelResourceBooking';
import { confirmResourceBookingConfig } from './confirmResourceBooking';
import { createResourceBookingConfig } from './createResourceBooking';
import { markResourceDoneConfig } from './markResourceDone';
import { proposeObjectArchiveConfig } from './proposeObjectArchive';
import { releaseResourceBookingConfig } from './releaseResourceBooking';

const DAY = 86400000;
const at = (days: number) => new Date(Date.now() + days * DAY).toISOString();
const PEOPLE = ['owner', 'asker', 'partner', 'customer', 'stranger'] as const;
type Person = (typeof PEOPLE)[number];

// Only what these actions touch: every table of the site would take a second a test.
const TABLES = [
  'plugin::users-permissions.user',
  'plugin::upload.file',
  ...['project', 'sp', 'askm', 'maap', 'sheirut', 'sheirutpend', 'rikmash', 'mashabetahalich', 'open-mashaabim', 'mashaabim', 'resource-booking'].map(
    (name) => `api::${name}.${name}`
  )
];

async function world(more: string[] = []) {
  const { run } = memoryDb([...TABLES, ...more.map((name) => `api::${name}.${name}`)]);
  const writer = createWriter(run, sqlite);
  const engine = createEngine(run, sqlite);

  const answer = async (query: string, variables: any = {}) => {
    try {
      const data = /^\s*mutation/.test(query) ? await mutate(writer, engine, query, variables) : await engine.read(query, variables);
      return { data };
    } catch (e) {
      return { errors: [{ message: (e as Error).message }] };
    }
  };
  const make = async (type: string, data: Record<string, unknown>): Promise<string> => {
    const r: any = await answer(`mutation($d: ${type}Input!) { m: create${type}(data: $d) { data { id } } }`, { d: data });
    if (r.errors) throw new Error(`${type}: ${r.errors[0].message}`);
    return r.data.m.data.id;
  };

  const who = {} as Record<Person, string>;
  for (const name of PEOPLE) {
    who[name] = String(await writer.create('plugin::users-permissions.user', { username: name, email: `${name}@example.test` }));
  }
  const now = new Date().toISOString();
  const rikma = await make('Project', { publishedAt: now, projectName: 'garden', restime: 'sth', user_1s: [who.asker, who.partner] });
  const other = await make('Project', { publishedAt: now, projectName: 'elsewhere', user_1s: [who.stranger] });
  const van = await make('Sp', { publishedAt: now, name: 'van', kindOf: 'rent', panui: true, users_permissions_user: who.owner });
  const orphan = await make('Sp', { publishedAt: now, name: 'nobody’s', kindOf: 'rent' });
  await make('Askm', { publishedAt: now, project: rikma, sp: van, users_permissions_user: who.owner });
  const deal = await make('Sheirut', { name: 'a day out', project: rikma, users_permissions_users: [who.customer] });

  const context = (uid: string) =>
    ({
      userId: uid,
      jwt: 'j',
      fetch: async (_url: string, init: any) => {
        const { query, variables } = JSON.parse(init.body);
        const body = await answer(query, variables);
        return { ok: true, json: async () => body };
      }
    }) as any;
  const strapi = {
    execute: async (qid: string, vars: any) => {
      const r = await answer((qids as Record<string, string>)[qid], vars);
      if (r.errors) throw new Error(`${qid}: ${r.errors[0].message}`);
      return r;
    }
  } as any;

  /** What the action service does: the rules, then the handler. A refusal is its reason, a thrown answer its code. */
  const act = async (config: ActionConfig, person: Person, params: Record<string, any>) => {
    const ctx = context(who[person]);
    const auth = await new AuthorizationEngine(strapi).authorize(who[person], config.authRules, params, ctx);
    if (!auth.authorized) return { refused: true as const, reason: auth.reason };
    try {
      const result: any = await (config.graphqlOperation as ActionExecutionHandler)(params, ctx, { strapi, notifier: null } as any);
      return { refused: false as const, data: result.data };
    } catch (e: any) {
      return { refused: false as const, code: e.code as string };
    }
  };

  const book = (over: Record<string, unknown> = {}) =>
    make('ResourceBooking', { sp: van, owner: who.owner, start: at(1), end: at(3), quantity: 1, status: 'hold', source: 'rikma', project: rikma, ...over });
  const rows = async () => {
    const r: any = await answer(`{ resourceBookings(pagination: { limit: 100 }, sort: "id:asc") { data { id attributes {
      status cancelReason start end holdExpiresAt source quantity
      owner { data { id } } project { data { id } } rikmash { data { id } } mashabetahalich { data { id } }
    } } } }`);
    return r.data.resourceBookings.data.map((n: any) => ({
      id: n.id,
      ...n.attributes,
      ...Object.fromEntries(['owner', 'project', 'rikmash', 'mashabetahalich'].map((k) => [k, n.attributes[k]?.data?.id ?? null]))
    }));
  };
  const row = async (id: string) => (await rows()).find((r: any) => r.id === id);
  return { who, rikma, other, van, orphan, deal, make, act, book, rows, row, answer, context };
}

let w: Awaited<ReturnType<typeof world>>;
beforeEach(async () => {
  dynamicEnv.RESOURCE_BOOKINGS = 'shadow';
  w = await world();
});

describe('cancelResourceBooking', () => {
  const cancel = cancelResourceBookingConfig;

  it('the asking side withdraws its request, whichever member of it speaks', async () => {
    for (const person of ['asker', 'partner'] as const) {
      const bookingId = await w.book();
      expect(await w.act(cancel, person, { bookingId })).toMatchObject({ refused: false, data: { cancelled: true } });
      expect(await w.row(bookingId)).toMatchObject({ status: 'cancelled', cancelReason: 'withdrawn' });
    }
  });

  it('the holder answers a request for their own resource, and the row says it was theirs', async () => {
    const bookingId = await w.book();
    // The reason a client sends is not listened to.
    await w.act(cancel, 'owner', { bookingId, reason: 'withdrawn' });
    expect(await w.row(bookingId)).toMatchObject({ status: 'cancelled', cancelReason: 'declined' });
  });

  it('a customer withdraws the request of their own deal', async () => {
    const bookingId = await w.book({ project: null, sheirut: w.deal, source: 'concierge' });
    expect(await w.act(cancel, 'stranger', { bookingId })).toMatchObject({ refused: true });
    expect(await w.act(cancel, 'customer', { bookingId })).toMatchObject({ data: { cancelled: true } });
  });

  it('a stranger cannot, and naming a resource of their own does not help', async () => {
    const bookingId = await w.book();
    const theirs = await w.make('Sp', { name: 'bike', users_permissions_user: w.who.stranger });
    expect(await w.act(cancel, 'stranger', { bookingId, spId: theirs, projectId: w.other })).toMatchObject({ refused: true });
    expect(await w.act(cancel, 'customer', { bookingId })).toMatchObject({ refused: true });
    expect(await w.act(cancel, 'stranger', { bookingId: '999' })).toMatchObject({ refused: true });
    expect((await w.row(bookingId)).status).toBe('hold');
  });

  it('nobody undoes a loan both sides agreed to', async () => {
    const bookingId = await w.book({ status: 'confirmed' });
    expect(await w.act(cancel, 'owner', { bookingId })).toMatchObject({ code: 'BOOKING_AGREED' });
    expect(await w.act(cancel, 'asker', { bookingId })).toMatchObject({ code: 'BOOKING_AGREED' });
    expect((await w.row(bookingId)).status).toBe('confirmed');
  });

  it('the holder takes back dates they blocked, and nobody else does', async () => {
    const ahead = await w.book({ project: null, source: 'blackout', status: 'confirmed' });
    const running = await w.book({ project: null, source: 'blackout', status: 'confirmed', start: at(-4), end: at(4) });
    expect(await w.act(cancel, 'asker', { bookingId: ahead })).toMatchObject({ refused: true });
    await w.act(cancel, 'owner', { bookingId: ahead });
    await w.act(cancel, 'owner', { bookingId: running });
    expect(await w.row(ahead)).toMatchObject({ status: 'cancelled', cancelReason: 'withdrawn' });
    // The days that passed did pass: they stay on the calendar.
    const closed = await w.row(running);
    expect(closed.status).toBe('done');
    expect(new Date(closed.end).getTime()).toBeLessThanOrEqual(Date.now());
  });
});

describe('confirmResourceBooking', () => {
  const confirm = confirmResourceBookingConfig;

  it('only the holder says yes, and the request it collides with is released', async () => {
    const bookingId = await w.book();
    const rival = await w.book({ project: w.other, start: at(2), end: at(5) });
    for (const person of ['asker', 'customer', 'stranger'] as const) {
      expect(await w.act(confirm, person, { bookingId, spId: w.van })).toMatchObject({ refused: true });
    }
    expect(await w.act(confirm, 'owner', { bookingId })).toMatchObject({ data: { confirmed: bookingId, released: [rival], spId: w.van } });
    expect((await w.row(bookingId)).status).toBe('confirmed');
    expect(await w.row(rival)).toMatchObject({ status: 'cancelled', cancelReason: 'conflict' });
  });

  it('a stranger cannot confirm by naming a resource they do hold', async () => {
    const bookingId = await w.book();
    const theirs = await w.make('Sp', { name: 'bike', users_permissions_user: w.who.stranger });
    expect(await w.act(confirm, 'stranger', { bookingId, spId: theirs })).toMatchObject({ refused: true });
  });

  it('what lapsed or was answered is not confirmed again', async () => {
    const lapsed = await w.book({ holdExpiresAt: at(-1) });
    const answered = await w.book({ status: 'cancelled' });
    expect(await w.act(confirm, 'owner', { bookingId: lapsed })).toMatchObject({ code: 'HOLD_EXPIRED' });
    expect(await w.act(confirm, 'owner', { bookingId: answered })).toMatchObject({ code: 'ALREADY_RESOLVED' });
  });
});

describe('releaseResourceBooking', () => {
  const release = releaseResourceBookingConfig;
  const loan = (over: Record<string, unknown> = {}) => w.book({ status: 'active', start: at(-10), end: null, ...over });

  it('a member of the rikma that holds it reports the return, for their own loan only', async () => {
    const mine = await loan();
    const theirs = await loan({ project: w.other });
    const ahead = await loan({ start: at(5) });
    const blocked = await loan({ project: null, source: 'blackout' });
    expect(await w.act(release, 'partner', { spId: w.van })).toMatchObject({ data: { released: [mine] } });
    const closed = await w.row(mine);
    expect(closed.status).toBe('done');
    // It came back today, so the calendar stops drawing it today.
    expect(new Date(closed.end).getTime()).toBeLessThanOrEqual(Date.now());
    for (const id of [theirs, ahead, blocked]) expect((await w.row(id)).status).toBe('active');
  });

  it('the holder reports any loan of their resource, or one rikma’s', async () => {
    const one = await loan();
    const two = await loan({ project: w.other });
    expect(await w.act(release, 'owner', { spId: w.van, projectId: w.other })).toMatchObject({ data: { released: [two] } });
    expect(await w.act(release, 'owner', { spId: w.van })).toMatchObject({ data: { released: [one] } });
  });

  it('a stranger cannot, by naming the rikma or by naming their own', async () => {
    const id = await loan();
    for (const projectId of [undefined, w.rikma, w.other]) {
      expect(await w.act(release, 'stranger', { spId: w.van, projectId })).toMatchObject({ refused: true });
    }
    expect((await w.row(id)).status).toBe('active');
  });
});

describe('createResourceBooking', () => {
  const hold = createResourceBookingConfig;
  const dates = { start: at(1), end: at(3) };

  it('the rikma it was offered to holds it, in its holder’s name and by the rikma’s clock', async () => {
    const res: any = await w.act(hold, 'asker', { spId: w.van, projectId: w.rikma, ...dates, holdExpiresAt: at(900) });
    const row = await w.row(res.data.bookingId);
    expect(row).toMatchObject({ status: 'hold', owner: w.who.owner, project: w.rikma, source: 'rikma' });
    // restime `sth` is three days, whatever the client asked for.
    expect(Math.round((new Date(row.holdExpiresAt).getTime() - Date.now()) / 3600000)).toBe(72);
  });

  it('a customer holds it for their deal with that rikma', async () => {
    expect(await w.act(hold, 'customer', { spId: w.van, sheirutId: w.deal, ...dates })).toMatchObject({ data: { created: true } });
    expect(await w.act(hold, 'stranger', { spId: w.van, sheirutId: w.deal, ...dates })).toMatchObject({ refused: true });
  });

  it('the holder books their own use at once', async () => {
    const res: any = await w.act(hold, 'owner', { spId: w.van, ...dates });
    expect(await w.row(res.data.bookingId)).toMatchObject({ status: 'confirmed', source: 'personal', holdExpiresAt: null });
  });

  it('nobody else takes its days', async () => {
    const elsewhere = await w.make('OpenMashaabim', { name: 'tools', project: w.other });
    const tries: Array<[Person, Record<string, any>]> = [
      ['stranger', {}],
      ['stranger', { projectId: w.other }], // their own rikma, that it was never offered to
      ['stranger', { projectId: w.rikma }],
      ['asker', {}],
      ['asker', { projectId: w.rikma, openMashaabimId: elsewhere }],
      ['asker', { projectId: w.rikma, sheirutId: w.deal }]
    ];
    for (const [person, params] of tries) {
      expect(await w.act(hold, person, { spId: w.van, ...dates, ...params })).toMatchObject({ refused: true });
    }
    expect(await w.rows()).toEqual([]);
  });
});

describe('blockResourceDates', () => {
  const block = blockResourceDatesConfig;

  it('the holder blocks their own days, to the instant they chose', async () => {
    const params = { spId: w.van, userId: w.who.owner, start: at(1), end: at(3) };
    const res: any = await w.act(block, 'owner', params);
    expect(await w.row(res.data.bookingId)).toMatchObject({ status: 'confirmed', source: 'blackout', start: params.start, end: params.end });
  });

  it('nobody blocks a resource that is not theirs, or that has no known holder', async () => {
    const dates = { start: at(1), end: at(3) };
    expect(await w.act(block, 'stranger', { spId: w.van, userId: w.who.stranger, ...dates })).toMatchObject({ refused: true });
    expect(await w.act(block, 'stranger', { spId: w.van, userId: w.who.owner, ...dates })).toMatchObject({ refused: true });
    expect(await w.act(block, 'stranger', { spId: w.orphan, userId: w.who.stranger, ...dates })).toMatchObject({ refused: true });
    expect(await w.act(block, 'stranger', { spId: '999', userId: w.who.stranger, ...dates })).toMatchObject({ refused: true });
    expect(await w.rows()).toEqual([]);
  });

  it('refuses dates that are not a range', async () => {
    const mine = { spId: w.van, userId: w.who.owner };
    expect(await w.act(block, 'owner', { ...mine, start: 'soon' })).toMatchObject({ code: 'INVALID_DATES' });
    expect(await w.act(block, 'owner', { ...mine, start: at(3), end: at(1) })).toMatchObject({ code: 'INVALID_DATES' });
  });
});

describe('markResourceDone', () => {
  const done = markResourceDoneConfig;
  const engine = async (project: string, holder: string | null = w.who.asker) => {
    const id = await w.make('Mashabetahalich', { publishedAt: at(0), name: 'van', project, recurring: true, finnished: false, status_mashab: 'active', ...(holder ? { users_permissions_user: holder } : {}) });
    const maap = await w.make('Maap', { publishedAt: at(0), archived: false, project, sp: w.van, mashabetahalich: id });
    return { id, maap };
  };
  const finished = async (id: string) =>
    ((await w.answer(`{ mashabetahalich(id: ${id}) { data { attributes { finnished } } } }`)) as any).data.mashabetahalich.data.attributes.finnished;

  it('the holder ends their own at once, and its loan ends with it', async () => {
    const e = await engine(w.rikma);
    const its = await w.book({ status: 'confirmed', start: at(-30), end: null, maap: e.maap });
    const another = await w.book({ status: 'confirmed', start: at(-30), end: null });
    expect(await w.act(done, 'asker', { mashabetahalichId: e.id, projectId: w.rikma })).toMatchObject({ data: { released: [its] } });
    expect(await finished(e.id)).toBe(true);
    expect((await w.row(its)).status).toBe('done');
    expect((await w.row(another)).status).toBe('confirmed');
  });

  it('another member cannot end it, and neither can anyone when no holder is known', async () => {
    const e = await engine(w.rikma);
    const loan = await w.book({ status: 'confirmed', start: at(-30), end: null, maap: e.maap });
    const nobodys = await engine(w.rikma, null);
    for (const id of [e.id, nobodys.id]) {
      expect(await w.act(done, 'partner', { mashabetahalichId: id, projectId: w.rikma })).toMatchObject({ refused: true });
      expect(await finished(id)).toBe(false);
    }
    expect((await w.row(loan)).status).toBe('confirmed');
  });

  it('a member of another rikma cannot, whichever rikma they name', async () => {
    const e = await engine(w.rikma);
    for (const projectId of [w.other, w.rikma]) {
      expect(await w.act(done, 'stranger', { mashabetahalichId: e.id, projectId, spId: w.van })).toMatchObject({ refused: true });
    }
    expect(await finished(e.id)).toBe(false);
  });

  it('a resource id from the client frees nothing', async () => {
    const mine = await engine(w.other, w.who.stranger);
    const theirs = await w.book({ status: 'confirmed', start: at(-30), end: null });
    await w.make('Maap', { publishedAt: at(0), archived: false, project: w.other, mashabetahalich: mine.id });
    await w.act(done, 'stranger', { mashabetahalichId: mine.id, projectId: w.other, spId: w.van });
    expect((await w.row(theirs)).status).toBe('confirmed');
  });
});

describe('another member proposes the end of a recurring resource', () => {
  const propose = proposeObjectArchiveConfig;
  const setup = async (over: Record<string, unknown> = {}) => {
    w = await world(['decision', 'timegrama', 'open-mission', 'mesimabetahalich', 'finnished-mission', 'sale', 'haluka', 'tosplit', 'ask', 'rikma-stake', 'matanot']);
    // Held by one member, with nothing approved yet, and no end date: the ordinary monthly expense.
    const id = await w.make('Mashabetahalich', { publishedAt: at(0), name: 'van', project: w.rikma, users_permissions_user: w.who.asker, kindOf: 'monthly', cycleSize: 1, start: at(-70), recurring: true, finnished: false, status_mashab: 'active', ...over });
    return { targetKind: 'resourceInProgress', targetId: id, hoursOutcome: 'endOfCycle' };
  };
  const read = async (id: string) =>
    ((await w.answer(`{ mashabetahalich(id: ${id}) { data { attributes { finnished status_mashab lifecycle } } } }`)) as any).data.mashabetahalich.data.attributes;
  const decisions = async () =>
    ((await w.answer(`{ decisions { data { id attributes { kind archScope archEndsMembership
      negoarch { mode hoursOutcome effectiveFrom } vots { what users_permissions_user { data { id } } } } } } }`)) as any).data.decisions.data;

  it('nothing ends: a proposal opens, signed by whoever pressed and never by the holder', async () => {
    const params = await setup();
    const res: any = await w.act(propose, 'partner', params);
    expect(res.data).toMatchObject({ immediate: false, endsMembership: false });
    expect(await read(params.targetId)).toMatchObject({ finnished: false, status_mashab: 'active', lifecycle: 'archiveProposed' });

    const [d] = await decisions();
    expect(d.attributes).toMatchObject({ kind: 'archiveObject', archScope: 'archive', negoarch: [{ mode: 'archive', hoursOutcome: 'endOfCycle' }] });
    expect(d.attributes.archEndsMembership).not.toBe(true);
    expect(d.attributes.vots.map((v: any) => v.users_permissions_user.data.id)).toEqual([w.who.partner]);

    // The last day of a month, and never before the answer is due.
    const ends = new Date(d.attributes.negoarch[0].effectiveFrom);
    expect(ends.getTime()).toBeGreaterThanOrEqual(new Date(res.data.deadline).getTime() - 1000);
    expect(new Date(ends.getTime() + 60_000).getDate()).toBe(1);
  });

  it('a resource that is over sooner ends on its own date', async () => {
    const end = at(0.5);
    const params = await setup({ end });
    await w.act(propose, 'partner', params);
    expect(new Date((await decisions())[0].attributes.negoarch[0].effectiveFrom).getTime()).toBe(new Date(end).getTime());
  });

  it('a second press says a proposal is already open', async () => {
    const params = await setup();
    await w.act(propose, 'partner', params);
    expect(await w.act(propose, 'partner', params)).toMatchObject({ code: 'PROPOSAL_OPEN' });
    expect(await decisions()).toHaveLength(1);
  });

  it('a stranger proposes nothing', async () => {
    const params = await setup();
    expect((await w.act(propose, 'stranger', params) as any).data).toBeUndefined();
    expect(await decisions()).toHaveLength(0);
    expect((await read(params.targetId)).lifecycle).not.toBe('archiveProposed');
  });
});

describe('one row for one grant', () => {
  it('accepting the candidacy and approving the delivery write the same row', async () => {
    const exec = execFromContext(w.context(w.who.asker));
    const maap = await w.make('Maap', { publishedAt: at(0), archived: false, project: w.rikma, sp: w.van });
    const rikmash = await w.make('Rikmash', { publishedAt: at(0), project: w.rikma, sp: w.van });
    const grant = { spId: w.van, projectId: w.rikma, ownerId: w.who.owner, maapId: maap };
    const first = await openGrantBooking(exec, { ...grant, terms: { kindOf: 'rent' } });
    const start = (await w.row(first!)).start;
    const second = await openGrantBooking(exec, { ...grant, rikmashId: rikmash, terms: { kindOf: 'rent' } });
    expect(second).toBe(first);
    expect(await w.rows()).toMatchObject([{ rikmash, start, end: null }]);

    // Dates settled later are the ones that stand.
    await openGrantBooking(exec, { ...grant, terms: { kindOf: 'rent', sqadualed: at(2), sqadualedf: at(9) } });
    expect((await w.rows()).length).toBe(1);
    expect((await w.row(first!)).end).not.toBeNull();
  });

  it('another rikma’s grant is another row', async () => {
    const exec = execFromContext(w.context(w.who.asker));
    await openGrantBooking(exec, { spId: w.van, projectId: w.rikma, ownerId: w.who.owner, terms: { kindOf: 'rent' } });
    await openGrantBooking(exec, { spId: w.van, projectId: w.other, ownerId: w.who.owner, terms: { kindOf: 'rent' } });
    expect((await w.rows()).length).toBe(2);
  });
});

describe('the backfill, and the calendar that reads it', () => {
  const calendar = async (uid: string) => {
    const read = async (qid: string) =>
      ((await w.context(uid).fetch('', { body: JSON.stringify({ query: (qids as Record<string, string>)[qid], variables: { uid } }) }).then((r: any) => r.json())) as any)
        .data.usersPermissionsUser.data.attributes;
    const occupancy = await read('309myResourceOccupancy');
    return withLedger(bookingsFromLegacy(occupancy), ledgerNodes(await read('501myResourceBookings')), occupancy);
  };

  it('writes one row per loan, retires the second row of a delivery, and shows each loan once', async () => {
    const exec = execFromContext(w.context(w.who.asker));
    const maap = await w.make('Maap', { publishedAt: at(0), archived: false, project: w.rikma, sp: w.van });
    const settled = await w.make('Rikmash', { publishedAt: at(0), project: w.rikma, sp: w.van, sqadualed: at(-40), kindOf: 'rent', users_permissions_user: w.who.owner });
    // What the ledger wrote for one delivery before its rows were joined.
    const before = await w.book({ status: 'confirmed', maap, start: at(-41), end: null });
    const after = await w.book({ status: 'confirmed', maap, rikmash: settled, start: at(-40), end: null });
    // A recurring loan whose first cycle is still open: an engine, and no archive.
    const engine = await w.make('Mashabetahalich', { publishedAt: at(0), project: w.rikma, start: at(-10), kindOf: 'monthly', users_permissions_user: w.who.owner });
    await w.make('Maap', { publishedAt: at(0), archived: false, project: w.rikma, sp: w.van, mashabetahalich: engine });

    const rehearsal = await runBackfill(exec, { dry: true, includePlan: true });
    expect(rehearsal).toMatchObject({ dry: true, created: [], twins: [{ id: before, keep: after }] });
    expect(rehearsal.plan).toMatchObject([{ mashabetahalichId: engine, spId: w.van }]);
    expect(await w.rows()).toHaveLength(2);

    const real = await runBackfill(exec);
    expect(real).toMatchObject({ failed: [], summary: { create: 1, twins: 1 } });
    expect(await w.row(before)).toMatchObject({ status: 'cancelled', cancelReason: 'replaced' });
    expect(await w.row(after)).toMatchObject({ status: 'confirmed' });

    // Run again and nothing is left to do.
    expect((await runBackfill(exec)).summary).toMatchObject({ create: 0, twins: 0 });
    expect((await calendar(w.who.owner)).map((b) => b.id)).toEqual([`booking:${after}`, `booking:${real.created[0]}`]);
  });

  it('dates the holder blocked are on their calendar, until they open them again', async () => {
    const { data }: any = await w.act(blockResourceDatesConfig, 'owner', { spId: w.van, userId: w.who.owner, start: at(2), end: at(4), note: 'garage' });
    expect(await calendar(w.who.owner)).toMatchObject([{ source: 'blackout', status: 'confirmed', note: 'garage', spName: 'van' }]);
    await w.act(cancelResourceBookingConfig, 'owner', { bookingId: data.bookingId });
    expect(await calendar(w.who.owner)).toEqual([]);
  });
});
