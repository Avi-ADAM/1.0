import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  createReadCacheHandler,
  dataBodyKeepable,
  dataLoadFailed,
  normalizeOwner,
  ownerFromCacheNames,
  requestKind,
  routeOf,
  swrRouteOf,
  parseMask,
  isNavigationMask,
  subsetBody,
  SWR_MAX_AGE_MS,
  userCacheName,
  GUEST
} from './swReadCache';
import { moachBaseKey } from '$lib/stores/moachRealtime.js';

// ── a CacheStorage in memory, matched by URL like the real one ──────────────
function memoryCaches() {
  const stores = new Map<string, Map<string, Response>>();
  const open = async (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name)!;
    return {
      put: async (req: Request, res: Response) => void m.set(req.url, res),
      match: async (req: Request) => m.get(req.url)?.clone(),
      delete: async (req: Request) => m.delete(req.url)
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

// ── G1c: stale-then-refresh on entering a rikma ─────────────────────────────

describe('G1c pure', () => {
  it('only the rikma frame and its main tab, with the moach layout key', () => {
    expect(swrRouteOf('/moach/50')).toEqual({ scope: '/moach/50', key: moachBaseKey('50'), shared: 3 });
    expect(swrRouteOf('/moach/50/main')?.scope).toBe('/moach/50');
    for (const r of ['/moach/50/votes', '/moach/50/split', '/moach', '/lev', '/moach/x']) expect(swrRouteOf(r)).toBeNull();
  });

  it('reads the mask; a navigation re-runs the root layout', () => {
    expect(parseMask('https://x/a/__data.json?x-sveltekit-invalidated=1110')).toEqual([true, true, true, false]);
    expect(parseMask('https://x/a/__data.json')).toBeNull();
    expect(isNavigationMask([true, true, true, false])).toBe(true);
    expect(isNavigationMask([false, false, true])).toBe(false);
    expect(isNavigationMask(null)).toBe(true);
  });

  it('answers a re-run only from shared, loaded nodes', () => {
    const nodes = [{ type: 'data', data: [0] }, { type: 'data', data: [1] }, { type: 'data', data: [2] }, { type: 'data', data: [3] }];
    expect(subsetBody(nodes, [false, false, true], 3)).toEqual({
      type: 'data',
      nodes: [{ type: 'skip' }, { type: 'skip' }, nodes[2]]
    });
    expect(subsetBody(nodes, [false, false, true, true], 3)).toBeNull(); // the page node is not shared
    expect(subsetBody([{ type: 'data' }, { type: 'data' }, { type: 'error', status: 403 }], [false, false, true], 3)).toBeNull();
    expect(subsetBody(nodes, [false, false, false], 3)).toBeNull();
  });
});

describe('G1c handler', () => {
  const ENTER = 'https://1lev1.com/moach/50/__data.json?x-sveltekit-invalidated=1110';
  const RERUN = 'https://1lev1.com/moach/50/main/__data.json?x-sveltekit-invalidated=0010';
  const OLD = { type: 'data', nodes: [{ type: 'data', data: ['root'] }, { type: 'data', data: ['reg'] }, { type: 'data', data: ['old'] }, { type: 'skip' }] };
  const NEW = { type: 'data', nodes: [{ type: 'data', data: ['root'] }, { type: 'data', data: ['reg'] }, { type: 'data', data: ['new'] }, { type: 'skip' }] };

  let caches: ReturnType<typeof memoryCaches>;
  let posts: Array<[string, unknown]>;
  let calls: string[];
  let answer: () => Promise<Response>;
  let clock: number;
  let h: ReturnType<typeof createReadCacheHandler>;
  let bg: Promise<unknown>[];

  beforeEach(async () => {
    caches = memoryCaches();
    posts = [];
    calls = [];
    bg = [];
    clock = 1_000;
    answer = async () => json(OLD);
    h = createReadCacheHandler({
      version: V,
      caches,
      post: (id, m) => posts.push([id, m]),
      fetch: (r) => {
        calls.push(r.url);
        return answer();
      },
      now: () => clock
    });
    await h.onMessage({ type: 'readcache.owner', uid: '9' });
    // a first visit: network, kept
    await h.onFetch({ request: new Request(ENTER), kind: 'data', clientId: 'tab' });
    await new Promise((r) => setTimeout(r, 0));
    calls = [];
  });

  const enter = () =>
    h.onFetch({ request: new Request(ENTER), kind: 'data', clientId: 'tab', waitUntil: (p) => bg.push(p) });

  it('paints the copy at once, asks the server behind it, and says nothing when unchanged', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    answer = async () => {
      await gate;
      return json(OLD);
    };
    const res = await enter(); // returns before the server answers
    expect(await res!.json()).toEqual(OLD);
    release();
    await Promise.all(bg);
    expect(calls).toEqual([ENTER]);
    expect(posts).toEqual([]);
  });

  it('a changed answer: kept, the page told, and its re-run answered without the server', async () => {
    answer = async () => json(NEW);
    expect(await (await enter())!.json()).toEqual(OLD);
    await Promise.all(bg);
    expect(posts).toEqual([['tab', { type: 'readcache.updated', key: moachBaseKey('50') }]]);

    calls = [];
    const rerun = await h.onFetch({ request: new Request(RERUN), kind: 'data', clientId: 'tab' });
    expect(await rerun!.json()).toEqual({ type: 'data', nodes: [{ type: 'skip' }, { type: 'skip' }, NEW.nodes[2], { type: 'skip' }] });
    expect(calls).toEqual([]);

    // once only: the next re-run (a realtime change) asks the server
    await h.onFetch({ request: new Request(RERUN), kind: 'data', clientId: 'tab' });
    expect(calls).toEqual([RERUN]);

    // and the next entry paints the new copy
    calls = [];
    expect(await (await enter())!.json()).toEqual(NEW);
  });

  it('a realtime re-run with nothing revalidated goes to the network first', async () => {
    answer = async () => json(NEW);
    await h.onFetch({ request: new Request(RERUN), kind: 'data', clientId: 'tab' });
    expect(calls).toEqual([RERUN]);
  });

  it('a revalidation older than its window is not used', async () => {
    answer = async () => json(NEW);
    await enter();
    await Promise.all(bg);
    clock += 60_000;
    calls = [];
    await h.onFetch({ request: new Request(RERUN), kind: 'data', clientId: 'tab' });
    expect(calls).toEqual([RERUN]);
  });

  it('server down behind the copy: the banner, and no update', async () => {
    answer = async () => {
      throw new TypeError('Failed to fetch');
    };
    await enter();
    await Promise.all(bg);
    expect(posts).toEqual([['tab', { type: 'readcache.served', savedAt: 1_000 }]]);
  });

  it('removed from the rikma: the copy is forgotten and the page re-runs into the refusal', async () => {
    answer = async () => json({ type: 'data', nodes: [{ type: 'data' }, { type: 'data' }, { type: 'error', status: 403 }] });
    await enter();
    await Promise.all(bg);
    expect(posts.at(-1)).toEqual(['tab', { type: 'readcache.updated', key: moachBaseKey('50') }]);
    calls = [];
    await h.onFetch({ request: new Request(RERUN), kind: 'data', clientId: 'tab' });
    expect(calls).toEqual([RERUN]); // the error node cannot be served from memory
    calls = [];
    await enter();
    expect(calls).toEqual([ENTER]); // no copy left to paint first
  });

  it('a copy older than the paint-first age is not painted', async () => {
    clock += SWR_MAX_AGE_MS + 1;
    await enter();
    expect(calls).toEqual([ENTER]);
  });

  it('a vote tab is never painted first', async () => {
    const VOTES = 'https://1lev1.com/moach/50/votes/__data.json?x-sveltekit-invalidated=1111';
    await h.onFetch({ request: new Request(VOTES), kind: 'data', clientId: 'tab' });
    await new Promise((r) => setTimeout(r, 0));
    calls = [];
    await h.onFetch({ request: new Request(VOTES), kind: 'data', clientId: 'tab' });
    expect(calls).toEqual([VOTES]);
  });
});
