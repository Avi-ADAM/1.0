import { beforeEach, describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({}) as Record<string, string | undefined>);
vi.mock('$env/dynamic/private', () => ({ env }));

import { GET as start } from './+server.js';
import { GET as callback } from './callback/+server.js';
import { isEmbeddedBrowser } from '$lib/server/googleLogin.js';

const ORIGIN = 'https://www.1lev1.com';

function jar(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial));
  const set: Record<string, { value: string; opts: any }> = {};
  return {
    set_: set,
    get: (n: string) => store.get(n),
    set: (n: string, value: string, opts: any) => void (set[n] = { value, opts }),
    delete: vi.fn()
  };
}

async function run(handler: any, path: string, cookies: any, fetch: any = vi.fn()) {
  try {
    await handler({ url: new URL(path, ORIGIN), cookies, fetch });
  } catch (e: any) {
    if (e?.location) return String(e.location);
    throw e;
  }
  throw new Error('did not redirect');
}

const flow = (from = '') => ({
  google_login: JSON.stringify({ state: 'S', verifier: 'V', from })
});

function upstream(strapi: { status: number; body: unknown }) {
  return vi.fn(async (target: string) =>
    String(target).startsWith('https://oauth2.googleapis.com')
      ? new Response(JSON.stringify({ id_token: 'ID' }))
      : new Response(JSON.stringify(strapi.body), { status: strapi.status })
  );
}

const member = {
  status: 200,
  body: { jwt: 'J', user: { id: 7, username: 'u', name: 'Dana', email: 'd@x.co' } }
};

beforeEach(() => {
  env.GOOGLE_LOGIN_CLIENT_ID = 'cid';
  env.GOOGLE_LOGIN_CLIENT_SECRET = 'sec';
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('/login/google', () => {
  it('sends the visitor to Google and remembers the flow', async () => {
    const c = jar();
    const to = new URL(await run(start, '/login/google?from=/me', c));
    const saved = JSON.parse(c.set_.google_login.value);
    expect(to.hostname).toBe('accounts.google.com');
    expect(to.searchParams.get('state')).toBe(saved.state);
    expect(to.searchParams.get('redirect_uri')).toBe(`${ORIGIN}/login/google/callback`);
    expect(to.href).not.toContain(saved.verifier);
    expect(saved.from).toBe('/me');
    expect(c.set_.google_login.opts).toMatchObject({ httpOnly: true, sameSite: 'lax', secure: true });
  });

  it('drops a foreign from, and stays off when not configured', async () => {
    const c = jar();
    await run(start, '/login/google?from=https://evil.example', c);
    expect(JSON.parse(c.set_.google_login.value).from).toBe('');
    env.GOOGLE_LOGIN_CLIENT_SECRET = '';
    expect(await run(start, '/login/google', jar())).toBe('/login?google=failed');
  });
});

describe('/login/google/callback', () => {
  it('signs an existing member in', async () => {
    const c = jar(flow());
    const fetch = upstream(member);
    expect(await run(callback, '/login/google/callback?code=C&state=S', c, fetch)).toBe(`${ORIGIN}/hub`);
    expect(c.set_.jwt).toMatchObject({ value: 'J', opts: { httpOnly: true, domain: '.1lev1.com' } });
    expect(c.set_.id.value).toBe('7');
    expect(fetch.mock.calls[1]).toMatchObject(['/api/auth/google-login', { body: '{"idToken":"ID"}' }]);
  });

  it('resolves a slashless from against the site root', async () => {
    const to = await run(callback, '/login/google/callback?code=C&state=S', jar(flow('lev/12')), upstream(member));
    expect(to).toBe(`${ORIGIN}/lev/12`);
  });

  it('refuses a wrong state, or none, without calling anyone', async () => {
    const fetch = vi.fn();
    for (const c of [jar(flow()), jar()]) {
      expect(await run(callback, '/login/google/callback?code=C&state=X', c, fetch)).toBe('/login?google=failed');
      expect(c.set_.jwt).toBeUndefined();
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  it('creates no session for an unknown address, and keeps from', async () => {
    const c = jar(flow('/me'));
    const no = { status: 400, body: { error: { details: { code: 'no_account' } } } };
    expect(await run(callback, '/login/google/callback?code=C&state=S', c, upstream(no))).toBe(
      '/login?google=no_account&from=%2Fme'
    );
    expect(c.set_.jwt).toBeUndefined();
  });

  it('reads an undeployed Strapi route as a plain failure', async () => {
    const no = { status: 404, body: { error: { details: {} } } };
    expect(await run(callback, '/login/google/callback?code=C&state=S', jar(flow()), upstream(no))).toBe(
      '/login?google=failed'
    );
  });

  it('says nothing when the visitor cancelled', async () => {
    expect(await run(callback, '/login/google/callback?error=access_denied&state=S', jar(flow()))).toBe('/login');
  });
});

it('knows the embedded browsers Google refuses', () => {
  expect(isEmbeddedBrowser('Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) Chrome/120')).toBe(true);
  expect(isEmbeddedBrowser('Mozilla/5.0 (iPhone) Mobile/15E148 Instagram 300.0')).toBe(true);
  expect(isEmbeddedBrowser('Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/120 Mobile Safari/537.36')).toBe(false);
});
