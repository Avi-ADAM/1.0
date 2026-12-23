/**
 * The page side of the service worker's read cache (G1b, $lib/offline/swReadCache).
 *
 * A worker cannot read cookies, so the page tells it who is signed in — on
 * start, when a new worker takes over, and before every navigation (a sign-in
 * that moves on with `goto` changes the member without a reload, and the next
 * navigation's `__data.json` must not land in the previous owner's cache).
 * The owner is the same `id` cookie the G1 cache keys on (`currentUid`), so the
 * two halves always agree on who the device belongs to.
 *
 * And it listens: the worker says when it handed this tab a saved copy, and
 * when the server is answering again — the banner reads `servedFromCache`.
 * Until then the page asks for itself again, past the worker (`askPageAgain`).
 * On entering a rikma the worker paints the saved copy first (G1c) and asks
 * the server behind it; when the answer differs it says `readcache.updated`
 * with the layout's dependency key, and the page re-runs that load alone.
 */

import { currentUid, serverAnswered, showingCopy, type AskedAgain } from './readCache';
import { PROBE_HEADER, dataLoadFailed } from './swReadCache';

/** The key of a copy that was a page, not a qid. */
export const SW_PAGE = 'page';

function controller(): ServiceWorker | null {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  return navigator.serviceWorker.controller;
}

/** Tell the worker who is signed in on this device now. */
export function tellSwOwner(): void {
  try {
    controller()?.postMessage({ type: 'readcache.owner', uid: currentUid() });
  } catch {
    // no worker, or it is being replaced — the next start tells it
  }
}

/** Ask the worker to forget every member copy (sign-out). Resolves when it has, or after 1s. */
export function clearSwReadCache(): Promise<void> {
  const c = controller();
  if (!c) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, 1000);
    try {
      const ch = new MessageChannel();
      ch.port1.onmessage = () => {
        clearTimeout(timer);
        resolve();
      };
      c.postMessage({ type: 'readcache.clear' }, [ch.port2]);
    } catch {
      clearTimeout(timer);
      resolve();
    }
  });
}

/** What a message from the worker means: a page copy saved then, the server's answer (null), or neither. */
export function pageCopyFromSwMessage(data: unknown): number | null | undefined {
  const m = (data ?? {}) as { type?: string; savedAt?: unknown };
  if (m.type === 'readcache.served' && typeof m.savedAt === 'number' && m.savedAt > 0) return m.savedAt;
  if (m.type === 'readcache.fresh') return null;
  return undefined;
}

/** Would the page on screen load now? Its data, asked past the worker and its copies. */
export async function askPageAgain(): Promise<AskedAgain> {
  const { pathname, search } = window.location;
  const res = await fetch(`${pathname.replace(/\/$/, '')}/__data.json${search}`, {
    headers: { [PROBE_HEADER]: '1' }
  });
  if (res.status >= 500) return 'down';
  // A streamed answer is one JSON per line, and the first says how the loads went.
  const [first] = (await res.text()).split('\n');
  return dataLoadFailed(JSON.parse(first)) ? 'down' : 'new';
}

/** The dependency key a `readcache.updated` asks the page to re-run, if any. Pure, for the test. */
export function updatedKeyFromSwMessage(data: unknown): string | null {
  const m = (data ?? {}) as { type?: string; key?: unknown };
  if (m.type !== 'readcache.updated' || typeof m.key !== 'string') return null;
  // only the keys the worker paints first — never an arbitrary invalidate
  return /^app:moach:\d+$/.test(m.key) ? m.key : null;
}

/** Wire it up once, from the root layout. Returns the teardown. */
export function startSwReadCache(onUpdated?: (key: string) => void): () => void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return () => {};
  const sw = navigator.serviceWorker;
  const onMessage = (ev: MessageEvent) => {
    const savedAt = pageCopyFromSwMessage(ev.data);
    if (savedAt === null) serverAnswered(SW_PAGE);
    else if (savedAt !== undefined) showingCopy(SW_PAGE, { savedAt, askAgain: askPageAgain });
    const key = updatedKeyFromSwMessage(ev.data);
    if (key) onUpdated?.(key);
  };
  sw.addEventListener('message', onMessage);
  sw.addEventListener('controllerchange', tellSwOwner);
  // addEventListener alone leaves the client message queue closed until the
  // document finishes loading; the "served from cache" reply may come first.
  sw.startMessages?.();
  tellSwOwner();
  return () => {
    sw.removeEventListener('message', onMessage);
    sw.removeEventListener('controllerchange', tellSwOwner);
  };
}
