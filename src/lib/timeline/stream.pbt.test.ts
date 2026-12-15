import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { compareItems, foldRuns, foldTimers, mergeItems, windowStream } from './stream';
import type { MessageItem, TimelineItem } from './types';

const iso = (n: number) => new Date(Date.UTC(2026, 0, 1) + n * 60_000).toISOString();
const card = (id: number, t: number, open: boolean): TimelineItem => ({
  key: `act:${id}`,
  at: iso(t),
  type: 'act',
  subject: { kind: 'act', id: String(id) },
  ...(open ? { open: { voteKind: 'pendm', round: 0, signed: [], waitingForMe: true, deadline: null } } : {}),
  data: { name: '', doers: [], done: false, confirmed: false }
});
const message = (id: number, t: number): MessageItem => ({
  key: `message:${id}`,
  at: iso(t),
  type: 'message',
  subject: { kind: 'forum', id: '1' },
  data: { text: '', author: null, forumId: '1', source: null }
});
// A narrow range of times on purpose: ties are where paging loses things.
const time = fc.integer({ min: 0, max: 25 });
const stream = fc.record({
  cards: fc
    .array(fc.tuple(time, fc.boolean()), { maxLength: 40 })
    .map((a) => a.map(([t, open], i) => card(i + 1, t, open))),
  messages: fc.array(time, { maxLength: 60 }).map((a) => a.map((t, i) => message(i + 1, t)))
});
const keys = (items: readonly { key: string }[]) => items.map((i) => i.key);

describe('paging a timeline backwards', () => {
  it('shows every item exactly once, in order, whatever the page sizes', () => {
    const size = fc.integer({ min: 1, max: 15 });
    fc.assert(
      fc.property(stream, size, size, ({ cards, messages }, pageSize, step) => {
        const whole = mergeItems<TimelineItem>(cards, messages);
        // What the server does: newest first, then the rows before the cursor.
        const newestFirst = [...messages].sort((a, b) => compareItems(b, a));
        let loaded = newestFirst.slice(0, pageSize);
        let exhausted = loaded.length < pageSize;
        let count = step;
        let shown: TimelineItem[] = [];
        for (let guard = 0; guard < 1000; guard++) {
          const view = windowStream(cards, loaded, { count, exhausted });
          // Always the end of the whole story, and only ever growing backwards.
          expect(keys(view.items)).toEqual(keys(whole.slice(whole.length - view.items.length)));
          expect(view.items.length).toBeGreaterThanOrEqual(shown.length);
          shown = view.items;
          if (!view.hasEarlier) break;
          if (view.needsFetch) {
            const next = newestFirst.slice(0, loaded.length + pageSize);
            exhausted = next.length - loaded.length < pageSize;
            loaded = next;
          }
          count += step;
        }
        expect(keys(shown)).toEqual(keys(whole));
      })
    );
  });

  it('folding drops nothing, and never hides a message or an open card', () => {
    fc.assert(
      fc.property(stream, ({ cards, messages }) => {
        const all = mergeItems<TimelineItem>(cards, messages);
        const entries = foldRuns(all);
        expect(keys(entries.flatMap((e) => (e.type === 'fold' ? e.items : [e])))).toEqual(keys(all));
        for (const e of entries) {
          if (e.type === 'fold') expect(e.items.every((i) => i.type !== 'message' && !i.open)).toBe(true);
        }
      })
    );
  });
});

describe('foldRuns', () => {
  it('leaves a short run alone and keeps the newest card of the stream in sight', () => {
    const run = (n: number) => Array.from({ length: n }, (_, i) => card(i + 1, i, false));
    expect(foldRuns(run(5)).map((e) => e.type)).toEqual(Array(5).fill('act'));
    expect(foldRuns(run(8)).map((e) => e.type)).toEqual(['fold', 'act']);
    expect(foldRuns([...run(8), message(1, 99)]).map((e) => e.type)).toEqual(['fold', 'message']);
  });
});

describe('foldTimers', () => {
  const session = (id: number, actorId: string, at: string, hours: number, note: string | null = null): TimelineItem => ({
    key: `timer:${id}:0`,
    at,
    type: 'timerSession',
    subject: { kind: 'mission', id: '1' },
    actorId,
    data: { hours, note, sessions: 1 }
  });

  it('adds up a member’s day, and keeps members and days apart', () => {
    const out = foldTimers(
      [
        session(1, '7', '2026-01-01T08:00:00.000Z', 1, 'a'),
        session(2, '7', '2026-01-01T10:00:00.000Z', 2.5, 'b'),
        session(3, '8', '2026-01-01T09:00:00.000Z', 1),
        session(4, '7', '2026-01-02T08:00:00.000Z', 3)
      ],
      (at) => at.slice(0, 10)
    );
    expect(out.map((i) => i.type === 'timerSession' && [i.actorId, i.data.hours, i.data.sessions, i.data.note])).toEqual([
      ['8', 1, 1, null],
      ['7', 3.5, 2, 'a · b'],
      ['7', 3, 1, null]
    ]);
  });
});
