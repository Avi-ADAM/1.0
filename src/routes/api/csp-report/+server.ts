/**
 * Where browsers send what the report-only policy would have stopped
 * ($lib/server/csp). One log line per rule and origin in an hour: a browser
 * extension on one member's machine reports on every page it opens.
 *
 * Open to anyone, like every report endpoint, so it writes nothing but that line
 * and answers the same whatever it was sent.
 */
import type { RequestHandler } from './$types';
import { readCspReport } from '$lib/server/csp.js';

const MAX_BODY = 8 * 1024;
const HOUR_MS = 60 * 60 * 1000;
/** Past this many different lines in an hour, someone is making them up. */
const MAX_LINES = 100;

let hour = 0;
let seen = new Set<string>();

export const POST: RequestHandler = async ({ request }) => {
  const done = new Response(null, { status: 204 });
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY) return done;

  let report: ReturnType<typeof readCspReport> = null;
  try {
    const text = await request.text();
    if (text.length <= MAX_BODY) report = readCspReport(JSON.parse(text));
  } catch {
    // not a report
  }
  if (!report) return done;

  const now = Math.floor(Date.now() / HOUR_MS);
  if (now !== hour) {
    hour = now;
    seen = new Set();
  }
  const key = `${report.directive} ${report.blocked}`;
  if (seen.has(key) || seen.size >= MAX_LINES) return done;
  seen.add(key);
  console.warn(`[csp] would block ${report.directive} from ${report.blocked} on ${report.page}`);
  return done;
};
