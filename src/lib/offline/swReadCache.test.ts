import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  createReadCacheHandler,
  dataBodyKeepable,
  dataLoadFailed,
  normalizeOwner,
  ownerFromCacheNames,
  requestKind,
  routeOf,
  userCacheName,
  GUEST
} from './swReadCache';

// ── a CacheStorage in memory, matched by URL like the real one ──────────────
function memoryCaches() {
  const stores = new Map<string, Map<string, Response>>();
  const open = async (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name)!;
    return {
      put: async (req: Request, res: Response) => void m.set(req.url, res),
      match: async (req: Request) => m.get(req.url)?.clone()
    } as unknown as Cache;
  };
  return {
    stores,
    keys: async () => [...stores.keys()],
    open,
    delete: async (n: string) => stores.delete(n),
    has: async (n: string) => stores.has(n),
    match: async () => undefined
  } as unknown as CacheStorage & { stores: Map<string, Map<string, Response>> };
}

const V = 'v1';
const DATA_URL = 'https://1lev1.com/moach/__data.json?x-sveltekit-invalidated=01';
const PAGE_URL = 'https://1lev1.com/moach';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const html = (s: string, status = 200) =>
  new Response(s, { status, headers: { 'content-type': 'text/html' } });

const GOOD = { type: 'data', nodes: [{ type: 'data', data: [{ me: 1 }] }, { type: 'skip' }] };
const LOAD_DOWN = { type: 'data', nodes: [{ type: 'data', data: [] }, { type: 'error', error: { message: 'x' } }] };
const LOAD_404 = { type: 'data', nodes: [{ type: 'error', error: { message: 'nf' }, status: 404 }] };

describe('pure policy', () => {
  const assets = new Set(['/_app/immutable/a.js']);
  it('classifies requests', () => {
    expect(requestKind(new URL('https://x/_app/immutable/a.js'), 'no-cors', assets)).toBe('asset');
    expect(requestKind(new URL(DATA_URL), 'cors', assets)).toBe('data');
    expect(requestKind(new URL('https://x/__data.json'), 'cors', assets)).toBe('data');
    expect(requestKind(new URL(PAGE_URL), 'navigate', assets)).toBe('page');
    expect(requestKind(new URL('https://x/robots.txt'), 'no-cors', assets)).toBe('other');
  });

  it('names the route of a page and of its data', () => {
    expect(routeOf(DATA_URL)).toBe('/moach');
    expect(routeOf(PAGE_URL)).toBe('/moach');
    expect(routeOf('https://1lev1.com/__data.json')).toBe('/');
    expect(routeOf('https://1lev1.com/moach/5/')).toBe('/moach/5');
  });

  it('reads the owner back only from this deployment, and only when it is one', () => {
    expect(ownerFromCacheNames(V, ['cache-v1', userCacheName(V, '9')])).toBe('9');
    expect(ownerFromCacheNames(V, [userCacheName('v0', '9')])).toBeNull();
    expect(ownerFromCacheNames(V, [userCacheName(V, '9'), userCacheName(V, '10')])).toBeNull();
  });

  it('normalizes the owner a page reports', () => {
    expect(normalizeOwner('9')).toBe('9');
    expect(normalizeOwner(9)).toBe('9');
    for (const v of [null, undefined, '', 'undefined', 'a b', '../x']) expect(normalizeOwner(v)).toBe(GUEST);
  });

  it('a failed load is an error node with no status or a 5xx — never a 4xx', () => {
    expect(dataLoadFailed(LOAD_DOWN)).toBe(true);
    expect(dataLoadFailed({ type: 'data', nodes: [{ type: 'error', status: 503 }] })).toBe(true);
    expect(dataLoadFailed(LOAD_404)).toBe(false);
    expect(dataLoadFailed(GOOD)).toBe(false);
    expect(dataLoadFailed({ type: 'redirect', location: '/login' })).toBe(false);
  });

  it('keeps only a body where every node loaded', () => {
    expect(dataBodyKeepable(GOOD)).toBe(true);
    expect(dataBodyKeepable(LOAD_DOWN)).toBe(false);
    expect(dataBodyKeepable(LOAD_404)).toBe(false);
  });
});

describe('createReadCacheHandler', () => {
  let caches: ReturnType<typeof memoryCaches>;
  let posts: Array<[string, unknown]>;
  let net: (req: Request) => Promise<Response>;
  let h: ReturnType<typeof createReadCacheHandler>;

  beforeEach(() => {
    caches = memoryCaches();
    posts = [];
    net = async () => json(GOOD);
    h = createReadCacheHandler({
      version: V,
      caches,
      post: (id, m) => posts.push([id, m]),
      fetch: (r) => net(r),
      now: () => 1_000
    });
  });

  const data = (clientId = 'tab1') => ({ request: new Request(DATA_URL), kind: 'data' as const, clientId });
  const settle = () => new Promise((r) => setTimeout(r, 0));
  const down = () => {
    net = async () => {
      throw new TypeError('Failed to fetch');
    };
  };

  it('stores nothing before the page names its owner', async () => {
    await h.onFetch(data());
    await settle();
    expect(caches.stores.size).toBe(0);
  });

  it('keeps a good __data.json and serves it when the network is gone, telling the tab', async () => {
    await h.onMessage({ type: 'readcache.owner', uid: '9' }, 'tab1');
    await h.onFetch(data());
    await settle();
    expect([...caches.stores.keys()]).toEqual([userCacheName(V, '9')]);

    down();
    const res = await h.onFetch(data());
    expect(await res!.json()).toEqual(GOOD);
    expect(posts).toEqual([['tab1', { type: 'readcache.served', savedAt: 1_000 }]]);

    net = async () => json(GOOD);
    await h.onFetch(data());
    expect(posts.at(-1)).toEqual(['tab1', { type: 'readcache.fresh' }]);
  });

  it('another route answering does not lower the banner of the one on screen', async () => {
    await h.onMessage({ type: 'readcache.owner', uid: '9' });
    await h.onFetch(data());
    await settle();
    down();
    await h.onFetch(data());
    net = async () => json(GOOD);
    await h.onFetch({ request: new Request('https://1lev1.com/lev/__data.json?x-sveltekit-invalidated=01'), kind: 'data', clientId: 'tab1' });
    expect(posts.map(([, m]) => (m as { type: string }).type)).toEqual(['readcache.served']);
    await h.onFetch(data());
    expect(posts.at(-1)).toEqual(['tab1', { type: 'readcache.fresh' }]);
  });

  it('serves the copy when SvelteKit says the load failed (HTTP 200, error node)', async () => {
    await h.onMessage({ type: 'readcache.owner', uid: '9' });
    await h.onFetch(data());
    await settle();
    net = async () => json(LOAD_DOWN);
    expect(await (await h.onFetch(data()))!.json()).toEqual(GOOD);
  });

  it('a 4xx answer is passed on, never covered', async () => {
    await h.onMessage({ type: 'readcache.owner', uid: '9' });
    await h.onFetch(data());
    await settle();
    net = async () => json(LOAD_404);
    expect(await (await h.onFetch(data()))!.json()).toEqual(LOAD_404);
    net = async () => json({ message: 'no' }, 403);
    expect((await h.onFetch(data()))!.status).toBe(403);
  });

  it('a failed load never overwrites the good copy', async () => {
    await h.onMessage({ type: 'readcache.owner', uid: '9' });
    await h.onFetch(data());
    await settle();
    net = async () => json(LOAD_DOWN);
    await h.onFetch(data());
    await settle();
    down();
    expect(await (await h.onFetch(data()))!.json()).toEqual(GOOD);
  });

  it('a miss behaves as before: a thrown fetch still throws, a 5xx comes through', async () => {
    await h.onMessage({ type: 'readcache.owner', uid: '9' });
    down();
    await expect(h.onFetch(data())).rejects.toThrow('Failed to fetch');
    net = async () => html('bad gateway', 502);
    expect((await h.onFetch({ request: new Request(PAGE_URL), kind: 'page' }))!.status).toBe(502);
  });

  it('a page served from the cache learns it on its first message', async () => {
    await h.onMessage({ type: 'readcache.owner', uid: '9' });
    net = async () => html('<p>moach</p>');
    await h.onFetch({ request: new Request(PAGE_URL), kind: 'page', resultingClientId: 'tab2' });
    await settle();
    net = async () => html('down', 503);
    const res = await h.onFetch({ request: new Request(PAGE_URL), kind: 'page', resultingClientId: 'tab3' });
    expect(await res!.text()).toBe('<p>moach</p>');
    expect(posts).toEqual([]);
    expect(await h.onMessage({ type: 'readcache.owner', uid: '9' }, 'tab3')).toEqual({
      type: 'readcache.served',
      savedAt: 1_000
    });
  });

  it('another member, a guest or a sign-out wipes the copy', async () => {
    await h.onMessage({ type: 'readcache.owner', uid: '9' });
    await h.onFetch(data());
    await settle();

    await h.onMessage({ type: 'readcache.owner', uid: '10' });
    expect([...caches.stores.keys()]).toEqual([]);
    down();
    await expect(h.onFetch(data())).rejects.toThrow();

    net = async () => json(GOOD);
    await h.onFetch(data());
    await settle();
    await h.onMessage({ type: 'readcache.clear' });
    expect(caches.stores.size).toBe(0);
    down();
    await expect(h.onFetch(data())).rejects.toThrow();
  });

  it('a restarted worker reads its owner back from the cache names', async () => {
    await h.onMessage({ type: 'readcache.owner', uid: '9' });
    await h.onFetch(data());
    await settle();
    const fresh = createReadCacheHandler({ version: V, caches, post: () => {}, fetch: async () => {
      throw new TypeError('Failed to fetch');
    } });
    expect(await (await fresh.onFetch(data()))!.json()).toEqual(GOOD);
  });

  it('activate drops user caches of older deployments only', async () => {
    await caches.open(userCacheName('v0', '9'));
    await caches.open(userCacheName(V, '9'));
    await caches.open('cache-v1');
    await h.onActivate();
    expect([...caches.stores.keys()].sort()).toEqual(['cache-v1', userCacheName(V, '9')]);
  });

  it('a streamed (non-JSON) data answer is passed on and not kept', async () => {
    await h.onMessage({ type: 'readcache.owner', uid: '9' });
    net = async () => new Response('{"type":"data"', { status: 200, headers: { 'content-type': 'text/sveltekit-data' } });
    await h.onFetch(data());
    await settle();
    expect(caches.stores.get(userCacheName(V, '9'))?.size ?? 0).toBe(0);
  });
});
