/**
 * ICE servers for a live conversation (docs/inprogress/PLAN_RIKMA_VOICE.md §4).
 *
 * Two browsers usually reach each other directly. Some networks (cellular
 * carriers, offices) do not allow it, and then the encrypted audio has to pass
 * through a relay — TURN. For a file that is a slow download; for a voice it
 * is silence, so the kitchen can ask for a relay where the P2P pilot does not.
 *
 * The relay is Cloudflare's, not this server: no audio reaches our VPS either
 * way. Credentials are minted per member and expire, so what reaches a browser
 * is not a standing key to the account.
 *
 * Env: CF_TURN_KEY_ID + CF_TURN_API_TOKEN (Cloudflare dashboard → Realtime →
 * TURN). Without them, or when Cloudflare does not answer, the P2P pilot's
 * servers are used (`iceServers`): most pairs connect, a few will not.
 */

import { env } from '$env/dynamic/private';
import { iceServers } from './ticket.js';

export type IceServer = { urls: string | string[]; username?: string; credential?: string };

/** Longer than a working day at the kitchen; Cloudflare allows up to 48 hours. */
export const TURN_TTL_S = 12 * 60 * 60;
const TIMEOUT_MS = 3000;

const isServer = (s: any): s is IceServer =>
  !!s &&
  (typeof s.urls === 'string' ||
    (Array.isArray(s.urls) && s.urls.length > 0 && s.urls.every((u: unknown) => typeof u === 'string')));

/** Browsers refuse port 53, and a URL on it only holds the connection up. */
function withoutPort53(s: IceServer): IceServer | null {
  const urls = (Array.isArray(s.urls) ? s.urls : [s.urls]).filter((u) => !/:53(\?|$)/.test(u));
  return urls.length ? { ...s, urls } : null;
}

export async function voiceIceServers(fetchFn: typeof fetch = fetch): Promise<IceServer[]> {
  const keyId = (env.CF_TURN_KEY_ID || '').trim();
  const token = (env.CF_TURN_API_TOKEN || '').trim();
  if (!keyId || !token) return iceServers();
  try {
    const res = await fetchFn(
      `https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(keyId)}/credentials/generate-ice-servers`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ttl: TURN_TTL_S }),
        signal: AbortSignal.timeout(TIMEOUT_MS)
      }
    );
    if (!res.ok) throw new Error(`status ${res.status}`);
    const body = await res.json();
    const list = [body?.iceServers].flat().filter(isServer).map(withoutPort53).filter((s) => s !== null);
    if (!list.length) throw new Error('no servers in the answer');
    return list;
  } catch (e) {
    console.error('[voice] TURN credentials unavailable — direct connections only', e);
    return iceServers();
  }
}
