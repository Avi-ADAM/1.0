/**
 * Ask the server for a rikma's newest bundle and keep it (G2). Called from the
 * rikma layout once it loaded — in the background, never in a page's way.
 */

import { BUNDLE_REFRESH_MS } from './rikmaBundle';
import { loadBundle, offerBundle, rememberKeys } from './bundleStore';

/** pid → when this tab last asked, so a 404/503 is not retried on every navigation. */
const lastAsked = new Map<string, number>();
/** Set once the server says bundles are off here; nothing is asked again this session. */
let off = false;

export function __resetRefreshForTests(): void {
  lastAsked.clear();
  off = false;
}

export type RefreshOutcome = 'fresh-enough' | 'taken' | 'kept' | 'off' | 'failed' | 'throttled';

export async function refreshBundle(
  projectId: string,
  opts: { fetch?: typeof fetch; now?: number; force?: boolean } = {}
): Promise<RefreshOutcome> {
  const pid = String(projectId);
  const now = opts.now ?? Date.now();
  if (off) return 'off';
  if (!opts.force) {
    const asked = lastAsked.get(pid);
    if (asked && now - asked < BUNDLE_REFRESH_MS) return 'throttled';
    const held = await loadBundle(pid);
    if (held && now - held.issuedAt < BUNDLE_REFRESH_MS) return 'fresh-enough';
  }
  lastAsked.set(pid, now);
  try {
    const res = await (opts.fetch ?? fetch)(`/api/v1/rikma/${encodeURIComponent(pid)}/bundle`, {
      headers: { accept: 'application/json' }
    });
    if (res.status === 404 && res.headers.get('x-rikma-bundle') === 'off') {
      off = true;
      return 'off';
    }
    if (!res.ok) return 'failed';
    const body = await res.json();
    // The keys come from the server itself — the only place a key is ever learned.
    await rememberKeys(body?.keys);
    const r = await offerBundle(pid, body?.bundle);
    return r.taken ? 'taken' : r.held ? 'kept' : 'failed';
  } catch {
    return 'failed';
  }
}
