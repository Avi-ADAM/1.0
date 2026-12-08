/**
 * The device read cache, service-worker half (PLAN_DISTRIBUTED_EXECUTION, G1b).
 *
 * G1 ($lib/offline/readCache) covers what the browser reads through
 * `sendToSer`. A page whose load runs on the server (`+page.server` /
 * `+layout.server`, e.g. /moach) never passes there: the browser asks for the
 * page itself, or for its `__data.json` on a client-side navigation. This
 * module keeps the last good copy of both and hands it back when the server
 * does not answer.
 *
 * Rules, the same as G1:
 *  - **One owner.** User data lives in a cache named for this deployment and
 *    this member (`user:<version>:<uid>`). A different member — or a sign-out,
 *    or a guest — wipes it before anything else is stored. A worker cannot read
 *    cookies, so the page tells it who is signed in (`readcache.owner`), on
 *    every start. Until it has heard, it stores nothing and serves nothing.
 *  - **Served only when the server is not there**: a thrown fetch, a 5xx, or a
 *    `__data.json` whose load failed with a 5xx (SvelteKit answers those with
 *    HTTP 200 and an `{type:'error'}` node — the status alone hides them).
 *    Never over a 4xx: an access taken away stays taken away.
 *  - **Per deployment.** A cached page names this build's scripts, and a cached
 *    `__data.json` is shaped for this build's routes; an older one could break
 *    the newer client. A new worker drops every older user cache on activate.
 *  - It tells the page when it served a copy (`readcache.served`) and when the
 *    server is answering again (`readcache.fresh`), so the banner can say so.
 *
 * No `$app/*` imports: the service worker loads this file.
 */

export type ReqKind = 'asset' | 'data' | 'page' | 'other';

export const USER_CACHE_PREFIX = 'user:';
export const SAVED_AT_HEADER = 'x-lev-saved-at';
export const GUEST = 'guest';

/** The route a page or its `__data.json` belongs to: `/moach/__data.json?…` → `/moach`. */
export function routeOf(url: string): string {
  const path = new URL(url).pathname.replace(/\/__data\.json$/, '');
  return path.length > 1 ? path.replace(/\/$/, '') : '/';
}

/** What kind of same-origin GET this is. */
export function requestKind(url: URL, mode: string | undefined, assets: ReadonlySet<string>): ReqKind {
  if (assets.has(url.pathname)) return 'asset';
  if (url.pathname.endsWith('/__data.json') || url.pathname === '/__data.json') return 'data';
  if (mode === 'navigate') return 'page';
  return 'other';
}

export function userCacheName(version: string, owner: string): string {
  return `${USER_CACHE_PREFIX}${version}:${owner}`;
}

/** The owner of this deployment's user cache, read back from the cache names (a restarted worker). */
export function ownerFromCacheNames(version: string, names: readonly string[]): string | null {
  const prefix = `${USER_CACHE_PREFIX}${version}:`;
  const mine = names.filter((n) => n.startsWith(prefix));
  return mine.length === 1 ? mine[0].slice(prefix.length) || null : null;
}

/** The owner a page reports: its member id, or the guest marker. */
export function normalizeOwner(uid: unknown): string {
  if (typeof uid !== 'string' && typeof uid !== 'number') return GUEST;
  const s = String(uid).trim();
  return s && s !== 'undefined' && s !== 'null' && /^[A-Za-z0-9_-]{1,64}$/.test(s) ? s : GUEST;
}

type DataNode = { type?: string; status?: number } | null | undefined;

/**
 * Did a `__data.json` body say a load failed because a server was not there?
 * An error node with no status (a thrown fetch, a crash) or a 5xx one. A 4xx
 * node (404, 403, a redirect to login) is a real answer and is not hidden.
 */
export function dataLoadFailed(body: unknown): boolean {
  if (!body || typeof body !== 'object') return false;
  const b = body as { type?: string; nodes?: DataNode[] };
  if (b.type !== 'data' || !Array.isArray(b.nodes)) return false;
  return b.nodes.some((n) => n?.type === 'error' && (n.status == null || n.status >= 500));
}

/** A `__data.json` body worth keeping: data, every node loaded. */
export function dataBodyKeepable(body: unknown): boolean {
  if (!body || typeof body !== 'object') return false;
  const b = body as { type?: string; nodes?: DataNode[] };
  return b.type === 'data' && Array.isArray(b.nodes) && !b.nodes.some((n) => n?.type === 'error');
}

// ── the handler ─────────────────────────────────────────────────────────────

export interface ReadCacheDeps {
  version: string;
  caches: CacheStorage;
  /** Post a message to a window client by id (no-op when it is gone). */
  post: (clientId: string, message: unknown) => void;
  fetch: (req: Request) => Promise<Response>;
  now?: () => number;
}

export type ReadCacheFetch = {
  request: Request;
  kind: 'data' | 'page';
  clientId?: string;
  resultingClientId?: string;
};

export function createReadCacheHandler(deps: ReadCacheDeps) {
  const now = deps.now ?? (() => Date.now());
  /** undefined = not read back yet; null = unknown (store and serve nothing). */
  let owner: string | null | undefined;
  /** Per window client, the routes it was given a cached copy of (banner up). */
  const served = new Map<string, Set<string>>();
  /** A navigation served from the cache whose page has not started yet. */
  const pendingNav = new Map<string, { savedAt: number; route: string }>();

  const markServed = (clientId: string, route: string) => {
    if (!served.has(clientId)) served.set(clientId, new Set());
    served.get(clientId)!.add(route);
  };

  async function currentOwner(): Promise<string | null> {
    if (owner !== undefined) return owner;
    try {
      owner = ownerFromCacheNames(deps.version, await deps.caches.keys());
    } catch {
      owner = null;
    }
    return owner;
  }

  async function dropUserCaches(keep?: string): Promise<void> {
    for (const name of await deps.caches.keys()) {
      if (name.startsWith(USER_CACHE_PREFIX) && name !== keep) await deps.caches.delete(name);
    }
  }

  async function keep(request: Request, response: Response, kind: 'data' | 'page'): Promise<void> {
    const who = await currentOwner();
    if (!who || response.status !== 200) return;
    const type = response.headers.get('content-type') || '';
    let body: ArrayBuffer;
    if (kind === 'data') {
      if (!type.includes('application/json')) return; // streamed data: not kept
      const text = await response.clone().text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        return;
      }
      if (!dataBodyKeepable(parsed)) return;
      body = new TextEncoder().encode(text).buffer as ArrayBuffer;
    } else {
      if (!type.includes('text/html')) return;
      body = await response.clone().arrayBuffer();
    }
    const headers = new Headers(response.headers);
    headers.set(SAVED_AT_HEADER, String(now()));
    const cache = await deps.caches.open(userCacheName(deps.version, who));
    await cache.put(request, new Response(body, { status: 200, statusText: 'OK', headers }));
  }

  async function recall(request: Request): Promise<{ response: Response; savedAt: number } | null> {
    const who = await currentOwner();
    if (!who) return null;
    const names = await deps.caches.keys();
    const name = userCacheName(deps.version, who);
    if (!names.includes(name)) return null;
    const cache = await deps.caches.open(name);
    const hit = await cache.match(request);
    if (!hit) return null;
    const savedAt = Number(hit.headers.get(SAVED_AT_HEADER)) || 0;
    return { response: hit, savedAt };
  }

  function announce(f: ReadCacheFetch, savedAt: number): void {
    const route = routeOf(f.request.url);
    if (f.kind === 'page' && f.resultingClientId) {
      pendingNav.set(f.resultingClientId, { savedAt, route });
    } else if (f.clientId) {
      markServed(f.clientId, route);
      deps.post(f.clientId, { type: 'readcache.served', savedAt });
    }
  }

  /**
   * The server answered a route this tab was shown a copy of: the banner can
   * go. Only that route — a preload of some other page answering says nothing
   * about the one on screen.
   */
  function announceFresh(f: ReadCacheFetch): void {
    if (f.kind !== 'data' || !f.clientId) return;
    const routes = served.get(f.clientId);
    if (!routes || !routes.delete(routeOf(f.request.url))) return;
    if (routes.size === 0) {
      served.delete(f.clientId);
      deps.post(f.clientId, { type: 'readcache.fresh' });
    }
  }

  /** Network first; the owner's copy when the server is not there. Null = nothing to offer. */
  async function onFetch(f: ReadCacheFetch): Promise<Response | null> {
    let response: Response;
    try {
      response = await deps.fetch(f.request);
    } catch (err) {
      const hit = await recall(f.request).catch(() => null);
      if (hit) {
        announce(f, hit.savedAt);
        return hit.response;
      }
      throw err;
    }

    let failed = response.status >= 500;
    if (!failed && f.kind === 'data' && response.status === 200) {
      const type = response.headers.get('content-type') || '';
      if (type.includes('application/json')) {
        try {
          failed = dataLoadFailed(JSON.parse(await response.clone().text()));
        } catch {
          // not JSON after all — pass it on as it came
        }
      }
    }

    if (failed) {
      const hit = await recall(f.request).catch(() => null);
      if (hit) {
        announce(f, hit.savedAt);
        return hit.response;
      }
      return response;
    }

    keep(f.request, response, f.kind).catch(() => {});
    announceFresh(f);
    return response;
  }

  /**
   * A message from a page. Returns the reply for that page, if any (a page
   * whose navigation was served from the cache learns it here — its own
   * first message is the earliest moment it can hear anything).
   */
  async function onMessage(data: unknown, sourceId?: string): Promise<unknown> {
    const msg = (data ?? {}) as { type?: string; uid?: unknown };
    if (msg.type === 'readcache.clear') {
      owner = null;
      served.clear();
      pendingNav.clear();
      await dropUserCaches();
      return { type: 'readcache.cleared' };
    }
    if (msg.type !== 'readcache.owner') return undefined;

    const next = normalizeOwner(msg.uid);
    const was = await currentOwner();
    if (was !== next) {
      await dropUserCaches(userCacheName(deps.version, next));
      // A copy made for someone else is never announced to the new owner.
      pendingNav.clear();
      served.clear();
    }
    owner = next;

    if (sourceId && pendingNav.has(sourceId)) {
      const { savedAt, route } = pendingNav.get(sourceId)!;
      pendingNav.delete(sourceId);
      markServed(sourceId, route);
      return { type: 'readcache.served', savedAt };
    }
    return undefined;
  }

  /** On activate: every user cache of an older deployment goes. */
  async function onActivate(): Promise<void> {
    const prefix = `${USER_CACHE_PREFIX}${deps.version}:`;
    for (const name of await deps.caches.keys()) {
      if (name.startsWith(USER_CACHE_PREFIX) && !name.startsWith(prefix)) await deps.caches.delete(name);
    }
  }

  return { onFetch, onMessage, onActivate };
}
