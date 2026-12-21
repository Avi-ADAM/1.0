import { generateKeyPairSync } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  executeAction: vi.fn(),
  verifyApiKeyDetailed: vi.fn(),
  touchLastUsed: vi.fn(),
  run: vi.fn(),
  toolset: vi.fn(),
  frameKey: vi.fn()
}));

vi.mock('$env/dynamic/private', () => ({ env: { ADMINMONTHER: 'test-admin' } }));
vi.mock('$lib/server/actions/index.js', () => ({
  strapiClient: { execute: mocks.run },
  actionService: { executeAction: mocks.executeAction }
}));
const apiKeys = {
  verifyApiKeyDetailed: mocks.verifyApiKeyDetailed,
  touchLastUsed: mocks.touchLastUsed,
  assertScope: (key: any, scope: string) => key.scopes.includes(scope)
};
vi.mock('$lib/server/apiKeys.js', () => apiKeys);
vi.mock('$lib/server/apiKeys', () => apiKeys);
vi.mock('$lib/server/plugins/installs', () => ({ readToolset: mocks.toolset }));
vi.mock('$lib/server/plugins/frameKey', () => ({ frameKey: mocks.frameKey }));

const { loadFrameKey, mintFrameToken } = await import('$lib/server/plugins/frameToken');
const { decisionsPreflight, handleDecisionGet, handleDecisionList, handleDecisionPost } = await import('./decisionsApi');
const { resetRateLimits } = await import('./http.js');

const signing = loadFrameKey(generateKeyPairSync('ed25519').privateKey.export({ type: 'pkcs8', format: 'pem' }) as string)!;
const PAGE = 'https://shop.example.com';
const frame = (over: Record<string, string> = {}) => mintFrameToken({ rikma: '57', sub: '9', tool: 'c-shop', aud: PAGE, ...over }, signing).token;

const key = (scopes: string[], project = '57') => ({
  user: { id: '9' },
  keyId: '3',
  name: 'Shop server',
  project: { id: project },
  scopes,
  revoked: false,
  allowedOrigins: [],
  lastUsedAt: null
});

const asked = (ref: string, over: object = {}) => ({
  id: '801',
  attributes: {
    kind: 'question',
    archived: false,
    createdAt: '2026-12-21T10:00:00Z',
    questionRef: ref,
    question: {
      title: 'Raise the price',
      fields: [{ key: 'price', label: 'Price', type: 'number' }],
      answer: { go: true, values: { price: 40 } },
      source: { kind: 'site', key: 'site', name: 'Shop server' }
    },
    projects: { data: [{ id: '57' }] },
    vots: [{ what: true, order: 0, users_permissions_user: { data: { id: '9' } } }],
    timegrama: { data: { id: '1', attributes: { date: '2026-12-25T10:00:00Z', done: false } } },
    ...over
  }
});

const call = async (handle: (a: any) => Promise<Response>, o: { auth?: string; origin?: string; body?: unknown; url?: string; externalId?: string } = {}) => {
  const headers: Record<string, string> = {};
  if (o.auth) headers.Authorization = `Bearer ${o.auth}`;
  if (o.origin) headers.Origin = o.origin;
  const request = {
    headers: new Headers(headers),
    url: `https://www.1lev1.com/api/v1/r/57/decisions${o.url ?? ''}`,
    text: async () => (typeof o.body === 'string' ? o.body : JSON.stringify(o.body))
  };
  const res = await handle({ request, projectId: '57', externalId: o.externalId });
  return { status: res.status, body: await res.json(), headers: res.headers };
};

beforeEach(() => {
  vi.clearAllMocks();
  resetRateLimits();
  mocks.frameKey.mockReturnValue(signing);
  mocks.verifyApiKeyDetailed.mockResolvedValue(key(['decisions:create', 'decisions:read']));
  mocks.executeAction.mockResolvedValue({ success: true, data: { created: true, decision: { decisionId: '801' } } });
  mocks.toolset.mockResolvedValue({ off: [], custom: [{ kind: 'custom', key: 'c-shop', name: 'Shop', page: `${PAGE}/rikma`, on: true }] });
  mocks.run.mockImplementation(async (qid: string, vars: any) => {
    if (qid === 'pluginRikmaRead') return { data: { project: { data: { attributes: { user_1s: { data: [{ id: '9' }, { id: '10' }] }, restime: 'feh' } } } } };
    if (qid === 'questionFind') return { data: { decisions: { data: vars.ref === 'site:price-1' ? [asked(vars.ref)] : [] } } };
    if (qid === 'questionsOfAsker') return { data: { decisions: { data: [asked(`${vars.prefix}price-1`)], meta: { pagination: { total: 1 } } } } };
    throw new Error(`unexpected ${qid}`);
  });
});

const listed = () => mocks.run.mock.calls.find(([qid]) => qid === 'questionsOfAsker')?.[1];

const BODY = { externalId: 'price-1', title: 'Raise the price', fields: [{ key: 'price', label: 'Price', type: 'number', value: 40 }] };

describe('a site’s server', () => {
  it('asks the rikma, in the key’s name, and is told when it already had', async () => {
    const first = await call(handleDecisionPost, { auth: 'k', body: BODY });
    expect(first).toMatchObject({ status: 201, body: { created: true, decision: { decisionId: '801' } } });
    expect(mocks.executeAction).toHaveBeenCalledWith(
      'askRikma',
      { projectId: '57', externalId: 'price-1', question: { title: BODY.title, fields: BODY.fields }, again: false, askedBy: 'Shop server' },
      expect.objectContaining({ userId: '9' })
    );
    mocks.executeAction.mockResolvedValue({ success: true, data: { created: false, decision: {} } });
    expect((await call(handleDecisionPost, { auth: 'k', body: BODY })).status).toBe(200);
    expect(mocks.touchLastUsed).toHaveBeenCalledTimes(2);
  });

  it('is refused from a page, for another rikma, without the scope, or with no key', async () => {
    expect(await call(handleDecisionPost, { auth: 'k', origin: PAGE, body: BODY })).toMatchObject({ status: 403, body: { error: { code: 'SERVER_ONLY' } } });
    mocks.verifyApiKeyDetailed.mockResolvedValue(key(['decisions:create'], '58'));
    expect(await call(handleDecisionPost, { auth: 'k', body: BODY })).toMatchObject({ status: 403, body: { error: { code: 'RIKMA_MISMATCH' } } });
    mocks.verifyApiKeyDetailed.mockResolvedValue(key(['tasks:create']));
    expect(await call(handleDecisionPost, { auth: 'k', body: BODY })).toMatchObject({ status: 403, body: { error: { code: 'FORBIDDEN' } } });
    expect(await call(handleDecisionPost, { body: BODY })).toMatchObject({ status: 401, body: { error: { code: 'UNAUTHORIZED' } } });
    expect(mocks.executeAction).not.toHaveBeenCalled();
  });

  it('is told what is wrong with what it sent', async () => {
    expect((await call(handleDecisionPost, { auth: 'k', body: '{' })).status).toBe(400);
    expect((await call(handleDecisionPost, { auth: 'k', body: [] })).status).toBe(400);
    expect((await call(handleDecisionPost, { auth: 'k', body: { title: 'x'.repeat(70_000) } })).status).toBe(413);
    mocks.executeAction.mockResolvedValue({ success: false, error: { code: 'VALIDATION_FAILED', message: 'no title', details: { field: 'title' } } });
    expect(await call(handleDecisionPost, { auth: 'k', body: {} })).toMatchObject({ status: 400, body: { error: { message: 'no title', details: { field: 'title' } } } });
  });

  it('reads where a vote stands', async () => {
    expect(await call(handleDecisionGet, { auth: 'k', externalId: 'price-1' })).toMatchObject({
      status: 200,
      body: { decision: { externalId: 'price-1', status: 'open', values: { price: 40 }, votes: { yes: 1, members: 2 }, deadline: '2026-12-25T10:00:00Z' } }
    });
    expect((await call(handleDecisionGet, { auth: 'k', externalId: 'other' })).status).toBe(404);
    expect(await call(handleDecisionList, { auth: 'k' })).toMatchObject({ status: 200, body: { total: 1, next: null, decisions: [{ externalId: 'price-1' }] } });
    expect(listed()).toMatchObject({ pid: '57', prefix: 'site:', start: 0 });
  });
});

describe('a tool of the rikma, from its frame', () => {
  it('asks and reads with its frame token, and only its own', async () => {
    const res = await call(handleDecisionPost, { auth: frame(), origin: PAGE, body: BODY });
    expect(res.status).toBe(201);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe(PAGE);
    expect(mocks.executeAction).toHaveBeenCalledWith('askRikma', expect.objectContaining({ pluginKey: 'c-shop', aud: PAGE }), expect.objectContaining({ userId: '9' }));
    await call(handleDecisionList, { auth: frame(), origin: PAGE });
    expect(listed()).toMatchObject({ prefix: 'c-shop:' });
    expect(mocks.verifyApiKeyDetailed).not.toHaveBeenCalled();
  });

  it('is refused from another page, for another rikma, once it is off, or once its member left', async () => {
    expect((await call(handleDecisionList, { auth: frame(), origin: 'https://evil.example' })).status).toBe(401);
    expect((await call(handleDecisionList, { auth: frame() })).status).toBe(401);
    expect((await call(handleDecisionList, { auth: frame({ rikma: '58' }), origin: PAGE })).status).toBe(403);
    expect((await call(handleDecisionList, { auth: frame({ sub: '77' }), origin: PAGE })).status).toBe(403);
    mocks.toolset.mockResolvedValue({ off: [], custom: [{ kind: 'custom', key: 'c-shop', page: PAGE, on: false }] });
    expect((await call(handleDecisionList, { auth: frame(), origin: PAGE })).status).toBe(403);
  });

  it('may be called from its page', () => {
    const res = decisionsPreflight({ headers: new Headers({ Origin: PAGE }) } as Request);
    expect(res.status).toBe(204);
    expect(res.headers.get('Access-Control-Allow-Headers')).toContain('Authorization');
  });
});
