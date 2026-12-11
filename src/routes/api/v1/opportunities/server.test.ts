/**
 * `/api/v1/opportunities` — the REST door for a member's own agent.
 * What it guards: whose box (always the key owner's), which keys may knock,
 * and that the door's answers reach the caller as statuses it can act on.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  verifyApiKeyDetailed: vi.fn(),
  touchLastUsed: vi.fn(),
  exec: vi.fn()
}));

vi.mock('$lib/server/apiKeys', () => ({
  verifyApiKeyDetailed: mocks.verifyApiKeyDetailed,
  touchLastUsed: mocks.touchLastUsed
}));
vi.mock('$lib/server/opportunities/strapi', () => ({ strapiExec: () => mocks.exec }));

const { POST, GET } = await import('./+server');
const { resetRateLimits } = await import('$lib/server/apiPublic/http.js');
const { resetReadiness } = await import('$lib/server/opportunities/ingest');

const agentKey = (over: Record<string, unknown> = {}) => ({
  user: { id: '9' },
  keyId: '3',
  project: null,
  scopes: ['opportunities:read', 'opportunities:write'],
  revoked: false,
  ...over
});

function req(method: string, body?: unknown, auth = 'Bearer 1lev1_x') {
  return new Request('https://www.1lev1.com/api/v1/opportunities?limit=5', {
    method,
    headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: auth } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
}
const call = (h: any, r: Request) => h({ request: r, url: new URL(r.url), fetch: vi.fn() } as any);

/** A deployed, empty collection that remembers what was created. */
function deployed() {
  const created: any[] = [];
  mocks.exec.mockImplementation(async (qid: string, v: any) => {
    if (qid === 'opportunitiesSchema') return { data: { opportunities: { data: [] } } };
    if (qid === 'opportunityCountSince') return { data: { opportunities: { meta: { pagination: { total: 0 } } } } };
    if (qid === 'opportunityByKeys') return { data: { opportunities: { data: [] } } };
    if (qid === 'opportunityCreate') {
      created.push(v.data);
      return { data: { createOpportunity: { data: { id: String(created.length) } } } };
    }
    if (qid === 'myOpportunities') return { data: { opportunities: { data: [{ id: '1', attributes: { title: 'A' } }] } } };
    throw new Error(qid);
  });
  return created;
}

beforeEach(() => {
  vi.clearAllMocks();
  resetRateLimits();
  resetReadiness();
});

describe('POST /api/v1/opportunities', () => {
  it('files into the key owner\'s box, whatever the body claims', async () => {
    mocks.verifyApiKeyDetailed.mockResolvedValue(agentKey());
    const created = deployed();
    const res = await call(POST, req('POST', { opportunities: [{ title: 'Need a dev', importedBy: '1' }], agentName: 'Stav' }));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.data.created).toBe(1);
    expect(created[0]).toMatchObject({ importedBy: '9', source: 'webhook', agentName: 'Stav', visibility: 'private' });
  });

  it('accepts a single object as the body', async () => {
    mocks.verifyApiKeyDetailed.mockResolvedValue(agentKey());
    deployed();
    const res = await call(POST, req('POST', { title: 'Just one' }));
    expect(res.status).toBe(201);
  });

  it('refuses without a key, with a rikma key, and with a read-only key', async () => {
    expect((await call(POST, req('POST', { title: 'x' }, ''))).status).toBe(401);
    mocks.verifyApiKeyDetailed.mockResolvedValue(agentKey({ project: { id: '89' } }));
    expect((await call(POST, req('POST', { title: 'x' }))).status).toBe(403);
    mocks.verifyApiKeyDetailed.mockResolvedValue(agentKey({ scopes: ['opportunities:read'] }));
    expect((await call(POST, req('POST', { title: 'x' }))).status).toBe(403);
    expect(mocks.exec).not.toHaveBeenCalled();
  });

  it('says 503 with Retry-After while the backend update is not deployed', async () => {
    mocks.verifyApiKeyDetailed.mockResolvedValue(agentKey());
    mocks.exec.mockRejectedValue(new Error('Cannot query field "opportunities"'));
    const res = await call(POST, req('POST', { title: 'x' }));
    expect(res.status).toBe(503);
    expect(res.headers.get('Retry-After')).toBeTruthy();
    expect((await res.json()).error.code).toBe('OPPORTUNITIES_NOT_READY');
  });

  it('answers 400 for a body that is not JSON', async () => {
    mocks.verifyApiKeyDetailed.mockResolvedValue(agentKey());
    const r = new Request('https://www.1lev1.com/api/v1/opportunities', {
      method: 'POST',
      headers: { Authorization: 'Bearer k' },
      body: 'not json'
    });
    expect((await call(POST, r)).status).toBe(400);
  });
});

describe('GET /api/v1/opportunities', () => {
  it('lists the key owner\'s box', async () => {
    mocks.verifyApiKeyDetailed.mockResolvedValue(agentKey());
    deployed();
    const res = await call(GET, req('GET'));
    expect(res.status).toBe(200);
    expect((await res.json()).data[0].title).toBe('A');
    expect(mocks.exec).toHaveBeenCalledWith('myOpportunities', expect.objectContaining({ uid: '9', limit: 5 }));
  });
});
