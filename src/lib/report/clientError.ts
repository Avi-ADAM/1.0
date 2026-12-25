/**
 * One line to the server for an error that only the browser saw (D-R5).
 *
 * No text, no address and no one's id: the error's name, which of our files it came from,
 * the page's pattern and the version. Each kind once per visit.
 */
import { version } from '$app/env';
import { errorCode, frameOf, pathPattern } from './scrub.js';

export type ClientErrorLine = { name: string; code: string; route: string; at: string; build: string };

const told = new Set<string>();

export function lineOf(error: unknown, route: string | null | undefined, build: string): ClientErrorLine {
  const e = error as { name?: unknown; message?: unknown; stack?: unknown } | null;
  const name = String(e?.name ?? 'Error');
  return {
    name: /^[A-Za-z_$][\w$]{0,59}$/.test(name) ? name : 'Error',
    code: errorCode(e?.message),
    route: pathPattern(route || '/'),
    at: String(e?.stack ?? '').split('\n').slice(0, 20).map(frameOf).find(Boolean) ?? '',
    build
  };
}

export function tellServer(error: unknown, route: string | null | undefined, fetchFn: typeof fetch = fetch): void {
  const line = lineOf(error, route, version);
  const key = `${line.name} ${line.code} ${line.at}`;
  if (told.has(key) || told.size >= 10) return;
  told.add(key);
  void fetchFn('/api/client-error', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(line),
    keepalive: true
  }).catch(() => {});
}
