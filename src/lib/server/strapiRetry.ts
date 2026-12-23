/**
 * Another try for a read whose connection to Strapi was dropped.
 *
 * nginx keeps its connections to Strapi open to use them again; Strapi closes a
 * connection that was idle for five seconds. A request that lands on one just
 * then is reset, and nginx does not repeat a POST, which is what every GraphQL
 * read is. The member saw a 500 and a refresh fixed it. A busy Strapi closes
 * late and several at once, so the second try may meet another: hence two.
 *
 * Reads only. A write may have gone through before the connection dropped, so it
 * is never sent twice: anything that mentions `mutation` is left alone.
 */
import { log } from '$lib/server/log.js';

type Fetch = typeof globalThis.fetch;

/** nginx's answer when Strapi dropped the connection, or when none could take it. */
const DROPPED = new Set([502, 503]);
/** The same failure when nothing stands between us and Strapi. */
const DROPPED_CODES = new Set(['ECONNRESET', 'ECONNREFUSED', 'EPIPE', 'UND_ERR_SOCKET']);
/** Before the second try, and before the third. */
const WAITS_MS = [60, 300];

const codeOf = (e: unknown) => (e as { cause?: { code?: string } })?.cause?.code ?? (e as { code?: string })?.code ?? '';

/** Wraps the server's `fetch`. Only addresses on `origins` (Strapi's) are looked at. */
export function withReadRetry(inner: Fetch, origins: string[]): Fetch {
  const strapi = new Set(origins);

  /** By address and method alone, so an upload passes through without being copied. */
  const maybeRead = (url: string, method: string) => {
    try {
      const { origin, pathname } = new URL(url);
      return strapi.has(origin) && (method === 'GET' || (method === 'POST' && pathname.endsWith('/graphql')));
    } catch {
      return false;
    }
  };

  return async (input, init) => {
    // SvelteKit's own `fetch` (loads, actions) hands over a Request, the rest an address.
    const req = input instanceof Request ? input : null;
    const url = req ? req.url : String(input);
    const method = (init?.method ?? req?.method ?? 'GET').toUpperCase();
    if (!maybeRead(url, method)) return inner(input, init);

    // A Request's body can be read once, so what is sent is always a copy.
    const send = () => inner(req ? req.clone() : input, init);
    /** A question that may be asked twice. Never throws: when in doubt, it may not. */
    const mayRepeat = async () => {
      try {
        if ((init?.signal ?? req?.signal)?.aborted) return false;
        if (method === 'GET') return true;
        const body = init?.body ?? (req ? await req.clone().text() : null);
        if (typeof body !== 'string') return false;
        const { query } = JSON.parse(body) as { query?: unknown };
        return typeof query === 'string' && !/\b(mutation|subscription)\b/.test(query);
      } catch {
        return false;
      }
    };

    for (let tries = 0; ; tries++) {
      const last = tries === WAITS_MS.length;
      try {
        const res = await send();
        if (tries) log.warn('strapi-retry', { tries, status: res.status });
        if (last || !DROPPED.has(res.status) || !(await mayRepeat())) return res;
        void res.body?.cancel().catch(() => {});
      } catch (e) {
        if (last || !DROPPED_CODES.has(codeOf(e)) || !(await mayRepeat())) throw e;
      }
      await new Promise((r) => setTimeout(r, WAITS_MS[tries]));
    }
  };
}
