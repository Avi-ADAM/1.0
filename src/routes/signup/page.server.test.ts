/**
 * The signup: no account without the declaration, and the worldwide agreement
 * is a choice that is tied to the account only when it is this person's.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DECLARATION_VERSION } from '$lib/declaration/version.js';

const sendToSer = vi.fn();
vi.mock('$lib/send/sendToSer.js', () => ({ sendToSer: (...args: unknown[]) => sendToSer(...args) }));
const importInvitedMeeting = vi.fn();
vi.mock('$lib/server/importInvitedMeeting.js', () => ({
  importInvitedMeeting: (...args: unknown[]) => importInvitedMeeting(...args)
}));

import { WORLDWIDE_VERSION } from '$lib/declaration/worldwide.js';
import { resetWorldwideReady } from '$lib/server/worldwide.js';
import { actions, load } from './+page.server.js';
import { load as checkEmail } from './check-email/+page.server.js';

const row = (over: Record<string, unknown> = {}, userId: string | null = null) => ({
  data: {
    chezin: {
      data: {
        id: '838',
        attributes: {
          email: 'dana@x.co',
          fullAgreement: true,
          createdAt: '2026-12-20T10:00:00.000Z',
          users_permissions_user: { data: userId ? { id: userId } : null },
          ...over
        }
      }
    }
  }
});
const STORED = { data: { updateUsersPermissionsUser: { data: { id: '51' } } } };

function jarOf(jar: Record<string, string>) {
  const set = vi.fn((k: string, v: string) => void (jar[k] = v));
  return { get: (k: string) => jar[k], set, delete: vi.fn((k: string) => void delete jar[k]) };
}

describe('/signup load', () => {
  beforeEach(() => {
    sendToSer.mockReset();
    resetWorldwideReady();
  });

  const run = (jar: Record<string, string>, query = '', locals = {}, fetchImpl = vi.fn()) =>
    load({
      url: new URL(`https://www.1lev1.com/signup${query}`),
      cookies: jarOf(jar),
      fetch: fetchImpl,
      locals
    } as never) as Promise<any>;

  it('opens for a visitor who signed nothing, with no detour', async () => {
    const data = await run({});
    expect(data).toMatchObject({ concierge: false, track: null, agent: null, meetings: false, signed: null });
    expect(data.prefill).toEqual({ name: '', email: '' });
    expect(sendToSer.mock.calls.map((c) => c[1])).toEqual(['worldwideReady']);
  });

  it('offers the worldwide agreement only when the choice can be kept', async () => {
    expect((await run({})).worldwideOffer).toBe(false);
    resetWorldwideReady();
    sendToSer.mockResolvedValue({ data: { usersPermissionsUsers: { data: [] } } });
    expect((await run({})).worldwideOffer).toBe(true);
  });

  it('knows who signed on the agreement site, by the id and the email together', async () => {
    const signed = async (r: unknown, jar: Record<string, string> = { email: 'Dana@x.co' }) => {
      sendToSer.mockImplementation(async (_v: unknown, qid: string) => (qid === '386getChezinForAgentSign' ? r : null));
      return (await run({ ...jar }, '?fp=838')).signed;
    };
    expect(await signed(row())).toEqual({ email: 'dana@x.co', at: '2026-12-20T10:00:00.000Z' });
    // Someone else's id, no email to compare, already held by an account, or the
    // short line that signing up here used to ask for.
    expect(await signed(row({ email: 'else@x.co' }))).toBeNull();
    expect(await signed(row(), {})).toBeNull();
    expect(await signed(row({}, '7'))).toBeNull();
    expect(await signed(row({ fullAgreement: false }))).toBeNull();
  });

  it('fills in what a signatory of the worldwide agreement arrives with', async () => {
    const jar = { email: 'dana@x.co' };
    const data = await run(jar, '?fp=838&un=Dana&con=104');
    expect(data.prefill).toEqual({ name: 'Dana', email: 'dana@x.co' });
    expect(jar).toMatchObject({ fpval: '838', un: 'Dana', country: '104' });
  });

  it('sends whoever just opened an account, and then signed there, back to their mail', async () => {
    const jar = { id: '51', when: String(Date.now() - 60_000), email: 'dana@x.co' };
    await expect(run(jar, '?fp=838')).rejects.toMatchObject({ status: 303, location: '/signup/check-email' });
  });

  it('sends a signed-in member on to where the link was going', async () => {
    const on = (q: string) => run({}, q, { uid: '7' }).then(() => null, (e) => e.location);
    expect(await on('')).toBe('/hub');
    expect(await on('?intent=concierge')).toBe('/concierge/new?welcome=1');
    expect(await on('?next=/mcp-connect?r=1')).toBe('/mcp-connect?r=1');
    expect(await on('?from=/availableMission/291')).toBe('/availableMission/291');
    expect(await on('?next=https://evil.example/x')).toBe('/hub');
  });

  it("prefills an agent's link, and says so when it has expired", async () => {
    const ok = vi.fn(async () => ({
      ok: true,
      json: async () => ({ ok: true, prefill: { name: 'Dana', email: 'dana@x.co', countries: [], intent: 'order' } })
    }));
    const live = await run({ un: 'Someone else' }, '?agent=tok', {}, ok);
    expect(live.agent).toEqual({ token: 'tok', name: 'Dana', email: 'dana@x.co', intent: 'order' });
    expect(live.prefill).toEqual({ name: 'Dana', email: 'dana@x.co' });
    const gone = await run({}, '?agent=tok', {}, vi.fn(async () => ({ ok: false })));
    expect(gone).toMatchObject({ agent: null, agentExpired: true });
  });
});

describe('/signup action', () => {
  const register = vi.fn();
  const agentSign = vi.fn();
  const fetchImpl = vi.fn(async (url: string, init: { body: string }) => {
    const body = JSON.parse(init.body);
    const [ok, answer] = url.includes('agent-sign') ? agentSign(body) : register(body);
    return { ok, json: async () => answer };
  });

  async function post(fields: Record<string, string>, jar: Record<string, string> = {}, query = '') {
    const form = new FormData();
    const all = {
      displayName: 'דנה',
      email: 'Dana@x.co',
      password: 'Abcdefgh1',
      declaration: DECLARATION_VERSION,
      ...fields
    };
    for (const [k, v] of Object.entries(all)) form.set(k, v);
    const run = (actions.default as any)({
      request: { formData: async () => form },
      cookies: jarOf(jar),
      fetch: fetchImpl,
      url: new URL(`https://www.1lev1.com/signup${query}`),
      locals: { lang: 'he' }
    });
    return run.then(
      (r: any) => ({ refused: r?.data?.errorKey, data: r?.data }),
      (e: any) => ({ location: e.location })
    );
  }

  beforeEach(() => {
    vi.clearAllMocks();
    sendToSer.mockImplementation(async (_v: unknown, qid: string) => (qid === 'declarationConfirm' ? STORED : null));
    register.mockReturnValue([true, { user: { id: 51, name: 'דנה' } }]);
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('opens no account without the declaration, whatever was posted instead', async () => {
    for (const declaration of ['', 'true', 'on', '2020-01-01']) {
      expect((await post({ declaration })).refused).toBe('declaration');
    }
    expect(register).not.toHaveBeenCalled();
  });

  it('opens the account and keeps which wording was confirmed, when and in which language', async () => {
    const jar: Record<string, string> = {};
    expect((await post({}, jar)).location).toBe('/signup/check-email');
    expect(register).toHaveBeenCalledWith({
      username: 'דנה',
      name: 'דנה',
      email: 'dana@x.co',
      password: 'Abcdefgh1'
    });
    const [vars, qid] = sendToSer.mock.calls.find((c) => c[1] === 'declarationConfirm')!;
    expect(qid).toBe('declarationConfirm');
    expect(vars).toMatchObject({ uid: '51', version: DECLARATION_VERSION, lang: 'he' });
    expect(Date.parse(vars.at)).toBeGreaterThan(Date.now() - 5000);
    expect(jar.declaration).toBe(`${DECLARATION_VERSION}.51`);
  });

  it('still opens it while the fields are not deployed', async () => {
    sendToSer.mockResolvedValue({ errors: [{ message: 'Field "declarationVersion" is not defined' }] });
    expect((await post({})).location).toBe('/signup/check-email');
    sendToSer.mockRejectedValue(new Error('down'));
    expect((await post({})).location).toBe('/signup/check-email');
  });

  it("ties the worldwide signature only when it is this person's and nobody holds it", async () => {
    const answer = (r: unknown) =>
      sendToSer.mockImplementation(async (_v: unknown, qid: string) => (qid === '386getChezinForAgentSign' ? r : STORED));
    const jar = () => ({ fpval: '838', country: '104,9' });

    answer(row());
    await post({}, jar());
    expect(register).toHaveBeenLastCalledWith(expect.objectContaining({ chezin: '838', cuntries: ['104', '9'] }));

    for (const other of [row({ email: 'else@x.co' }), row({}, '7'), null]) {
      answer(other);
      expect((await post({}, jar())).location).toBe('/signup/check-email');
      const sent = register.mock.lastCall![0];
      expect(sent).not.toHaveProperty('chezin');
      expect(sent).not.toHaveProperty('cuntries');
    }
  });

  it('keeps the worldwide agreement when it was ticked, and never without', async () => {
    const answer = (worldwide: unknown, chezin: unknown = null) =>
      sendToSer.mockImplementation(async (_v: unknown, qid: string) =>
        qid === 'worldwideJoin' ? worldwide : qid === '386getChezinForAgentSign' ? chezin : STORED
      );
    const outcome = async (fields: Record<string, string>, jar: Record<string, string> = {}) => {
      sendToSer.mockClear();
      expect((await post(fields, jar)).location).toBe('/signup/check-email');
      const joined = sendToSer.mock.calls.filter((c) => c[1] === 'worldwideJoin').map((c) => c[0]);
      return { joined, ...checkEmail({ cookies: jarOf(jar) } as never) };
    };
    const ticked = { worldwideAsked: 'he', worldwide: WORLDWIDE_VERSION };

    answer(STORED);
    expect(await outcome(ticked)).toEqual({
      joined: [expect.objectContaining({ uid: '51', version: WORLDWIDE_VERSION, lang: 'he' })],
      worldwide: 'saved',
      offerAgreement: false
    });
    // Left empty: nothing is kept, and it is not offered again on the next screen.
    expect(await outcome({ worldwideAsked: 'he' })).toEqual({ joined: [], worldwide: 'skipped', offerAgreement: false });
    // Not asked on the way: offered there, as before.
    expect(await outcome({})).toEqual({ joined: [], worldwide: 'none', offerAgreement: true });
    // An older wording, or one in a language that has no approved text.
    for (const fields of [{ ...ticked, worldwide: '2020-01-01' }, { ...ticked, worldwideAsked: 'en' }]) {
      expect(await outcome(fields)).toMatchObject({ joined: [], worldwide: 'failed' });
    }
    // The account opens when the choice could not be stored, and the screen says so.
    answer({ errors: [{ message: 'Field "worldwideVersion" is not defined' }] });
    expect(await outcome(ticked)).toMatchObject({ worldwide: 'failed' });

    // Signed on the agreement site: the account still needs the declaration.
    answer(STORED, row());
    expect(await outcome({}, { fpval: '838' })).toMatchObject({ joined: [], worldwide: 'both', offerAgreement: false });
    expect((await post({ declaration: '' }, { fpval: '838' })).refused).toBe('declaration');
  });

  it('says which detail is missing, and gives the name and email back but never the password', async () => {
    expect((await post({ displayName: ' ' })).refused).toBe('nameRequired');
    expect((await post({ email: 'dana' })).refused).toBe('emailInvalid');
    const weak = await post({ password: 'short' });
    expect(weak.refused).toBe('weakPassword');
    expect(weak.data).toEqual({ errorKey: 'weakPassword', name: 'דנה', email: 'dana@x.co' });
  });

  it('tells a taken email from a taken name', async () => {
    register.mockReturnValue([false, { error: { message: 'Email or Username are already taken' } }]);
    const holders = (data: unknown[]) =>
      sendToSer.mockResolvedValue({ data: { usersPermissionsUsers: { data } } });
    holders([{ id: '5' }]);
    expect((await post({})).refused).toBe('emailTaken');
    holders([]);
    expect((await post({})).refused).toBe('nameTaken');
  });

  it('gives a two-letter name a username Strapi accepts', async () => {
    await post({ displayName: 'גל' });
    const sent = register.mock.lastCall![0];
    expect(sent.name).toBe('גל');
    expect(sent.username).toMatch(/^גל_\d+$/);
  });

  it('claims what an agent prepared, and opens the account even when it cannot', async () => {
    agentSign.mockReturnValue([true, { ok: true, chezinId: '900', tied: true }]);
    const jar: Record<string, string> = {};
    await post({ agent: 'tok' }, jar);
    expect(agentSign).toHaveBeenCalledWith({
      t: 'tok',
      name: 'דנה',
      email: 'dana@x.co',
      declaration: DECLARATION_VERSION
    });
    expect(register).toHaveBeenLastCalledWith(expect.objectContaining({ chezin: '900' }));
    expect(jar).toMatchObject({ reg_intent: 'agent', fpval: '900' });

    agentSign.mockReturnValue([false, { ok: false, reason: 'expired' }]);
    const other: Record<string, string> = {};
    expect((await post({ agent: 'tok' }, other)).location).toBe('/signup/check-email');
    expect(register.mock.lastCall![0]).not.toHaveProperty('chezin');
    expect(other.reg_intent).toBeUndefined();
  });

  it('imports the meeting an invitation was for', async () => {
    await post({}, { invite_token: 'inv' });
    expect(importInvitedMeeting).toHaveBeenCalledWith('inv', '51', 'dana@x.co', fetchImpl);
  });
});
