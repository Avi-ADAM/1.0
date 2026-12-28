import { createHmac } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({ AMANA_SECRET: 'a-test-secret-of-32-characters-x', AMANA_AI_KEY: '' }) as Record<string, string>);
vi.mock('$env/dynamic/private', () => ({ env }));
vi.mock('$app/env', () => ({ dev: false, browser: false, building: false }));
vi.mock('$lib/server/ai/amanaCompare', () => ({ amanaAiIsOpen: () => env.AMANA_AI_KEY !== '' }));

import { GET, POST } from './+server';
import { forget } from '$lib/server/amana/store';

const PAGE = 'https://agreement.1lev1.com';

/** Strapi's seven tables, as far as the queries here look at them. */
function strapi() {
  const t: Record<string, any[]> = { Intention: [], Version: [], Text: [], Signature: [], Answer: [], Proposal: [], Saying: [] };
  const wrap = (rows: any[]) => ({ data: rows.map((r) => ({ id: r.id, attributes: r })) });
  const n = (rows: any[]) => ({ meta: { pagination: { total: rows.length } } });
  const run = (q: string, a: any): any => {
    const write = /^amana(\w+)(Create|Update)$/.exec(q);
    if (write) {
      const table = t[write[1]];
      if (write[2] === 'Create') {
        if (a.data.key && table.some((r) => r.key === a.data.key)) return { errors: [{ message: 'This attribute must be unique' }], data: { x: null } };
        table.push({ id: String(table.length + 1), ...a.data });
      } else Object.assign(table.find((r) => r.id === a.id), a.data);
      return { data: { ok: true } };
    }
    const no = t.Answer.filter((r) => r.text && r.say === false);
    switch (q) {
      case 'amanaCurrentText':
        return {
          data: {
            amanaTexts: wrap(
              t.Text.filter((r) => r.lang === a.lang).map((r) => ({ ...r, version: { data: { id: '1', attributes: { key: '1:1', number: 1, intentions: wrap(t.Intention) } } } }))
            )
          }
        };
      case 'amanaIntentions': return { data: { amanaIntentions: wrap(t.Intention) } };
      case 'amanaVersionByKey': return { data: { amanaVersions: wrap(t.Version.filter((r) => r.key === a.key)) } };
      case 'amanaSignatureByKey': return { data: { amanaSignatures: wrap(t.Signature.filter((r) => r.key === a.key)) } };
      case 'amanaAnswersByKeys': return { data: { amanaAnswers: wrap(t.Answer.filter((r) => a.keys.includes(r.key))) } };
      case 'amanaCounts': {
        const whole = no.filter((r) => !r.intention);
        return { data: { signed: n(t.Signature.filter((r) => !r.endedAt)), no: n(whole), defence: n(whole.filter((r) => r.because === 'defence')) } };
      }
      case 'amanaPointCounts': {
        const id = t.Intention.find((r) => r.key === a.point)?.id;
        const here = no.filter((r) => r.intention === id);
        return { data: { no: n(here), defence: n(here.filter((r) => r.because === 'defence')) } };
      }
      case 'amanaProposalsOpen': return { data: { amanaProposals: wrap(t.Proposal.filter((r) => r.state === 'open')) } };
      case 'amanaProposalTally': {
        const all = t.Answer.filter((r) => r.proposal === a.id);
        return { data: { all: n(all), say: n(all.filter((r) => r.say)), hear: n(all.filter((r) => r.hear)) } };
      }
    }
    throw new Error(q);
  };
  const fetch = vi.fn(async (_url: string, init: any) => {
    const { isSer, data } = JSON.parse(init.body);
    expect(isSer).toBe(true);
    return new Response(JSON.stringify(run(data.queId, data.arg)));
  });
  return { t, fetch };
}

let db: ReturnType<typeof strapi>;
let address = 0;
function browser() {
  const jar = new Map<string, string>();
  const ip = `9.9.9.${++address}`;
  const event = (method: string, body?: unknown, headers: Record<string, string> = {}) => ({
    // Not a Request: the test DOM's own drops "origin", as a browser does.
    request: {
      method,
      headers: { get: (k: string) => ({ origin: PAGE, ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...headers })[k] ?? null },
      json: async () => body
    },
    url: new URL('https://www.1lev1.com/api/amana/base?lang=he'),
    fetch: db.fetch,
    cookies: { get: (k: string) => jar.get(k), set: (k: string, v: string) => void jar.set(k, v) },
    getClientAddress: () => ip
  });
  const read = async (r: any) => ({ status: r.status as number, body: await r.json() });
  return {
    jar,
    get: async () => read(await GET(event('GET') as never)),
    post: async (body: unknown, headers?: Record<string, string>) => read(await POST(event('POST', body, headers) as never))
  };
}

beforeEach(() => {
  db = strapi();
  forget();
  env.AMANA_SECRET = 'a-test-secret-of-32-characters-x';
  env.AMANA_AI_KEY = '';
  env.API_KEY_NONCE = '';
  env.AMANA_BASE = '';
});

describe('the base of the Amana', () => {
  it('says it is closed without a secret, or with a short one', async () => {
    for (const s of ['', 'short']) {
      env.AMANA_SECRET = s;
      expect((await browser().get()).body).toEqual({ open: false, why: 'off' });
      expect((await browser().post({ action: 'sign' })).status).toBe(503);
    }
    expect(db.fetch).not.toHaveBeenCalled();
  });

  it('is open with no secret of its own, and never keeps the one it is made from', async () => {
    env.AMANA_SECRET = '';
    env.API_KEY_NONCE = 'the-server-has-this-one-anyway-0123456789';
    const a = browser();
    const { body } = await a.get();
    expect(body.open).toBe(true);
    const signed = await a.post({ action: 'sign', name: 'Noa', lang: 'he', text: body.text.id });
    expect(signed.body.counts.signed).toBe(1);
    const visitor = [...a.jar.values()][0];
    const plain = createHmac('sha256', env.API_KEY_NONCE).update(`sign:${visitor}`).digest('hex');
    expect(plain.startsWith(db.t.Signature[0].key)).toBe(false);
    // The same browser is the same person on the next visit.
    forget();
    expect((await a.get()).body.mine).toEqual(signed.body.mine);
  });

  it('closes with AMANA_BASE=off, whatever secrets there are', async () => {
    env.AMANA_BASE = 'off';
    env.API_KEY_NONCE = 'the-server-has-this-one-anyway-0123456789';
    expect((await browser().get()).body).toEqual({ open: false, why: 'off' });
    expect((await browser().post({ action: 'sign' })).status).toBe(503);
    expect(db.fetch).not.toHaveBeenCalled();
  });

  it('says so when Strapi or its tables are not there, and does not throw', async () => {
    db.fetch.mockImplementation(async () => new Response(JSON.stringify({ errors: [{ message: 'Cannot query field "amanaTexts"' }] }), { status: 500 }));
    expect((await browser().get()).body).toEqual({ open: false, why: 'down' });
  });

  it('plants version 1 once, and leaves no cookie on a visit', async () => {
    const a = browser();
    const { body } = await a.get();
    forget();
    await a.get();
    expect(body.open).toBe(true);
    expect(body.counts.signed).toBe(0);
    expect(db.t.Text).toHaveLength(1);
    expect(a.jar.size).toBe(0);
  });

  it('signs once for one browser, on the words that were shown', async () => {
    const a = browser();
    const text = (await a.get()).body.text.id;
    expect((await a.post({ action: 'sign', text: '77', name: 'א' })).status).toBe(409);
    expect((await a.post({ action: 'sign', text, name: ' ' })).status).toBe(400);
    await a.post({ action: 'sign', text, name: 'נועה' });
    const { body } = await a.post({ action: 'sign', text, name: 'נועה' });
    expect(body.counts.signed).toBe(1);
    expect(body.mine.signed).toEqual({ name: 'נועה' });
  });

  it('counts "only because of defence" apart, and nobody on both sides', async () => {
    const a = browser();
    const b = browser();
    const text = (await a.get()).body.text.id;
    await a.post({ action: 'sign', text, name: 'א' });
    const no = await a.post({ action: 'no', text, no: { harm: { because: 'defence' }, coerce: { because: 'defence' } } });
    expect(no.body.counts).toMatchObject({ signed: 0, no: 1, defence: 1, points: { harm: { no: 1, defence: 1 }, consent: { no: 0, defence: 0 } } });
    await b.post({ action: 'no', text, no: { harm: { because: 'defence' }, consent: {} } });
    const { body } = await a.get();
    expect(body.counts).toMatchObject({ no: 2, defence: 1, points: { harm: { no: 2, defence: 2 }, consent: { no: 1 } } });
    const back = await a.post({ action: 'sign', text, name: 'א' });
    expect(back.body.counts).toMatchObject({ signed: 1, no: 1, defence: 0 });
    expect(back.body.mine.no).toEqual({});
  });

  it('gives a name and a "no" ids that do not match, and blanks a withdrawn name', async () => {
    const a = browser();
    const text = (await a.get()).body.text.id;
    await a.post({ action: 'no', text, no: { harm: {} } });
    await a.post({ action: 'sign', text, name: 'א' });
    expect(db.t.Signature[0].signedBy).not.toBe(db.t.Answer[0].voter);
    expect(JSON.stringify(db.t)).not.toContain(a.jar.get('amana_v'));
    await a.post({ action: 'withdraw', text });
    expect(db.t.Signature[0]).toMatchObject({ name: '-', endedBy: 'withdrawn' });
  });

  it('never sends back what someone wrote beside a "no"', async () => {
    const a = browser();
    const text = (await a.get()).body.text.id;
    const { body } = await a.post({ action: 'no', text, no: { harm: { stop: 'סוד' } } });
    expect(db.t.Answer.some((r) => r.stop === 'סוד')).toBe(true);
    expect(JSON.stringify(body)).not.toContain('סוד');
  });

  it('keeps a change waiting for a person, and opens what others said only after both answers', async () => {
    const a = browser();
    const text = (await a.get()).body.text.id;
    const sent = await a.post({ action: 'offer', text, offer: { kind: 'swap', part: 'money', words: 'כסף' } });
    expect(sent.body.offers).toEqual([]);
    expect((await a.post({ action: 'judge', text, offer: '1', say: true, hear: true })).status).toBe(404);
    db.t.Proposal[0].state = 'open';
    expect((await a.post({ action: 'judge', text, offer: '1', say: true })).status).toBe(400);
    expect((await a.post({ action: 'judge', text, offer: '1', say: true, hear: false })).body).toEqual({ tally: { answers: 1, say: null, hear: null } });
  });

  it('says which offer comes from an earlier draft, and what a visitor sends is never one', async () => {
    const a = browser();
    const text = (await a.get()).body.text.id;
    await a.post({ action: 'offer', text, offer: { kind: 'whole', point: 'harm', words: 'אני רוצה שקט.', origin: 'draft', draft: true } });
    expect(db.t.Proposal[0]).toMatchObject({ origin: 'visitor', state: 'waiting', words: 'רוצה שקט.' });
    db.t.Proposal[0].state = 'open';
    db.t.Proposal.push({ ...db.t.Proposal[0], id: '2', origin: 'draft', key: 'draft:x', source: 'מקור-פנימי' });
    const { body } = await a.get();
    expect(body.offers.map((o: any) => o.draft)).toEqual([false, true]);
    expect(JSON.stringify(body)).not.toContain('מקור-פנימי');
  });

  it('can be read and signed while the offers cannot be read', async () => {
    const ask = db.fetch.getMockImplementation()!;
    db.fetch.mockImplementation(async (url: string, init: any) =>
      init.body.includes('amanaProposalsOpen') ? new Response('{"errors":[{"message":"Cannot query field"}]}') : ask(url, init)
    );
    const { body } = await browser().get();
    expect(body).toMatchObject({ open: true, offers: [] });
  });

  it('takes a write only from the page', async () => {
    const a = browser();
    const text = (await a.get()).body.text.id;
    expect((await a.post({ action: 'sign', text, name: 'א' }, { origin: 'https://evil.example' })).status).toBe(403);
    expect((await a.post({ action: 'sign', text, name: 'א' }, { 'content-type': 'text/plain' })).status).toBe(403);
    expect(db.t.Signature).toHaveLength(0);
  });

  it('slows one browser down', async () => {
    const a = browser();
    const text = (await a.get()).body.text.id;
    let last = 200;
    for (let i = 0; i < 12; i++) last = (await a.post({ action: 'sign', text, name: 'א' })).status;
    expect(last).toBe(429);
  });

  it('keeps a personal sentence only where the AI part is open', async () => {
    const a = browser();
    const text = (await a.get()).body.text.id;
    expect((await a.post({ action: 'say', text, words: 'חיה ותן לחיות' })).status).toBe(400);
    expect(db.t.Saying).toHaveLength(0);
  });
});
