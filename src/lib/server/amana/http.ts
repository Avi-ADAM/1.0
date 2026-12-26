/**
 * What the Amana's routes share: who may call, how often, and which browser it is.
 * The page is on agreement.1lev1.com, the same site as this server, so a cookie set
 * here comes back with its calls.
 */
import { dev } from '$app/env';
import type { Cookies } from '@sveltejs/kit';
import { RateLimiter } from '$lib/server/translation/rateLimit';
import { clientAddressOf } from '$lib/server/clientAddress';
import { isVisitor, newVisitor } from './store';

const PAGE = 'https://agreement.1lev1.com';
const DEV_PAGE = 'http://localhost:5973';
const allowed = (origin: string | null): string => (dev && origin === DEV_PAGE ? DEV_PAGE : PAGE);

export const cors = (request: Request): Record<string, string> => ({
  'Access-Control-Allow-Origin': allowed(request.headers.get('origin')),
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Credentials': 'true',
  'Cache-Control': 'no-store',
  Vary: 'Origin'
});

/** A write must come from the page itself: another site can send a form with this visitor's cookie. */
export function fromThePage(request: Request, url: URL): boolean {
  const origin = request.headers.get('origin');
  if (!/^application\/json\b/.test(request.headers.get('content-type') ?? '')) return false;
  return origin === allowed(origin) || origin === url.origin;
}

const COOKIE = 'amana_v';
export const visitorOf = (cookies: Cookies): string | null => {
  const v = cookies.get(COOKIE);
  return isVisitor(v) ? v : null;
};
/** Given on the first answer and never on a visit: reading the page leaves no mark. */
export function seatVisitor(cookies: Cookies, url: URL): string {
  const v = visitorOf(cookies) ?? newVisitor();
  cookies.set(COOKIE, v, {
    path: '/api/amana', httpOnly: true, sameSite: 'lax', secure: url.protocol === 'https:', maxAge: 60 * 60 * 24 * 400
  });
  return v;
}

const HOUR = 60 * 60_000;
/**
 * Per hour. The address is wide on purpose: a hall, a school or a village signs
 * from one. It slows a script down and does not stop a patient one.
 */
const LIMITS = { sign: [10, 200], no: [20, 200], offer: [6, 40], judge: [120, 600], say: [6, 40], compare: [6, 30] } as const;
export type Limited = keyof typeof LIMITS;
const limiter = new RateLimiter();
/** Seconds to wait, or 0. */
export function waitFor(what: Limited, visitor: string | null, event: { request: Request; getClientAddress: () => string }): number {
  const [each, address] = LIMITS[what];
  const ip = limiter.take(`${what}:ip:${clientAddressOf(event) || 'unknown'}`, address, HOUR);
  const own = ip.ok && visitor ? limiter.take(`${what}:v:${visitor}`, each, HOUR) : ip;
  return own.ok ? 0 : Math.max(1, Math.ceil(own.retryAfterMs / 1000));
}
