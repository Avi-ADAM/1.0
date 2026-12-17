import type { RequestHandler } from './$types';

/**
 * Host verification for the Muse connector: Meta gives a token, we publish it
 * under this host, and Meta fetches it (no auth, no redirect, plain text).
 * Public by design. Only the tokens listed here answer, so nobody else can
 * verify their own connector against our host.
 */
const TOKENS = new Set(['6e3db222dd9d0c1dc8f45c86ab140f57afcaf4c6c8f51603e45010aa4f507621']);

export const GET: RequestHandler = ({ params }) => {
  if (!TOKENS.has(params.token)) return new Response('Not found', { status: 404 });
  return new Response(`muse-challenge=${params.token}`, {
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }
  });
};
