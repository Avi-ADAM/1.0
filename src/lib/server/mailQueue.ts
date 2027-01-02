/**
 * One slow line for all the mail of the site.
 *
 * Zoho gives no number: what an account may send moves with its reputation, and "a large number
 * of emails in a short span" blocks it. 48 mails in 26 minutes did on 2026-12-16, and trying on
 * while it was blocked made it worse. The site runs in several processes, so a pace kept in the
 * memory of each is no pace at all. This one is kept in the Postgres they share:
 *
 * - one mail a minute from the whole site, and no more than PACE in an hour and in a day;
 * - a mail somebody is waiting for (a password, an order) goes first, and has room of its own;
 * - when the account is blocked or can not be reached, everything stops, and one mail is tried
 *   after an hour, then after longer and longer. What waits is kept, and leaves at the same pace.
 *
 * A mail is taken for LEASE and deleted once Zoho took it: a process that dies between the two
 * sends that one again, and none is lost. Nothing of a mail stays here after it left.
 */
import type { Row, Run } from '$lib/dataLayer/dialect';
import { kindOf } from './mailAlarm';

export type Letter = {
  to: string;
  subject?: string;
  html?: string;
  text?: string;
  fromName?: string;
  replyTo?: string;
  attachments?: Array<{ filename: string; content: string; contentType?: string }>;
};
export type Sent = { ok: boolean; error?: unknown };
export type PutOptions = {
  /** Somebody waits for it now. */
  urgent?: boolean;
  /** After this long it has nothing to say any more, and is not sent. */
  goodForMs?: number;
};

export type QueueDb = {
  run: Run;
  /** The work in one transaction, or null when another process is at it. */
  alone: <T>(work: (run: Run) => Promise<T>) => Promise<T | null>;
};

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const PACE = {
  gapMs: MINUTE,
  hour: 20,
  day: 60,
  /** With the mail somebody waits for. */
  urgentHour: 30,
  urgentDay: 100
};
/** How long everything stops, by how many times in a row it did not go through. */
const PAUSE = {
  blocked: [HOUR, 3 * HOUR, 6 * HOUR, 12 * HOUR, DAY],
  unsent: [5 * MINUTE, 15 * MINUTE, HOUR, 3 * HOUR]
};
const LEASE = 10 * MINUTE;
/** A letter the server itself will not take (too big, refused for its words) does not get better. */
const REFUSED_TRIES = 3;

/** Times are milliseconds, so that Postgres and the tests' SQLite read them alike. */
export const TABLES = [
  `create table if not exists mail.queue (
    id text primary key, letter text not null, urgent integer not null default 0, tries integer not null default 0,
    queued_at bigint not null, not_before bigint not null, good_until bigint)`,
  'create table if not exists mail.sent (at bigint not null)',
  `create table if not exists mail.gate (
    id integer primary key, next_at bigint not null default 0, paused_until bigint not null default 0,
    strikes integer not null default 0)`,
  'insert into mail.gate (id) values (1) on conflict (id) do nothing'
];

const longest = (steps: number[], strikes: number) => steps[Math.min(strikes, steps.length) - 1];

/** The server took the connection and the recipient, and would not take this letter. */
const letterRefused = (error: unknown): boolean => {
  const e = error as { code?: unknown; responseCode?: unknown } | null;
  return e?.code === 'EMESSAGE' && Number(e.responseCode ?? 500) >= 500;
};

export function mailQueue(
  db: QueueDb,
  send: (letter: Letter, urgent: boolean) => Promise<Sent>,
  deps: { failed: (error: unknown) => unknown; now?: () => number; newId?: () => string; note?: (line: string) => void }
) {
  const { failed, now = Date.now, newId = () => crypto.randomUUID(), note = () => {} } = deps;

  async function put(letter: Letter, { urgent = false, goodForMs }: PutOptions = {}): Promise<void> {
    const at = now();
    await db.run(
      'insert into mail.queue (id, letter, urgent, queued_at, not_before, good_until) values ($1, $2, $3, $4, $5, $6)',
      [newId(), JSON.stringify(letter), urgent ? 1 : 0, at, at, goodForMs ? at + goodForMs : null]
    );
  }

  /** The next letter, if one may leave now. Its place in the pace is taken before it goes: a try counts too. */
  const take = () =>
    db.alone(async (run): Promise<Row | null> => {
      const at = now();
      const [gate] = await run('select next_at, paused_until from mail.gate where id = 1', []);
      if (!gate || Number(gate.next_at) > at || Number(gate.paused_until) > at) return null;

      await run('delete from mail.queue where good_until < $1', [at]);
      await run('delete from mail.sent where at <= $1', [at - DAY]);
      const [{ hour, day }] = await run(
        'select coalesce(sum(case when at > $1 then 1 else 0 end), 0) as hour, count(*) as day from mail.sent',
        [at - HOUR]
      );
      if (Number(hour) >= PACE.urgentHour || Number(day) >= PACE.urgentDay) return null;
      const urgentOnly = Number(hour) >= PACE.hour || Number(day) >= PACE.day;

      const [next] = await run(
        `select id, letter, tries, urgent from mail.queue where not_before <= $1${urgentOnly ? ' and urgent = 1' : ''}
         order by urgent desc, queued_at, id limit 1`,
        [at]
      );
      if (!next) return null;
      await run('update mail.queue set tries = tries + 1, not_before = $1 where id = $2', [at + LEASE, next.id]);
      await run('update mail.gate set next_at = $1 where id = 1', [at + PACE.gapMs]);
      await run('insert into mail.sent (at) values ($1)', [at]);
      return next;
    });

  const drop = (id: unknown) => db.run('delete from mail.queue where id = $1', [id]);

  async function stop(kind: keyof typeof PAUSE, id: unknown): Promise<void> {
    const [gate] = await db.run('update mail.gate set strikes = strikes + 1 where id = 1 returning strikes', []);
    const pause = longest(PAUSE[kind], Number(gate.strikes));
    await db.run('update mail.gate set paused_until = $1 where id = 1', [now() + pause]);
    // It was not the letter's fault: it keeps its place, and its tries.
    await db.run('update mail.queue set tries = tries - 1, not_before = $1 where id = $2', [now(), id]);
    note(`[mail queue] ${kind}: everything waits ${Math.round(pause / MINUTE)} minutes`);
  }

  /** Sends one letter if one may leave now. Says whether it tried. */
  async function step(): Promise<boolean> {
    const next = await take();
    if (!next) return false;
    const out = await send(JSON.parse(String(next.letter)) as Letter, Number(next.urgent) === 1);

    if (out.ok) {
      await drop(next.id);
      await db.run('update mail.gate set strikes = 0 where id = 1 and strikes > 0', []);
      return true;
    }
    await failed(out.error);
    const kind = kindOf(out.error);
    if (kind === 'address') await drop(next.id);
    else if (kind === 'unsent' && letterRefused(out.error)) {
      if (Number(next.tries) + 1 >= REFUSED_TRIES) await drop(next.id);
      else await db.run('update mail.queue set not_before = $1 where id = $2', [now() + HOUR, next.id]);
    } else await stop(kind, next.id);
    return true;
  }

  return { put, step };
}
