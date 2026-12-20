import { describe, it, expect, vi, beforeEach } from 'vitest';

const SECRET = 'muse-test-secret-0123456789-0123456789';
const { env, verify } = vi.hoisted(() => ({
  env: {} as Record<string, string | undefined>,
  verify: vi.fn()
}));
vi.mock('$env/dynamic/private', () => ({ env }));
vi.mock('$lib/server/apiKeys', () => ({ verifyApiKeyDetailed: verify }));

const { GET } = await import('./authorize/+server.js');
const { POST } = await import('./token/+server.js');
const { mintCode } = await import('$lib/server/oauth/codes.js');
const { mintClientId } = await import('$lib/server/oauth/clients.js');
const { mintRefreshToken } = await import('$lib/server/oauth/refreshTokens.js');
const { isAllowedRedirectUri } = await import('$lib/server/oauth/redirects.js');
const { challengeFor } = await import('$lib/server/oauth/pkce.js');

const CB = 'https://agent.meta.ai/api/hatch/oauth/callback';
const VERIFIER = 'v'.repeat(43);
const KEY = '1lev1_1_deadbeef';

beforeEach(() => {
  env.OAUTH_SECRET = 'test-secret-that-is-definitely-long-enough-0123456789';
  env.OAUTH_CLIENT_META_MUSE_SECRET = SECRET;
  verify.mockReset().mockResolvedValue({ revoked: false });
});

/** The redirect target, or the Response when the endpoint answered directly. */
async function authorize(over: Record<string, string> = {}) {
  const url = new URL('https://www.1lev1.com/oauth/authorize');
  const q = {
    client_id: 'meta-muse',
    redirect_uri: CB,
    response_type: 'code',
    scope: 'mcp',
    state: 's1',
    code_challenge: challengeFor(VERIFIER),
    code_challenge_method: 'S256',
    ...over
  };
  for (const [k, v] of Object.entries(q)) url.searchParams.set(k, v);
  try {
    const res = (await GET({ url, locals: {} } as any)) as Response;
    return { status: res.status, location: '' };
  } catch (e: any) {
    return { status: e.status, location: String(e.location) };
  }
}

async function token(body: Record<string, string>, headers: Record<string, string> = {}) {
  const request = new Request('https://www.1lev1.com/oauth/token', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body)
  });
  const res = (await POST({ request } as any)) as Response;
  return { status: res.status, body: await res.json() };
}

const exchange = (clientId = 'meta-muse') => ({
  grant_type: 'authorization_code',
  code: mintCode({
    key: KEY,
    userId: '1',
    clientId,
    redirectUri: CB,
    codeChallenge: challengeFor(VERIFIER)
  }),
  code_verifier: VERIFIER,
  redirect_uri: CB
});

describe('meta-muse at /oauth/authorize', () => {
  it('reaches the login screen', async () => {
    const r = await authorize();
    expect(r.status).toBe(302);
    expect(r.location).toMatch(/^\/login\?redirect=%2Fmcp-connect/);
  });

  it('accepts only its two callbacks', async () => {
    expect((await authorize({ redirect_uri: 'https://muse.ai/api/hatch/oauth/callback' })).status).toBe(302);
    expect((await authorize({ redirect_uri: 'https://muse.ai/other' })).status).toBe(400);
    expect((await authorize({ redirect_uri: `${CB}/` })).status).toBe(400);
    expect((await authorize({ redirect_uri: 'https://agent.meta.ai/other' })).status).toBe(400);
    expect((await authorize({ redirect_uri: 'https://claude.ai/api/mcp/auth_callback' })).status).toBe(400);
  });

  it('requires PKCE S256', async () => {
    expect((await authorize({ code_challenge_method: 'plain' })).location).toContain('error=invalid_request');
    expect((await authorize({ code_challenge: '' })).location).toContain('error=invalid_request');
  });

  it('does not exist without a strong secret in the environment', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    env.OAUTH_CLIENT_META_MUSE_SECRET = undefined;
    expect((await authorize()).status).toBe(400);
    env.OAUTH_CLIENT_META_MUSE_SECRET = 'short';
    expect((await authorize()).status).toBe(400);
  });

  it('opens only its callback, not its host, or an inherited name, to anyone else', async () => {
    // The callback itself may self-register (Muse's custom connectors do); the rest of its host may not.
    expect(isAllowedRedirectUri(CB)).toBe(true);
    expect(isAllowedRedirectUri('https://agent.meta.ai/other')).toBe(false);
    expect((await authorize({ client_id: 'constructor' })).status).toBe(400);
    expect((await authorize({ client_id: 'someone@example.com' })).status).toBe(400);
  });
});

describe('meta-muse at /oauth/token', () => {
  it('needs its secret, in the body or as Basic', async () => {
    expect((await token(exchange())).status).toBe(401);
    expect((await token({ ...exchange(), client_secret: 'wrong' })).status).toBe(401);
    const post = await token({ ...exchange(), client_id: 'meta-muse', client_secret: SECRET });
    expect(post.body).toMatchObject({ access_token: KEY, scope: 'mcp' });
    const basic = await token(exchange(), {
      authorization: `Basic ${Buffer.from(`meta-muse:${SECRET}`).toString('base64')}`
    });
    expect(basic.status).toBe(200);
  });

  it('refreshes while the key is live, and not after it is revoked', async () => {
    const creds = { client_id: 'meta-muse', client_secret: SECRET };
    const first = await token({ ...exchange(), ...creds });
    const grant = { grant_type: 'refresh_token', refresh_token: first.body.refresh_token };

    expect((await token({ ...grant, ...creds })).body.access_token).toBe(KEY);
    expect((await token({ ...grant, client_id: 'meta-muse' })).status).toBe(401);

    verify.mockResolvedValue({ revoked: true });
    expect((await token({ ...grant, ...creds })).body.error).toBe('invalid_grant');
    verify.mockResolvedValue(null);
    expect((await token({ ...grant, ...creds })).body.error).toBe('invalid_grant');
    expect((await token({ ...grant, ...creds, refresh_token: 'a.b.c' })).body.error).toBe('invalid_grant');
  });

  it('keeps a read-only grant read-only through a refresh', async () => {
    const creds = { client_id: 'meta-muse', client_secret: SECRET };
    const code = mintCode({
      key: KEY,
      userId: '1',
      clientId: 'meta-muse',
      redirectUri: CB,
      codeChallenge: challengeFor(VERIFIER),
      scope: 'mcp:read'
    });
    const first = await token({ ...exchange(), ...creds, code });
    expect(first.body.scope).toBe('mcp:read');
    const again = await token({ grant_type: 'refresh_token', refresh_token: first.body.refresh_token, ...creds });
    expect(again.body.scope).toBe('mcp:read');
  });

  it('leaves self-registered clients as they were', async () => {
    const id = mintClientId({ redirect_uris: [CB], client_name: 'Claude', iat: 1 });
    const r = await token(exchange(id));
    expect(r.status).toBe(200);
    expect(r.body).not.toHaveProperty('refresh_token');
    const forged = mintRefreshToken({ key: KEY, clientId: id });
    expect((await token({ grant_type: 'refresh_token', refresh_token: forged })).body.error).toBe(
      'unauthorized_client'
    );
  });
});
