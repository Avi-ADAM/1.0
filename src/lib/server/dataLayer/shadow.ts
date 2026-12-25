/**
 * Shadow mode: Strapi answers, as always; after it did, our own engine is asked
 * the same question and the two answers are compared. Nobody waits for it and
 * nothing it does can change or fail a request.
 *
 * On wherever DATA_DB_URL is set. DATA_ENGINE=off switches it off, and DATA_ENGINE=own
 * makes the engine the one that answers (reads.ts).
 *
 * What it tells us before reads move over (docs/inprogress/PLAN_OWN_DATA_LAYER.md §8):
 *  - `different` — a query the engine gets wrong on real data;
 *  - `withheld`  — a field Strapi's role permissions hide from members. Once
 *    Strapi is gone only our own code can, so each is a decision to make first.
 */
import type { DocumentNode } from 'graphql';
import { env } from '$env/dynamic/private';
import { log } from '$lib/server/log.js';
import { decodeJwtPayload } from '$lib/server/session.js';
import type { Verdict } from '$lib/dataLayer/compare';
import { addresses, graphqlCall } from './call';

type Fetch = typeof globalThis.fetch;
type Caller = 'service' | 'member' | 'public';
type Outcome = Verdict['is'] | 'raced' | 'failed' | 'unsupported' | 'refused' | 'skipped' | 'dropped';
/** The two answers were held side by side, whatever came of it. */
const COMPARED = new Set<Outcome>(['same', 'order', 'withheld', 'different', 'raced']);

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
/** Every read that came by, and whether it was ever compared. */
const met = new Map<string, boolean>();
const totals = new Map<Outcome, number>();
const time = { strapi: 0, ours: 0, n: 0 };
let running = 0;
let changed = false;
let timer: ReturnType<typeof setInterval> | undefined;

export const shadowOn = () => Boolean(env.DATA_DB_URL) && !['off', 'own'].includes(env.DATA_ENGINE ?? '');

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
 * One line when a read is first seen, and one more when it is first compared.
 * Together they say which reads production really makes and which of them are
 * still unchecked: the condition for moving reads over (§8).
 */
function meet(query: string, caller: Caller, outcome: Outcome) {
  const key = `${caller}|${query}`;
  const before = met.get(key);
  const compared = COMPARED.has(outcome);
  if (before || (before === false && !compared)) return;
  met.set(key, compared);
  log.info('data-shadow query', { query, caller, outcome });
}

/**
 * What went wrong, without what it went wrong on: a parser quotes the text it
 * choked on, and so does Postgres, while the name and the code say enough.
 */
function reasonOf(e: unknown): string {
  const { code, name, message } = e as { code?: string | number; name?: string; message?: string };
  if (typeof code === 'string') return code;
  // TimeoutError is Strapi's: it did not answer the second time it was asked.
  return name === 'SyntaxError' || name === 'TimeoutError' ? name : String(message).slice(0, 120);
}
/** The database is out of reach: one finding, not one for every query. */
const unreachable = (reason: string) => /^(E[A-Z]+|28\w{3}|3D\w{3}|53\w{3}|57\w{3}|timeout.*connect.*)$/i.test(reason);

/**
 * A member's token is a JWT; the service tokens are not. Only the kind is kept.
 * `id` answers `me`: Strapi checked the token by answering, so it is only read here.
 */
function callerOf(headers: HeadersInit | undefined): { caller: Caller; id?: string | number } {
  const auth = new Headers(headers).get('authorization') ?? '';
  if (!auth) return { caller: 'public' };
  if (auth.split('.').length !== 3) return { caller: 'service' };
  return { caller: 'member', id: decodeJwtPayload(auth)?.id };
}

/** The read a request makes, by name; null for a write. */
async function readOf(init: RequestInit) {
  const { parse, names } = await tools();
  const { query, variables } = JSON.parse(init.body as string) as { query: string; variables?: Record<string, unknown> };
  const doc = parse(query, { noLocation: true });
  const op = doc.definitions.find((d) => d.kind === 'OperationDefinition');
  if (op?.operation !== 'query') return null;
  // A query written in the code rather than in qids.js: by its name, or by what it asks for.
  const roots = op.selectionSet.selections.map((x) => (x.kind === 'Field' ? x.name.value : '…')).join('+');
  return { doc, variables: variables ?? {}, name: names.get(query) ?? `inline:${op.name?.value ?? roots}`, ...callerOf(init.headers) };
}
type Read = NonNullable<Awaited<ReturnType<typeof readOf>>>;

/** Strapi's answer to one read, checked against ours. Exported for the tests. */
export async function check(ask: () => Promise<Response>, answer: Response, init: RequestInit, strapiMs: number): Promise<Outcome> {
  const asked = await readOf(init);
  if (!asked) return 'skipped';
  const outcome = await compared(asked, ask, answer, strapiMs);
  meet(asked.name, asked.caller, outcome);
  return outcome;
}

/** There was no room to check this one: say so, or it would pass for a read nobody makes. */
async function drop(init: RequestInit) {
  const asked = await readOf(init);
  if (!asked) return;
  count('dropped');
  meet(asked.name, asked.caller, 'dropped');
}

async function compared({ doc, variables, name, caller, id }: Read, ask: () => Promise<Response>, answer: Response, strapiMs: number): Promise<Outcome> {
  const { compareAnswers, Unsupported, engine } = await tools();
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
    const ours = JSON.parse(JSON.stringify(await engine.read(doc, variables, id)));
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
  const watched = addresses(graphqlUrls);
  timer ??= setInterval(report, REPORT_MS);
  timer.unref?.();
  return async (input, init) => {
    const call = await graphqlCall(input, init, watched);
    const from = performance.now();
    const res = await inner(input, init);
    try {
      if (call && res.ok && running >= AT_ONCE) void drop(call.init).catch(() => {});
      else if (call && res.ok) {
        const { signal: _, ...again } = call.init; // the caller's timeout is not ours
        const copy = res.clone();
        running++;
        check(() => inner(call.url, { ...again, signal: AbortSignal.timeout(10_000) }), copy, again, performance.now() - from)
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
