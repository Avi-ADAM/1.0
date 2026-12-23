/**
 * Shadow mode: Strapi answers, as always; after it did, our own engine is asked
 * the same question and the two answers are compared. Nobody waits for it and
 * nothing it does can change or fail a request.
 *
 * On wherever DATA_DB_URL is set. Off switch: DATA_ENGINE=off.
 *
 * What it tells us before reads move over (docs/inprogress/PLAN_OWN_DATA_LAYER.md §8):
 *  - `different` — a query the engine gets wrong on real data;
 *  - `withheld`  — a field Strapi's role permissions hide from members. Once
 *    Strapi is gone only our own code can, so each is a decision to make first.
 */
import type { DocumentNode } from 'graphql';
import { env } from '$env/dynamic/private';
import { log } from '$lib/server/log.js';
import type { Verdict } from '$lib/dataLayer/compare';

type Fetch = typeof globalThis.fetch;
type Caller = 'service' | 'member' | 'public';
type Outcome = Verdict['is'] | 'raced' | 'failed' | 'unsupported' | 'refused' | 'skipped';

/** The first answers of a query are all checked, then one in ten. */
const ALWAYS = 20;
const THEN = 0.1;
/** Checks running at once. Above it a check is dropped, never queued. */
const AT_ONCE = 2;
const MAX_BYTES = 2_000_000;
const RECHECK_MS = 1_500;
const REPORT_MS = 5 * 60_000;
/** One finding is written this many times, then only counted. */
const REPEAT = 3;

const seen = new Map<string, number>();
const told = new Map<string, number>();
const totals = new Map<Outcome, number>();
const time = { strapi: 0, ours: 0, n: 0 };
let running = 0;
let changed = false;
let timer: ReturnType<typeof setInterval> | undefined;

export const shadowOn = () => Boolean(env.DATA_DB_URL) && env.DATA_ENGINE !== 'off';

/** Everything shadow mode needs, loaded on first use: a server without it pays nothing. */
const tools = () =>
  (loaded ??= (async () => {
    const [{ parse }, { compareAnswers }, { Unsupported }, { serverEngine }, { qids }] = await Promise.all([
      import('graphql'),
      import('$lib/dataLayer/compare'),
      import('$lib/dataLayer/read'),
      import('./db'),
      import('../../../routes/api/send/qids.js')
    ]);
    const names = new Map<string, string>();
    for (const [name, text] of Object.entries(qids as Record<string, unknown>)) {
      if (typeof text === 'string') names.set(text, name);
    }
    return { parse, compareAnswers, Unsupported, engine: serverEngine(), names };
  })());
let loaded: Promise<{
  parse: (s: string, o?: object) => DocumentNode;
  compareAnswers: typeof import('$lib/dataLayer/compare').compareAnswers;
  Unsupported: typeof import('$lib/dataLayer/read').Unsupported;
  engine: import('$lib/dataLayer/read').Engine;
  names: Map<string, string>;
}> | undefined;

function count(outcome: Outcome) {
  totals.set(outcome, (totals.get(outcome) ?? 0) + 1);
  changed = true;
}

function report() {
  if (!changed) return;
  changed = false;
  log.info('data-shadow totals', {
    ...Object.fromEntries(totals),
    queries: new Set([...seen.keys()].map((k) => k.slice(k.indexOf('|') + 1))).size,
    strapiMs: time.n ? Math.round(time.strapi / time.n) : null,
    oursMs: time.n ? Math.round(time.ours / time.n) : null
  });
}

const toldKey = (outcome: Outcome, query: string, caller: Caller, at: unknown) => `${outcome}|${query}|${caller}|${at ?? ''}`;

function tell(outcome: Outcome, query: string, caller: Caller, detail: Record<string, unknown>) {
  const key = toldKey(outcome, query, caller, detail.at);
  const n = (told.get(key) ?? 0) + 1;
  told.set(key, n);
  if (n <= REPEAT) log.warn('data-shadow', { outcome, query, caller, ...detail });
}

/**
 * What went wrong, without what it went wrong on: a parser quotes the text it
 * choked on, and so does Postgres, while the name and the code say enough.
 */
function reasonOf(e: unknown): string {
  const { code, name, message } = e as { code?: string; name?: string; message?: string };
  return code ?? (name === 'SyntaxError' ? name : String(message).slice(0, 120));
}
/** The database is out of reach: one finding, not one for every query. */
const unreachable = (reason: string) => /^(E[A-Z]+|28\w{3}|3D\w{3}|53\w{3}|57\w{3}|timeout.*connect.*)$/i.test(reason);

/** A member's token is a JWT; the service tokens are not. Only the kind is kept. */
function callerOf(headers: HeadersInit | undefined): Caller {
  const auth = new Headers(headers).get('authorization') ?? '';
  if (!auth) return 'public';
  return auth.split('.').length === 3 ? 'member' : 'service';
}

/** Strapi's answer to one read, checked against ours. Exported for the tests. */
export async function check(ask: () => Promise<Response>, answer: Response, init: RequestInit, strapiMs: number): Promise<Outcome> {
  const { parse, compareAnswers, Unsupported, engine, names } = await tools();
  const { query, variables } = JSON.parse(init.body as string) as { query: string; variables?: Record<string, unknown> };
  const doc = parse(query, { noLocation: true });
  const op = doc.definitions.find((d) => d.kind === 'OperationDefinition');
  if (op?.operation !== 'query') return 'skipped';

  // A query written in the code rather than in qids.js: by its name, or by what it asks for.
  const roots = op.selectionSet.selections.map((x) => (x.kind === 'Field' ? x.name.value : '…')).join('+');
  const name = names.get(query) ?? `inline:${op.name?.value ?? roots}`;
  const caller = callerOf(init.headers);
  const seenKey = `${caller}|${name}`;
  const times = (seen.get(seenKey) ?? 0) + 1;
  seen.set(seenKey, times);
  if (times > ALWAYS && Math.random() > THEN) return 'skipped';

  const body = await answer.text();
  if (body.length > MAX_BYTES) return 'skipped';
  const read = async (text: string) => {
    const { data, errors } = JSON.parse(text) as { data?: unknown; errors?: { message?: string }[] };
    if (!data) return null;
    // Through JSON, so a Date or an undefined of ours reads as it would on the wire.
    const ours = JSON.parse(JSON.stringify(await engine.read(doc, variables ?? {})));
    return compareAnswers(data, ours, Boolean(errors?.some((e) => /forbidden/i.test(e.message ?? ''))));
  };

  try {
    const from = performance.now();
    const first = await read(body);
    if (!first) return 'refused';
    time.strapi += strapiMs;
    time.ours += performance.now() - from;
    time.n++;
    if (first.is === 'same') return 'same';

    // Known already: no need to ask Strapi a second time for it.
    if ((told.get(toldKey(first.is, name, caller, first.at)) ?? 0) >= REPEAT) return first.is;
    // Someone may have written between the two reads: a real gap is still there a moment later.
    await new Promise((r) => setTimeout(r, RECHECK_MS));
    const again = await read(await (await ask()).text());
    if (!again || again.is === 'same') return 'raced';
    const { is, ...where } = again;
    tell(is, name, caller, where);
    return is;
  } catch (e) {
    // 42501: a table the reading role is not given (data-reader.sql), by design.
    const outcome = e instanceof Unsupported || (e as { code?: string }).code === '42501' ? 'unsupported' : 'failed';
    const reason = reasonOf(e);
    if (unreachable(reason)) tell(outcome, '*', 'service', { at: reason });
    else tell(outcome, name, caller, { at: reason });
    return outcome;
  }
}

/** Wraps the server's `fetch`: every read that goes to Strapi's GraphQL is seen here. */
export function withShadow(inner: Fetch, graphqlUrls: string[]): Fetch {
  const watched = new Set(graphqlUrls);
  timer ??= setInterval(report, REPORT_MS);
  timer.unref?.();
  return async (input, init) => {
    const from = performance.now();
    const res = await inner(input, init);
    try {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : null;
      if (url && watched.has(url) && res.ok && typeof init?.body === 'string' && running < AT_ONCE) {
        const { signal: _, ...again } = init; // the caller's timeout is not ours
        const copy = res.clone();
        running++;
        check(() => inner(input, { ...again, signal: AbortSignal.timeout(10_000) }), copy, again, performance.now() - from)
          .then(count, (e) => {
            count('failed');
            tell('failed', '*', 'service', { at: reasonOf(e) });
          })
          .finally(() => {
            running--;
            // An unread copy keeps the whole answer in memory.
            if (!copy.bodyUsed) void copy.body?.cancel().catch(() => {});
          });
      }
    } catch {
      // Looking on must never break what it looks at.
    }
    return res;
  };
}
