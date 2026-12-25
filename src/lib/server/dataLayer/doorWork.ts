/**
 * What the write door (`door.ts`) does with a mutation.
 *
 * What it is not sure of it leaves to Strapi, which writes to the same tables: a mutation it
 * does not know, a token it does not recognise, a member whose role does not allow everything
 * the mutation asks. So it never lets through what Strapi would refuse.
 */
import { keepLines, linesOf, type By, type Line } from '$lib/dataLayer/audit';
import { CLASS_OF } from '$lib/dataLayer/classes';
import { compareAnswers } from '$lib/dataLayer/compare';
import type { Row, Run } from '$lib/dataLayer/dialect';
import { modelOf } from '$lib/dataLayer/model';
import { mutate } from '$lib/dataLayer/mutate';
import { createEngine } from '$lib/dataLayer/read';
import { shopHooks } from '$lib/dataLayer/shopHooks';
import { typeOf } from '$lib/dataLayer/space';
import { createWriter, Invalid, type Data } from '$lib/dataLayer/write';
import { actor } from './actor';
import { askedOf, callerOf, mayDo, type Asked, type Caller } from './asked';
import type { GraphqlCall } from './call';
import { reasonOf, tally } from './tally';
import { dialect, inTransaction, rehearse, runWrite, transaction, Unsure } from './writeDb';

/** Rehearsals at once. Above it a write is not rehearsed; it never waits for a place. */
const AT_ONCE = 2;
const SLOW_MS = 1_500;
const REST_MS = 60_000;

const tell = tally('data-door', ['done', 'same']);
const mayWrite = (caller: Caller, asked: Asked) => mayDo(runWrite, dialect, caller, asked);

// ── Doing it ────────────────────────────────────────────────────────────────
type Done = { data: Data; lines: Line[] };

async function perform(run: Run, asked: Asked, caller: Caller): Promise<Done> {
  const writer = createWriter(run, dialect, shopHooks);
  const data = await mutate(writer, createEngine(run, dialect), asked.doc, asked.variables);
  const lines = await linesOf(run, dialect, writer.written);
  const { user, ...by } = actor();
  await keepLines(run, dialect, lines, { ...by, user: caller.id ?? user, caller: caller.kind } satisfies By);
  return { data, lines };
}

const reply = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
const nothing = (asked: Asked) => Object.fromEntries(asked.roots.map((k) => [k, null]));

/** A refusal in Strapi's own shape, which is what the code around it reads. */
function refusal(asked: Asked, { message, path }: Invalid) {
  const name = 'ValidationError';
  const error = { name, message, details: { errors: [{ path: path?.split(/[.[\]]+/).filter(Boolean) ?? [], message, name }] } };
  return reply({ errors: [{ message, extensions: { error, code: 'BAD_USER_INPUT' } }], data: nothing(asked) });
}

/** The answer, or null: nothing was written, and it is Strapi's to do. */
async function answer(asked: Asked): Promise<Response | null> {
  // Inside a wider transaction there is no second way: what fails must take all of it back.
  const joined = inTransaction();
  try {
    const caller = await callerOf(asked.headers);
    if (!caller || !(await mayWrite(caller, asked))) {
      tell('left to strapi', asked.name, { at: caller ? `${caller.kind} role` : 'token' });
      return null;
    }
    const once = () => transaction((run) => perform(run, asked, caller));
    const { data } = await once().catch((e: { code?: string }) => {
      // Two writes stood in each other's way and the database took this one back.
      if (joined || (e.code !== '40P01' && e.code !== '40001')) throw e;
      return once();
    });
    tell('done', asked.name);
    return reply({ data });
  } catch (e) {
    if (e instanceof Invalid && !joined) {
      tell('refused', asked.name, { at: e.path ?? 'input' });
      return refusal(asked, e);
    }
    if (e instanceof Unsure) {
      // Sent again it could be written twice.
      tell('unsure', asked.name);
      const message = 'The connection was lost while saving';
      return reply({ errors: [{ message, extensions: { error: { name: 'ApplicationError', message, details: {} }, code: 'INTERNAL_SERVER_ERROR' } }], data: nothing(asked) });
    }
    if (joined) throw e;
    tell('left to strapi', asked.name, { at: reasonOf(e) });
    return null;
  }
}

// ── The rehearsal ───────────────────────────────────────────────────────────
type Kept = { uid: string; id: number; made: boolean; row: Row };
type Tried = { data: Data; made: Set<string>; kept: Kept[] } | { refused: Invalid } | { failed: string };

/** Differ between any two runs of the same write. */
const OWN_CLOCK = new Set(['id', 'created_at', 'updated_at']);
const rowOf = async (run: Run, uid: string, id: number): Promise<Row | null> =>
  (await run(`select * from "${modelOf(uid).table}" where id = ${dialect.param(1)}`, [id]))[0] ?? null;

async function tryOut(asked: Asked): Promise<Tried | null> {
  try {
    const caller = await callerOf(asked.headers);
    if (!caller || !(await mayWrite(caller, asked))) {
      tell('left to strapi', asked.name, { at: caller ? `${caller.kind} role` : 'token' });
      return null;
    }
    return await rehearse(async (run) => {
      const { data, lines } = await perform(run, asked, caller);
      const kept: Kept[] = [];
      for (const l of lines) {
        const cls = CLASS_OF.get(l.uid);
        if (!l.space && cls !== 'shared' && cls !== 'server') tell('no owner', asked.name, { at: typeOf(l.uid) });
        const row = l.op === 'delete' ? null : await rowOf(run, l.uid, l.id);
        if (row) kept.push({ uid: l.uid, id: l.id, made: l.op === 'create', row });
      }
      return { data, made: new Set(lines.filter((l) => l.op === 'create').map((l) => String(l.id))), kept };
    });
  } catch (e) {
    return e instanceof Invalid ? { refused: e } : { failed: reasonOf(e) };
  }
}

const INSTANT = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/;
const near = (a: unknown, b: unknown) =>
  typeof a === 'string' && typeof b === 'string' && INSTANT.test(a) && INSTANT.test(b) && Math.abs(Date.parse(a) - Date.parse(b)) < 10_000;

/** Our answer with what no two runs share (numbers of new rows, the clock) taken from Strapi's. */
export function aligned(theirs: unknown, ours: unknown, made: Set<string>, under = ''): unknown {
  if (Array.isArray(ours)) return ours.map((x, i) => aligned((theirs as unknown[] | null)?.[i], x, made, under));
  if (!ours || typeof ours !== 'object') return near(theirs, ours) ? theirs : ours;
  return Object.fromEntries(Object.entries(ours).map(([k, v]) => {
    const t = (theirs as Data | null | undefined)?.[k];
    // A part of a row (a component) is written anew each time; a row sits under `data`.
    if (k === 'id' && t !== undefined && (under !== 'data' || made.has(String(v)))) return [k, t];
    return [k, aligned(t, v, made, k)];
  }));
}

async function compare(asked: Asked, tried: Tried, res: Response) {
  const { data, errors } = JSON.parse(await res.text()) as { data?: Data | null; errors?: unknown[] };
  const refused = !data || Boolean(errors?.length);
  if ('failed' in tried) return refused ? tell('same', asked.name) : tell('failed', asked.name, { at: tried.failed });
  if ('refused' in tried) return refused ? tell('same', asked.name) : tell('only ours refused', asked.name, { at: tried.refused.path ?? 'input' });
  if (refused) return tell('only strapi refused', asked.name);

  const ours = JSON.parse(JSON.stringify(tried.data)) as Data;
  const said = compareAnswers(data, aligned(data, ours, tried.made), false);
  if (said.is !== 'same') return tell(`answer ${said.is}`, asked.name, { ...said });

  // What was stored, row by row: the rows that were there, and the new one that the answer names.
  const [root] = asked.roots;
  const id = (d: Data) => Number((d[root] as { data?: { id?: string } } | null)?.data?.id) || null;
  for (const k of tried.kept) {
    const at = !k.made ? k.id : k.id === id(ours) ? id(data) : null;
    const theirs = at && (await rowOf(runWrite, k.uid, at));
    if (!theirs) continue;
    const col = Object.keys(k.row).find((c) => {
      if (OWN_CLOCK.has(c) || String(k.row[c]) === String(theirs[c])) return false;
      return Math.abs(Date.parse(String(k.row[c])) - Date.parse(String(theirs[c]))) >= 10_000 || Number.isNaN(Date.parse(String(k.row[c])));
    });
    if (col) return tell('stored different', asked.name, { at: `${typeOf(k.uid)}.${col}` });
  }
  tell('same', asked.name);
}

let trying = 0;
/** The database is slow or gone: a member does not wait for a rehearsal, so there is none for a while. */
let restUntil = 0;

/** `shadow`: tried here and taken back, before Strapi and not beside it. Two writes of the same rows at once could stop each other. */
export async function rehearsed(call: GraphqlCall, send: () => Promise<Response>): Promise<Response> {
  const asked = askedOf(call, 'mutation');
  if (!asked) return send();
  let tried: Tried | null = null;
  if (trying >= AT_ONCE || Date.now() < restUntil) tell('not tried', asked.name);
  else {
    trying++;
    const from = Date.now();
    tried = await tryOut(asked).catch((e) => ({ failed: reasonOf(e) })).finally(() => trying--);
    if (Date.now() - from > SLOW_MS) restUntil = Date.now() + REST_MS;
  }
  const res = await send();
  if (tried) void compare(asked, tried, res.clone()).catch((e) => tell('failed', asked.name, { at: reasonOf(e) }));
  return res;
}

/** `own`: done here, or by Strapi when it is not ours to do. */
export async function done(call: GraphqlCall, send: () => Promise<Response>): Promise<Response> {
  const asked = askedOf(call, 'mutation');
  return (asked && (await answer(asked))) ?? send();
}
