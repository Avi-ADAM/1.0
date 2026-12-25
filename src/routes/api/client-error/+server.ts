/**
 * An error only a browser saw, as one log line (PLAN_REPORTS §4.5, D-R5): what kind, on which
 * page's pattern, in which of our files, in which version. No text and no one's id.
 *
 * Open to anyone, like /api/csp-report, so it writes nothing but that line, at most once an
 * hour for each kind, and answers the same whatever it was sent.
 */
import type { RequestHandler } from './$types';
import { log } from '$lib/server/log.js';
import { frameOf, pathPattern } from '$lib/report/scrub.js';

const MAX_BODY = 2 * 1024;
const HOUR_MS = 60 * 60 * 1000;
/** Past this many different errors in an hour, someone is making them up. */
const MAX_LINES = 60;

let hour = 0;
let seen = new Set<string>();

const word = (v: unknown, pattern: RegExp) => (typeof v === 'string' && pattern.test(v) ? v : '');

export const POST: RequestHandler = async ({ request }) => {
  const done = new Response(null, { status: 204 });
  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return done;
    body = JSON.parse(text);
  } catch {
    return done;
  }
  if (!body || typeof body !== 'object') return done;

  const line = {
    name: word(body.name, /^[A-Za-z_$][\w$]{0,59}$/) || 'Error',
    code: word(body.code, /^[a-z_]{3,60}$/),
    route: pathPattern(body.route),
    at: frameOf(body.at),
    build: word(body.build, /^[\w.-]{1,40}$/)
  };
  const now = Math.floor(Date.now() / HOUR_MS);
  if (now !== hour) {
    hour = now;
    seen = new Set();
  }
  const key = [line.name, line.code, line.route, line.at].join(' ');
  if (seen.has(key) || seen.size >= MAX_LINES) return done;
  seen.add(key);
  log.warn('browser error', { errorName: line.name, code: line.code || null, route: line.route, at: line.at || null, build: line.build || null });
  return done;
};
