/** The tie between what an agent prepared and the person opening the account. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DECLARATION_VERSION } from '$lib/declaration/version.js';

const execute = vi.fn();
const loadSession = vi.fn();
const saveSession = vi.fn();
vi.mock('$lib/server/actions/index.js', () => ({ strapiClient: { execute: (...a: unknown[]) => execute(...a) } }));
vi.mock('$lib/server/assistant/session.js', () => ({
  loadSession: (...a: unknown[]) => loadSession(...a),
  saveSession: (...a: unknown[]) => saveSession(...a)
}));
vi.mock('$lib/server/assistant/signupToken.js', () => ({
  openSignupToken: (t: unknown) => (t === 'live' ? { sid: '3' } : null)
}));
vi.mock('$lib/server/assistant/publicQuota.js', () => ({ takeSign: () => ({ ok: true }) }));

import { POST } from './+server';

const pending = (over = {}) => ({ id: '3', status: 'pending', userId: null, chezinId: null, ...over });

async function sign(over: Record<string, unknown> = {}, jar: Record<string, string> = {}) {
  const set = vi.fn();
  const res = await POST({
    request: new Request('https://www.1lev1.com/api/assistant/agent-sign', {
      method: 'POST',
      body: JSON.stringify({ t: 'live', name: 'Dana', email: 'dana@x.co', declaration: DECLARATION_VERSION, ...over })
    }),
    fetch,
    cookies: { get: (k: string) => jar[k], set },
    url: new URL('https://www.1lev1.com/api/assistant/agent-sign'),
    getClientAddress: () => '203.0.113.7'
  } as never);
  return { body: await res.json(), set };
}

describe('/api/assistant/agent-sign', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    loadSession.mockResolvedValue(pending());
    saveSession.mockResolvedValue({});
    execute.mockResolvedValue({ data: { createChezin: { data: { id: '900' } } } });
  });

  it('makes nothing without the declaration, or from a dead link', async () => {
    expect((await sign({ declaration: undefined })).body.reason).toBe('declaration');
    expect((await sign({ declaration: undefined, agreed: true })).body.reason).toBe('declaration');
    expect((await sign({ t: 'old' })).body.reason).toBe('expired');
    expect(execute).not.toHaveBeenCalled();
  });

  it('makes a row, asks for no country, and ties the session to it', async () => {
    const { body, set } = await sign();
    expect(body).toEqual({ ok: true, chezinId: '900', tied: true });
    expect(execute.mock.calls[0][1]).toMatchObject({ name: 'Dana', countries: [], fullAgreement: false });
    expect(saveSession.mock.calls[0][2]).toEqual({ patch: { chezinId: '900' } });
    expect(set.mock.calls[0].slice(0, 2)).toEqual(['fpval', '900']);
  });

  it('resumes its own row on a second press, and takes no row the browser does not hold', async () => {
    const taken = Object.assign(new Error('x'), { errors: [{ message: 'This attribute must be unique' }] });
    const row = {
      data: { chezin: { data: { id: '900', attributes: { email: 'dana@x.co', users_permissions_user: { data: null } } } } }
    };
    execute.mockImplementation(async (qid: string) => {
      if (qid === '280createChezin') throw taken;
      return row;
    });
    loadSession.mockResolvedValue(pending({ chezinId: '900' }));
    expect((await sign({}, { fpval: '900' })).body).toEqual({ ok: true, chezinId: '900', tied: true });
    expect((await sign()).body.reason).toBe('failed');
    expect((await sign({ email: 'else@x.co' }, { fpval: '900' })).body.reason).toBe('failed');
  });
});
