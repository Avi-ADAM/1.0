/// <reference types="@sveltejs/kit" />

//TODO: push nutifiction, english menifast
import { version } from '$app/env';
import { assets, immutable } from '$app/manifest';
import { signEventInSw, flushPending } from '$lib/crypto/swSign';
import { cosignInSw } from '$lib/crypto/swCosign';
import { createReadCacheHandler, requestKind, PROBE_HEADER } from '$lib/offline/swReadCache';

// The worker's global scope. Typed loosely on purpose: a `lib="webworker"` reference here
// would leak into the whole program and clash with the DOM lib every page uses.
const sw = /** @type {any} */ (self);

// Create a unique cache name for this deployment
const CACHE = `cache-${version}`;

// Manifest paths carry no leading slash; the site is served from the root.
const files = assets.map((a) => `/${a.path}`);

const ASSETS = [
  ...immutable.map((a) => `/${a.path}`), // the app itself
  // everything in `static`, except the pictures only the browser's own install
  // dialog and jump list show ($lib/pwa/registry.js): no page ever asks for them
  ...files.filter((f) => !f.startsWith('/pwa/'))
];
const ASSET_SET = new Set(ASSETS);

// G1b (PLAN_DISTRIBUTED_EXECUTION, track G): the member's own pages and
// `__data.json` are kept per member and per deployment, and handed back when
// the server does not answer — see $lib/offline/swReadCache. Nothing a member
// was shown goes into the shared asset cache any more.
const readCache = createReadCacheHandler({
  version,
  caches,
  fetch: (req) => fetch(req),
  post: (clientId, message) => {
    sw.clients
      .get(clientId)
      .then((c) => c && c.postMessage(message))
      .catch(() => {});
  }
});

sw.addEventListener('install', (event) => {
  // Create a new cache and add all files to it
  async function addFilesToCache() {
    const cache = await caches.open(CACHE);
    // The database of the ledger page ($lib/device) is half a megabyte that most visitors
    // never open: it is kept the first time a page asks for it.
    await cache.addAll(ASSETS.filter((f) => !f.includes('/immutable/workers/')));
  }

  event.waitUntil(addFilesToCache());
});

sw.addEventListener('activate', (event) => {
  // Remove previous cached data from disk
  async function deleteOldCaches() {
    for (const key of await caches.keys()) {
      // This deployment's member cache stays; older ones go below.
      if (key !== CACHE && !key.startsWith('user:' + version + ':')) await caches.delete(key);
    }
    await readCache.onActivate();
  }

  event.waitUntil(deleteOldCaches());
});
// A path on the site resolves against this worker's own origin, so the same
// notification opens the right host in dev, preview and production.
const siteUrl = (u) => {
  try {
    return new URL(u || '/lev', sw.location.origin).href;
  } catch {
    return new URL('/lev', sw.location.origin).href;
  }
};

sw.addEventListener('push', ev => {
  const data = ev.data.json();
  const message = data.message || {};
  const url = siteUrl(message.url);
  // One button per place to answer it (the rikma's vote page, the heart) — the
  // reader picks; a tap on the notification itself opens the first.
  const links = (Array.isArray(message.actions) ? message.actions : [])
    .filter((a) => a && a.action && a.title && a.url)
    .slice(0, 2);
  const urls = Object.fromEntries(links.map((a) => [a.action, siteUrl(a.url)]));
  // A tick made through Telegram / MCP / the assistant: this device co-signs it
  // ($lib/consent/cosign) and the notification says whether it did.
  const cosigned = message.cosign
    ? cosignInSw(message.cosign).catch((e) => ({ ok: false, reason: 'threw:' + (e && e.message) }))
    : Promise.resolve(null);
  ev.waitUntil(cosigned.then((res) =>
    sw.registration.showNotification(message.title, {
      body: res && res.ok && message.bodySigned ? message.bodySigned : message.body,
      icon:
        message.pic ??
        '/brand/icon-coin-192.png',
      data: {
        url,
        urls,
        otherData: message.otherData // מידע נוסף שנרצה לשמור
      },
      actions: links.length
        ? links.map((a) => ({ action: a.action, title: a.title }))
        : [{ action: 'open_url', title: 'Open' }]
    })
  ));
});

sw.addEventListener('notificationclick', function (event) {
  const data = event.notification.data || {};
  const url = (event.action && data.urls && data.urls[event.action]) || data.url || siteUrl('/lev');

  event.notification.close();

  event.waitUntil(
    sw.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      // A tab already on that page: bring it forward.
      const same = clientList.find((c) => c.url === url && 'focus' in c);
      if (same) return same.focus();
      // Otherwise a new one — never by navigating a tab the member is using
      // (a draft there would be lost). This is the global `clients`: a
      // WindowClient has no openWindow, so a tap used to open nothing.
      return sw.clients.openWindow(url);
    })
  );
});

// Consent signing: a single-writer endpoint that signs an event with the
// non-extractable private key kept in the freemates-crypto IDB. UI tabs pass
// MessageChannel ports so the reply is delivered back to the originator.
// The read cache: who is signed in on this device, and "forget everything".
sw.addEventListener('message', (ev) => {
  const data = ev.data;
  if (!data || (data.type !== 'readcache.owner' && data.type !== 'readcache.clear')) return;
  const port = ev.ports && ev.ports[0];
  const sourceId = ev.source && ev.source.id;
  ev.waitUntil(
    readCache
      .onMessage(data, sourceId)
      .then((reply) => {
        if (port) port.postMessage(reply ?? null);
        else if (reply && ev.source) ev.source.postMessage(reply);
      })
      .catch(() => {
        if (port) port.postMessage(null);
      })
  );
});

sw.addEventListener('message', (ev) => {
  const data = ev.data;
  if (!data || data.type !== 'consent.sign') return;
  const port = ev.ports && ev.ports[0];
  ev.waitUntil((async () => {
    try {
      const res = await signEventInSw(data.payload);
      if (port) port.postMessage(res);
      if (res.ok && sw.registration && sw.registration.sync) {
        try { await sw.registration.sync.register('consent-sync'); } catch (e) { void e; }
      }
    } catch (e) {
      if (port) port.postMessage({ ok: false, reason: 'sw_threw: ' + (e && e.message) });
    }
  })());
});

sw.addEventListener('sync', (ev) => {
  if (ev.tag === 'consent-sync') ev.waitUntil(flushPending());
});

// What a navigation gets when the network failed and nothing was cached. It is
// the worker's own page, so it cannot use $t(); two lines cover the default
// locale and everyone else.
function offlinePage() {
  const html =
    '<!doctype html><html><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>1lev1</title></head>' +
    '<body style="font-family:system-ui,sans-serif;text-align:center;padding:3rem 1rem">' +
    '<p dir="rtl">אין חיבור לרשת כרגע.</p>' +
    '<p dir="ltr">You seem to be offline.</p>' +
    '<p><button onclick="location.reload()">↻</button></p>' +
    '</body></html>';
  return new Response(html, {
    status: 503,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

sw.addEventListener('fetch', (event) => {
  const request = event.request;
  // ignore POST requests etc
  if (request.method !== 'GET') return;
  // "is the server back?" — a saved copy would be the wrong answer to that
  if (request.headers.has(PROBE_HEADER)) return;

  const url = new URL(request.url);
  // Another origin (Strapi, Cloudinary, the socket server…) or a non-http
  // scheme (chrome-extension:) is the browser's to fetch: Cache.put rejects a
  // non-http request, and we have nothing to fall back to for it anyway.
  if (url.origin !== sw.location.origin) return;

  // `respondWith` must always get a Response. `cache.match` resolves to
  // `undefined` on a miss, and handing that over is "Failed to convert value to
  // 'Response'" plus a network error for the whole navigation — so every path
  // below ends in the network, the cache, or an explicit fallback.
  async function fromNetwork(cache) {
    const response = await fetch(request);
    // Only the build and `static` go into the shared cache: anything else a
    // same-origin GET returns may be one member's data.
    if (response.status === 200 && cache && ASSET_SET.has(url.pathname)) {
      // Fire-and-forget, but never an unhandled rejection (quota, a body
      // already used, a response the cache will not store).
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  }

  const kind = requestKind(url, request.mode, ASSET_SET);

  // A page or its `__data.json`: the member's own copy (G1b), never the
  // shared cache. A miss on a navigation is the offline page, as before.
  if (kind === 'data' || kind === 'page') {
    event.respondWith(
      readCache
        .onFetch({
          request,
          kind,
          clientId: event.clientId,
          resultingClientId: event.resultingClientId,
          // G1c: the rikma's saved copy is painted first; this keeps the
          // worker alive while it asks the server behind it.
          waitUntil: (p) => event.waitUntil(p)
        })
        .then((res) => res || fetch(request))
        .catch(() => (kind === 'page' ? offlinePage() : Response.error()))
    );
    return;
  }

  async function respond() {
    let cache = null;
    try {
      cache = await caches.open(CACHE);
    } catch {
      // No cache storage (private mode, eviction): plain network.
    }

    // `build`/`files` can always be served from the cache
    if (cache && ASSETS.includes(url.pathname)) {
      const hit = await cache.match(url.pathname).catch(() => undefined);
      if (hit) return hit;
    }

    // for everything else, try the network first, but
    // fall back to the cache if we're offline
    try {
      return await fromNetwork(cache);
    } catch {
      const hit = cache ? await cache.match(request).catch(() => undefined) : undefined;
      if (hit) return hit;
      if (request.mode === 'navigate') return offlinePage();
      return Response.error();
    }
  }

  event.respondWith(respond());
});
