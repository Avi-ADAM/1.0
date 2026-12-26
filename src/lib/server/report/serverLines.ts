/**
 * The server's own lines about the calls in a report (PLAN_REPORTS §4.3).
 *
 * The browser sends the ids of its requests; the lines are looked up in Axiom by them. An id
 * is not a secret, so only lines that are the reporter's own, or nobody's, are taken. They
 * are kept beside the report for whoever handles it and never go back to a browser that asked.
 *
 * AXIOM_QUERY_TOKEN is a token that may only query. Without it the report still holds the ids.
 */
import { env } from '$env/dynamic/private';
import { pathPattern, scrub } from '$lib/report/scrub.js';

export type ServerLine = {
  time: string;
  level: string;
  msg: string;
  reqId: string;
  route?: string;
  status?: number;
  dur?: number;
  action?: string;
  code?: string;
  why?: string;
};

const REQ_ID = /^[\w.:-]{8,120}$/;
const MAX_LINES = 100;
/** The edge deployment the dataset is in; EU is https://eu-central-1.aws.edge.axiom.co. */
const DEFAULT_URL = 'https://us-east-1.aws.edge.axiom.co';

/** One line as it was written, or null for another person's or one that cannot be read. */
export function readLine(raw: unknown, reporter: string | null, asked: Set<string>): ServerLine | null {
  let l: Record<string, unknown>;
  try {
    l = JSON.parse(String(raw));
  } catch {
    return null;
  }
  if (!l || typeof l !== 'object') return null;
  const reqId = String(l.reqId ?? '');
  if (!asked.has(reqId)) return null;
  const whose = [l.uid, l.userId].filter((v) => v !== null && v !== undefined && v !== '' && v !== false).map(String);
  if (whose.some((id) => id !== reporter)) return null;
  const text = (v: unknown, max: number) => (typeof v === 'string' && v ? scrub(v, max) || undefined : undefined);
  const line: ServerLine = {
    time: String(l.time ?? '').slice(0, 30),
    level: String(l.level ?? 'info').slice(0, 10),
    msg: scrub(l.msg, 200),
    reqId,
    route: typeof l.route === 'string' ? pathPattern(l.route) : undefined,
    status: typeof l.status === 'number' ? l.status : undefined,
    dur: typeof l.dur === 'number' ? l.dur : undefined,
    action: text(l.actionKey, 60),
    code: text(l.errorCode, 60),
    why: [text(l.errorMessage, 200), text(l.reason, 300), text(l.error, 300)].filter(Boolean).join(' · ') || undefined
  };
  return Object.fromEntries(Object.entries(line).filter(([, v]) => v !== undefined)) as ServerLine;
}

/** The values of one column of a tabular answer. */
function column(body: any, name: string): unknown[] {
  const table = body?.tables?.[0];
  const at = (table?.fields ?? []).findIndex((f: any) => f?.name === name);
  return at < 0 ? [] : (table?.columns?.[at] ?? []);
}

/** null: could not ask, so it is worth asking again. An empty list is an answer. */
export async function fetchServerLines(
  args: { ids: string[]; reporter: string | null; around: Date },
  fetchFn: typeof globalThis.fetch = globalThis.fetch
): Promise<ServerLine[] | null> {
  const token = String(env.AXIOM_QUERY_TOKEN ?? '').trim();
  const ids = args.ids.filter((id) => REQ_ID.test(id)).slice(0, 50);
  if (!token) return null;
  if (!ids.length) return [];
  const dataset = String(env.AXIOM_DATASET || 'vps-docker').replace(/[^\w.-]/g, '');
  const list = ids.map((id) => `"${id}"`).join(', ');
  const asked = new Set(ids);
  try {
    const res = await fetchFn(`${String(env.AXIOM_QUERY_URL || DEFAULT_URL).replace(/\/+$/, '')}/v1/query/_apl?format=tabular`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        // Only the line as it was written: a field nobody has logged yet fails the whole query.
        apl: `['${dataset}'] | where reqId in (${list}) | project _time, message | sort by _time asc | take ${MAX_LINES * 3}`,
        startTime: new Date(args.around.getTime() - 20 * 60_000).toISOString(),
        endTime: new Date(args.around.getTime() + 5 * 60_000).toISOString()
      }),
      signal: AbortSignal.timeout(10_000)
    });
    if (!res.ok) {
      console.warn('[report] Axiom answered', res.status);
      return null;
    }
    return column(await res.json(), 'message')
      .map((raw) => readLine(raw, args.reporter, asked))
      .filter((l): l is ServerLine => l !== null)
      .slice(0, MAX_LINES);
  } catch (e) {
    console.warn('[report] Axiom could not be asked:', e instanceof Error ? e.message : e);
    return null;
  }
}
