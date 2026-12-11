import { describe, expect, it, vi, beforeEach } from 'vitest';

vi.mock('$env/dynamic/private', () => ({
  env: { OAUTH_SECRET: 'test-secret-that-is-definitely-long-enough-0123456789', EXHIBIT_KEY: 'fair-stand-key-2026' }
}));

const create = vi.fn(async (..._args: any[]) => ({
  ok: true,
  sessionId: '7',
  shareKey: 'share-7',
  token: 'tok-7',
  expiresAt: '2026-12-18T00:00:00.000Z'
}));
vi.mock('$lib/server/exhibit/draft', () => ({ createExhibitDraft: create }));
vi.mock('$lib/server/actions/index.js', () => ({ strapiClient: {} }));

const { POST } = await import('./+server');
const { expectedPass } = await import('$lib/server/exhibit/pass');

function call(body: unknown, { pass = null as string | null, ip = '10.2.0.1' } = {}) {
  return POST({
    request: new Request('http://x/api/exhibit/draft', { method: 'POST', body: JSON.stringify(body) }),
    cookies: { get: () => pass ?? undefined },
    fetch,
    getClientAddress: () => ip
  } as never);
}

describe('POST /api/exhibit/draft', () => {
  beforeEach(() => create.mockClear());

  it('without the kiosk pass refuses the stand’s own draft', async () => {
    const res = await call({ blueprint: {}, lang: 'he' });
    expect(res.status).toBe(403);
    expect(create).not.toHaveBeenCalled();
  });

  it('keeps the stand’s draft as a kiosk draft when the pass is there', async () => {
    const res = await call({ blueprint: { a: 1 }, lang: 'he' }, { pass: expectedPass() as string });
    expect(res.status).toBe(200);
    expect(create.mock.calls[0][4]).toBe('kiosk');
  });

  it('lets /play keep a draft with no pass, as a play draft', async () => {
    const res = await call({ blueprint: { a: 1 }, lang: 'en', mode: 'play', meta: { source: 'ai' } }, { ip: '10.2.1.1' });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, shareKey: 'share-7', token: 'tok-7' });
    const args = create.mock.calls[0];
    expect(args[1]).toBe('en');
    expect(args[3]).toEqual({ source: 'ai' });
    expect(args[4]).toBe('play');
  });

  it('limits /play per address, and one address running out does not block another', async () => {
    let last: Response | null = null;
    for (let i = 0; i < 7; i++) last = await call({ blueprint: {}, mode: 'play' }, { ip: '10.2.2.2' });
    expect(last!.status).toBe(429);
    expect(create).toHaveBeenCalledTimes(6);
    const other = await call({ blueprint: {}, mode: 'play' }, { ip: '10.2.2.3' });
    expect(other.status).toBe(200);
  });

  it('answers a body it cannot read with 400', async () => {
    const res = await POST({
      request: new Request('http://x/api/exhibit/draft', { method: 'POST', body: 'not json' }),
      cookies: { get: () => undefined },
      fetch,
      getClientAddress: () => '10.2.3.3'
    } as never);
    expect(res.status).toBe(400);
  });
});
