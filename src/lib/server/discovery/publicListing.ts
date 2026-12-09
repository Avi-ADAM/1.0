/**
 * What a public directory offers a visitor — the rules the catalog review of
 * 2026-12-06 asked for (docs/inprogress/PLAN_CONVERSION_FUNNEL.md C0). Pure.
 *
 * None of these edit a member's data. They decide what a stranger browsing the
 * directories is shown: a description field a broken form filled with the word
 * "undefined" is not a description, a mission whose end date passed is not an
 * offer anymore, and five copies of one opening read as one opening with five
 * seats. Members still see everything in their own rikma.
 */

const JUNK = new Set(['undefined', 'null', 'nan', '[object object]']);

/** Text nobody wrote: what a broken form saved instead of nothing. */
export function isJunkText(text: unknown): boolean {
  if (typeof text !== 'string') return true;
  const s = text.trim().toLowerCase();
  return s === '' || JUNK.has(s);
}

/**
 * An open mission past its end date. `OpenMission.dates` is the date the
 * mission ends — `createMission` writes `dateEnd` there, the gantt draws it as
 * the bar's end; `sqadualed` is the start and does not expire anything.
 * A missing or unreadable date never expires.
 */
export function isPastEnd(dates: unknown, now: number = Date.now()): boolean {
  if (typeof dates !== 'string' || !dates) return false;
  const t = Date.parse(dates);
  return Number.isFinite(t) && t < now;
}

/**
 * Identical openings — same rikma, same name, same description — as one entry
 * that says how many there are (`seats`) and keeps every id (`ids`). The first
 * of each group stands for it, in the list's own order. A rikma may open the
 * same mission for several people on purpose; repeating the card five times is
 * what made a directory look neglected.
 */
export function groupIdentical<T extends { id: string }>(
  list: T[],
  keyOf: (item: T) => string
): Array<T & { seats: number; ids: string[] }> {
  const out: Array<T & { seats: number; ids: string[] }> = [];
  const byKey = new Map<string, T & { seats: number; ids: string[] }>();
  for (const item of list) {
    const key = keyOf(item);
    const seen = byKey.get(key);
    if (seen) {
      seen.seats += 1;
      seen.ids.push(item.id);
      continue;
    }
    const entry = { ...item, seats: 1, ids: [item.id] };
    byKey.set(key, entry);
    out.push(entry);
  }
  return out;
}

/**
 * Most recently active first (C0.6). A quiet rikma of a real member is never
 * hidden for being quiet — it only sorts lower. Undated rows go last, and ties
 * keep the list's own order (Array.prototype.sort is stable).
 */
export function byRecentActivity(
  a: { lastActiveAt?: string | null; createdAt?: string | null },
  b: { lastActiveAt?: string | null; createdAt?: string | null }
): number {
  const at = (x: typeof a) => {
    const t = Date.parse(x.lastActiveAt ?? x.createdAt ?? '');
    return Number.isFinite(t) ? t : -Infinity;
  };
  const d = at(b) - at(a);
  return Number.isNaN(d) ? 0 : d;
}

/** The grouping key of an opening: rikma, name and description, case and spacing aside. */
export function openingKey(projectId: unknown, name: unknown, description: unknown): string {
  const norm = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().toLowerCase() : '');
  return `${norm(String(projectId ?? ''))}\u0000${norm(name)}\u0000${norm(description)}`;
}
