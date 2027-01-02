import { createRequire } from 'node:module';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Row, Run } from '$lib/dataLayer/dialect';

vi.mock('$lib/server/report/telegram', () => ({ reachTeam: vi.fn(async () => true) }));

import { mailQueue, PACE, TABLES, type Letter, type QueueDb, type Sent } from './mailQueue';

const MIN = 60_000;
const HOUR = 60 * MIN;
const BLOCKED = { ok: false, error: new Error('550 5.4.6 Unusual sending activity detected.') };
const OK: Sent = { ok: true };

function sqlite(): { db: QueueDb; rows: (sql: string) => Row[] } {
  const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as typeof import('node:sqlite');
  const lite = new DatabaseSync(':memory:');
  lite.exec("attach ':memory:' as mail");
  for (const sql of TABLES) lite.exec(sql);
  const run: Run = async (sql, params) => lite.prepare(sql.replace(/\$(\d)/g, '?$1')).all(...(params as never[])) as Row[];
  return { db: { run, alone: (work) => work(run) }, rows: (sql) => lite.prepare(sql).all() as Row[] };
}

let at = 0;
let store: ReturnType<typeof sqlite>;
let send: ReturnType<typeof vi.fn<(letter: Letter, urgent: boolean) => Promise<Sent>>>;
let failed: ReturnType<typeof vi.fn<(error: unknown) => void>>;
let ids = 0;
/** One process of the site; a second one shares nothing with it but the store. */
const process = () => mailQueue(store.db, send, { failed, now: () => at, newId: () => String(++ids).padStart(5, '0') });
const gone = () => send.mock.calls.map(([l]) => l.to);
const waiting = () => store.rows('select id from mail.queue').length;

/** Every copy of the site looks for work each 15 seconds. */
async function run(ms: number, copies: ReturnType<typeof process>[]) {
  for (const end = at + ms; at < end; at += 15_000) for (const c of copies) await c.step();
}

beforeEach(() => {
  at = Date.parse('2027-01-01T00:00:00Z');
  store = sqlite();
  send = vi.fn(async () => OK);
  failed = vi.fn();
});

describe('the mail line of the site', () => {
  it('keeps one pace for all the copies together, and loses nothing', async () => {
    const copies = [process(), process(), process(), process()];
    for (let i = 0; i < 90; i++) await copies[i % 4].put({ to: `p${i}` });
    await run(26 * MIN, copies);
    // The run that got the account blocked had 48 out by now.
    expect(gone()).toHaveLength(PACE.hour);
    await run(23 * HOUR, copies);
    expect(gone()).toHaveLength(PACE.day);
    await run(24 * HOUR, copies);
    expect(gone()).toEqual(Array.from({ length: 90 }, (_, i) => `p${i}`));
    expect(waiting()).toBe(0);
  });

  it('leaves at least a minute between two mails', async () => {
    const q = process();
    await q.put({ to: 'a' });
    await q.put({ to: 'b' });
    expect(await q.step()).toBe(true);
    at += MIN - 1;
    expect(await q.step()).toBe(false);
    at += 1;
    expect(await q.step()).toBe(true);
    expect(gone()).toEqual(['a', 'b']);
  });

  it('lets a mail somebody waits for go first, also when the hour is used up', async () => {
    const q = process();
    for (let i = 0; i < 30; i++) await q.put({ to: `p${i}` });
    await run(25 * MIN, [q]);
    expect(gone()).toHaveLength(PACE.hour);
    await q.put({ to: 'password' }, { urgent: true });
    await q.step();
    expect(gone().at(-1)).toBe('password');
    for (let i = 0; i < 30; i++) await q.put({ to: `u${i}` }, { urgent: true });
    await run(20 * MIN, [q]);
    expect(gone()).toHaveLength(PACE.urgentHour);
  });

  it('stops everything on a block, tries one mail after longer and longer, then goes on with what waited', async () => {
    send.mockResolvedValue(BLOCKED);
    const copies = [process(), process()];
    for (let i = 0; i < 10; i++) await copies[0].put({ to: `p${i}` });
    await run(HOUR - MIN, copies);
    expect(send).toHaveBeenCalledTimes(1);
    await run(24 * HOUR, copies);
    // After 1, 3, 6 and 12 hours: not the 41 tries that made it worse.
    expect(send).toHaveBeenCalledTimes(5);
    expect(failed).toHaveBeenCalledTimes(5);
    expect(waiting()).toBe(10);

    send.mockClear();
    send.mockResolvedValue(OK);
    await run(24 * HOUR, copies);
    expect(gone()).toEqual(Array.from({ length: 10 }, (_, i) => `p${i}`));
    expect(waiting()).toBe(0);
  });

  it('forgets a refused address, and a letter the server will not take, without holding up the rest', async () => {
    send.mockImplementation(async ({ to }) =>
      to === 'nobody' ? { ok: false, error: Object.assign(new Error('no such user'), { code: 'EENVELOPE', rejected: ['nobody'] }) }
      : to === 'huge' ? { ok: false, error: Object.assign(new Error('552 too big'), { code: 'EMESSAGE', responseCode: 552 }) }
      : OK);
    const q = process();
    for (const to of ['nobody', 'huge', 'dana']) await q.put({ to });
    await run(5 * MIN, [q]);
    expect(gone()).toEqual(['nobody', 'huge', 'dana']);
    await run(5 * HOUR, [q]);
    expect(gone().filter((to) => to === 'huge')).toHaveLength(3);
    expect(waiting()).toBe(0);
  });

  it('does not send what is no longer true, and keeps nothing of a mail that left', async () => {
    const q = process();
    await q.put({ to: 'late', html: 'we start in an hour' }, { goodForMs: HOUR });
    at += HOUR + 1;
    await q.step();
    expect(gone()).toEqual([]);
    await q.put({ to: 'dana', subject: 's', attachments: [{ filename: 'event.ics', content: 'BEGIN' }] });
    await q.step();
    expect(send).toHaveBeenLastCalledWith({ to: 'dana', subject: 's', attachments: [{ filename: 'event.ics', content: 'BEGIN' }] }, false);
    expect(waiting()).toBe(0);
  });

  it('sends again what a process took and died with', async () => {
    send.mockRejectedValueOnce(new Error('the process died'));
    const q = process();
    await q.put({ to: 'dana' });
    await expect(q.step()).rejects.toThrow();
    await run(9 * MIN, [q]);
    expect(send).toHaveBeenCalledTimes(1);
    await run(2 * MIN, [q]);
    expect(gone()).toEqual(['dana', 'dana']);
    expect(waiting()).toBe(0);
  });
});
