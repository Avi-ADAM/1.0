/**
 * What is held back from the public until somebody decided about it (PLAN_REPORTS §6.2).
 *
 * The whole list is a handful of rows, so every process keeps it and asks again when it is
 * half a minute old. `isHeld` is a plain function on purpose: the listings, the map, the API
 * and the MCP tools ask it in the middle of a filter. $hooks.server refreshes the list.
 *
 * A read that failed keeps what was known: an outage must not bring back what was hidden.
 */
export type HeldItem = { caseId: string; authors: string[] };
type Row = { id: string | number; attributes?: { itemType?: string; itemId?: string; authors?: unknown; status?: string; heldUntil?: string | null } };

const FRESH_MS = 30_000;
let held = new Map<string, HeldItem & { until: number }>();
let readAt = 0;
let reading: Promise<void> | null = null;

const live = (h: { until: number } | undefined, now = Date.now()) => !!h && h.until > now;

export function heldItem(type: string, id: string | number | null | undefined): HeldItem | null {
  const h = held.get(`${type}:${id}`);
  return live(h) ? h! : null;
}

export const isHeld = (type: string, id: string | number | null | undefined): boolean => heldItem(type, id) !== null;

/** Nodes, cards or map items: anything with an `id`. */
export const withoutHeld = <T extends { id: string | number }>(type: string, list: T[]): T[] =>
  held.size ? list.filter((n) => !isHeld(type, n?.id)) : list;

export function heldUntilOf(a: { status?: string | null; heldUntil?: string | null }): number {
  // Decided to stay hidden: no end. Otherwise a hold with no decision ends by itself.
  return a.status === 'closed' || !a.heldUntil ? Infinity : Date.parse(a.heldUntil);
}

export function setHeld(rows: Row[]): void {
  held = new Map(
    rows.map((r) => {
      const a = r.attributes ?? {};
      return [
        `${a.itemType}:${a.itemId}`,
        { caseId: String(r.id), authors: Array.isArray(a.authors) ? a.authors.map(String) : [], until: heldUntilOf(a) }
      ];
    })
  );
  readAt = Date.now();
}

/** So the person who decided sees it at once. The other processes follow within half a minute. */
export const forgetHeldAge = (): void => void (readAt = 0);

/**
 * Asks again when the list is old. Only the first read of a process is worth waiting for, and
 * not for long; after it the old list serves while the new one is on its way.
 */
export async function refreshHeld(read: (start: number) => Promise<Row[]>, waitMs = 1500): Promise<void> {
  if (Date.now() - readAt < FRESH_MS) return;
  const first = readAt === 0;
  reading ??= (async () => {
    const rows: Row[] = [];
    for (let start = 0; start < 2000; start += 100) {
      const page = await read(start);
      rows.push(...page);
      if (page.length < 100) break;
    }
    setHeld(rows);
  })()
    .catch((e) => {
      console.error('[held] the list was not read; keeping the last one', e);
      // Asked again in a while, not on every request.
      readAt = Date.now() - FRESH_MS + 5_000;
    })
    .finally(() => (reading = null));
  if (first) await Promise.race([reading, new Promise((r) => setTimeout(r, waitMs))]);
}
