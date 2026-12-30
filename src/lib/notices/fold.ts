/**
 * The heart, read the way a person reads it (docs/inprogress/PLAN_INSIDE_EXPERIENCE.md
 * I1 + I2).
 *
 * Two things the deck got wrong for anyone with more than a handful of items:
 *
 *   - **Every monthly cycle of one recurring resource was its own card.** Two
 *     stipends four months behind were eight cards, each with the same name,
 *     the same five-year projection and the same "only after the responsible
 *     member reports" footer. The hub already folds them ("×6",
 *     `src/lib/notices/hub.ts`) and links the page that signs them together
 *     (`/moach/[pid]/cycles/[engine]`, PLAN_CONVERSION_FUNNEL C1.2). The heart
 *     now does the same: one card stands for the resource, and says how many
 *     more cycles wait behind it.
 *
 *   - **Cards with nothing for me to do came first.** A transfer I already
 *     confirmed sent kept `pl: 1` and opened the deck. A cycle nobody can sign
 *     until its responsible member reports sat in the pending band. Both now
 *     sit with the cards I already voted on (`waitsOnOthers`), after everything
 *     that waits for me.
 *
 * Nothing here decides anything: each cycle stays its own vote, and a folded
 * cycle is one click away on the cycles page. Pure, so the hub, the digest and
 * the MCP tool can read the same answer.
 */

import { cyclesHref } from './links';

type Item = Record<string, any>;

/** What a folded card carries on top of the cycle it stands for. */
export interface Folded {
  foldedCycles?: number;
  foldedCyclesHref?: string | null;
}

/**
 * My part of this item is done, or cannot start yet: what is left waits for
 * somebody else.
 */
export function waitsOnOthers(item: Item): boolean {
  if (!item) return false;
  if (item.ani === 'vidu') {
    // A transfer: the sender confirms sending, the receiver confirms receiving.
    if (item.kind === 'send') return item.senderconf === true;
    if (item.kind === 'recive') return item.confirmed === true;
    return false;
  }
  if (item.ani === 'wegets' && item.isRecurringCycle === true) {
    const responsible = String(item.responsibleUserId ?? '');
    const me = String(item.myid ?? '');
    // Until the responsible member reports the month's amount nobody else can
    // approve it (`cycleSign.ts`, `voteOnMaap`).
    return !!responsible && responsible !== me && item.cycleReported !== true;
  }
  // A one-off resource on its way: nothing to approve until it is said to be brought.
  if (item.ani === 'wegets' && item.delivery?.stage === 'waiting') {
    return String(item.giverId ?? '') !== String(item.myid ?? '');
  }
  return false;
}

/** Can I act on this cycle now (`voteOnMaap` would take my vote)? */
function actionable(item: Item): boolean {
  return item.already !== true && !waitsOnOthers(item);
}

const cycleNo = (item: Item): number => {
  const n = Number(item.cycleIndex);
  return Number.isFinite(n) ? n : Infinity;
};

/**
 * Fold every recurring-resource cycle into one card per resource
 * (`mashabetahalichId`). The card kept is the oldest cycle I can sign now, or
 * else the oldest cycle; it carries `foldedCycles` (how many more) and
 * `foldedCyclesHref` (where they are signed together). Order is preserved: the
 * kept card stays where it was in the sorted list.
 */
export function foldRecurringCycles<T extends Item>(items: T[]): Array<T & Folded> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const engine = foldKey(item);
    if (!engine) continue;
    const list = groups.get(engine);
    if (list) list.push(item);
    else groups.set(engine, [item]);
  }

  const keep = new Map<string, T & Folded>();
  for (const [engine, list] of groups) {
    if (list.length < 2) continue;
    const ordered = [...list].sort((a, b) => cycleNo(a) - cycleNo(b));
    const head = ordered.find(actionable) ?? ordered[0];
    keep.set(engine, {
      ...head,
      foldedCycles: list.length - 1,
      foldedCyclesHref: head.projectId ? cyclesHref(head.projectId, engine) : null
    });
  }
  if (keep.size === 0) return items;

  const out: Array<T & Folded> = [];
  const placed = new Set<string>();
  for (const item of items) {
    const engine = foldKey(item);
    const folded = engine ? keep.get(engine) : undefined;
    if (!engine || !folded) {
      out.push(item);
      continue;
    }
    // The group's card goes where its first member sat in the sorted list.
    if (placed.has(engine)) continue;
    placed.add(engine);
    out.push(folded);
  }
  return out;
}

function foldKey(item: Item): string | null {
  if (item?.ani !== 'wegets' || item.isRecurringCycle !== true) return null;
  const engine = item.mashabetahalichId;
  return engine != null && String(engine) !== '' ? String(engine) : null;
}
