/**
 * The queue, read in the order a person acts on it
 * (docs/inprogress/PLAN_INNER_PAGES.md P2, PLAN_INSIDE_EXPERIENCE I1).
 *
 * Three questions, in this order:
 *
 *   1. **Only you can** (`mine`): something waits for my signature and nothing
 *      will move without it — no clock, or a clock that already ran out.
 *   2. **Closes without you** (`silence`): it waits for me too, but the rikma's
 *      restime is running, so silence approves the version on the table.
 *   3. **Offered to you** (`offer`): a mission or resource the matching found
 *      for me. It waits for nobody, so it comes after what does — but it is
 *      new, so it is a sentence on top and not a row lost further down.
 *   4. **Waiting on others**: I did my part, or my part cannot start yet.
 *
 * Pure, so the hub and every view of the heart band the same way. Nothing here
 * decides anything: a band only says what happens if nobody answers.
 */

import { rowIsActionable } from '$lib/components/lev/cards/cardKinds.js';
import { levNotice } from './lev';
import { compareNotices } from './order';
import type { Notice } from './types';

export type QueueBand = 'mine' | 'silence' | 'offer';

/** A match suggestion (`meData` mission, `huca` resource): an offer to me, not a vote. */
const SUGGESTION_KINDS: ReadonlySet<string> = new Set(['meData', 'huca']);

const BAND_ORDER: Record<QueueBand, number> = { mine: 0, silence: 1, offer: 2 };

/** Which band a notice sits in. */
export function noticeBand(n: Notice): QueueBand {
  if (SUGGESTION_KINDS.has(n.kind)) return 'offer';
  return n.clockRuns ? 'silence' : 'mine';
}

/** `mine`, then `silence`, then `offer`; inside a band, `compareNotices` (urgent, nearest deadline, oldest). */
export function compareByBand(a: Notice, b: Notice): number {
  return BAND_ORDER[noticeBand(a)] - BAND_ORDER[noticeBand(b)] || compareNotices(a, b);
}

/** Split a list into the bands, keeping its order inside each. */
export function splitByBand<T extends Notice>(list: T[]): Record<QueueBand, T[]> {
  const out: Record<QueueBand, T[]> = { mine: [], silence: [], offer: [] };
  for (const n of list) out[noticeBand(n)].push(n);
  return out;
}

/**
 * The heart's items, sorted into what the list shows:
 *
 *   - `notices` — every item that waits for me or was offered to me, as its
 *                 sentence (bands 1–3);
 *   - `doing`   — what I hold, with nothing to sign: a running timer, a
 *                 mission in progress, a welcome;
 *   - `others`  — band 3: I already signed, or it waits for someone else first.
 *
 * Every item lands in exactly one of them, in the order it came.
 */
export function levQueue<T extends Record<string, any>>(
  rows: T[],
  now: number = Date.now()
): { notices: Notice[]; doing: T[]; others: T[] } {
  const notices: Notice[] = [];
  const doing: T[] = [];
  const others: T[] = [];
  for (const row of rows ?? []) {
    if (!rowIsActionable(row)) {
      others.push(row);
      continue;
    }
    const n = levNotice(row, now);
    if (n) notices.push(n);
    else doing.push(row);
  }
  return { notices, doing, others };
}
