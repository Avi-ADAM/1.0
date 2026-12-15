/**
 * The stream itself: order, the window the reader sees, and folding. Pure.
 */
import type { ItemOf, MessageItem, StreamEntry, TimelineItem } from './types';

const ms = (iso: string): number => {
  const n = Date.parse(iso);
  return Number.isNaN(n) ? 0 : n;
};

/** Message ids are numbers: `message:9` comes before `message:10`, as in the server's cursor. */
const byKey = new Intl.Collator('en', { numeric: true });

/** Oldest first; equal times fall back to the key, so the order never depends on the read. */
export function compareItems(a: TimelineItem, b: TimelineItem): number {
  return ms(a.at) - ms(b.at) || byKey.compare(a.key, b.key);
}

/** Later lists win: a fresh read of an item replaces the one on screen. */
export function mergeItems<T extends TimelineItem>(...lists: readonly (readonly T[])[]): T[] {
  const found = new Map<string, T>();
  for (const list of lists) for (const item of list) found.set(item.key, item);
  return [...found.values()].sort(compareItems);
}

/** Messages in hand, with the cursor of what comes before them. */
export interface MessagePages {
  messages: MessageItem[];
  nextBefore: string | null;
}

/**
 * What the reader already scrolled back to, under a fresh read of the newest
 * page. If more was written since than one page holds, there is a hole between
 * the two: then the old pages are let go and scrolling back reads them again —
 * better than a conversation with a silent gap in it.
 */
export function joinPages(held: MessagePages | null, page: MessagePages): MessagePages {
  if (!held?.messages.length || page.nextBefore === null) return page;
  const newest = held.messages.reduce((a, b) => (compareItems(a, b) >= 0 ? a : b));
  const touches = page.messages.some((m) => compareItems(m, newest) <= 0);
  if (!touches) return page;
  return { messages: mergeItems(held.messages, page.messages), nextBefore: held.nextBefore };
}

export interface StreamWindow {
  /** Oldest first. */
  items: TimelineItem[];
  /** There is something earlier, loaded or not. */
  hasEarlier: boolean;
  /** Showing more takes another page of messages. */
  needsFetch: boolean;
}

/**
 * The newest `count` items of cards ∪ messages.
 *
 * All the cards are in memory (one subject's worth), while messages arrive a
 * page at a time. A card older than the oldest loaded message may still have
 * unseen messages after it, so it waits until those are loaded: showing it
 * would put the next page below something already on screen.
 */
export function windowStream(
  cards: readonly TimelineItem[],
  messages: readonly MessageItem[],
  { count, exhausted }: { count: number; exhausted: boolean }
): StreamWindow {
  const oldest = messages.reduce<MessageItem | null>((m, x) => (!m || compareItems(x, m) < 0 ? x : m), null);
  const known = exhausted ? cards : oldest ? cards.filter((c) => compareItems(c, oldest) > 0) : [];
  const all = mergeItems<TimelineItem>(known, messages);
  const items = count > 0 ? all.slice(-count) : [];
  return {
    items,
    hasEarlier: !exhausted || all.length > items.length,
    needsFetch: !exhausted && all.length <= count
  };
}

/** Timer work, one card per member per day — `dayOf` is the reader's calendar. */
export function foldTimers(items: readonly TimelineItem[], dayOf: (iso: string) => string): TimelineItem[] {
  const out: TimelineItem[] = [];
  const groups = new Map<string, ItemOf<'timerSession'>[]>();
  for (const item of items) {
    if (item.type !== 'timerSession') {
      out.push(item);
      continue;
    }
    const key = `timerDay:${item.subject.id}:${item.actorId ?? ''}:${dayOf(item.at)}`;
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  for (const [key, group] of groups) {
    const last = group.reduce((a, b) => (compareItems(a, b) >= 0 ? a : b));
    const notes = [...new Set(group.map((g) => g.data.note).filter((n): n is string => !!n))];
    out.push({
      ...last,
      key,
      data: {
        hours: group.reduce((sum, g) => sum + g.data.hours, 0),
        sessions: group.reduce((sum, g) => sum + g.data.sessions, 0),
        note: notes.length ? notes.join(' · ') : null
      }
    });
  }
  return out.sort(compareItems);
}

/** More closed cards than this in a row, with nobody speaking, become one line. */
export const FOLD_AFTER = 5;

/**
 * Collapse a long run of closed cards. A message, or a card that still waits for
 * an answer, ends the run, so neither is ever hidden. The last card of a run
 * that ends the stream stays visible: it is where the subject stands now.
 */
export function foldRuns(items: readonly TimelineItem[], max = FOLD_AFTER): StreamEntry[] {
  const out: StreamEntry[] = [];
  let run: TimelineItem[] = [];
  const flush = (atEnd: boolean) => {
    if (run.length > max) {
      const folded = atEnd ? run.slice(0, -1) : run;
      const last = folded[folded.length - 1];
      out.push({ type: 'fold', key: `fold:${last.key}`, at: last.at, items: folded });
      if (atEnd) out.push(run[run.length - 1]);
    } else {
      out.push(...run);
    }
    run = [];
  };
  for (const item of items) {
    if (item.type === 'message' || item.open) {
      flush(false);
      out.push(item);
    } else {
      run.push(item);
    }
  }
  flush(true);
  return out;
}

/** What waits for the reader, the nearest deadline first. */
export function pinnedOf(items: readonly TimelineItem[]): TimelineItem[] {
  const time = (i: TimelineItem) => (i.open?.deadline ? ms(i.open.deadline) : Infinity);
  return items
    .filter((i) => i.open?.waitingForMe)
    .sort((a, b) => {
      const x = time(a);
      const y = time(b);
      return x === y ? compareItems(a, b) : x - y;
    });
}
