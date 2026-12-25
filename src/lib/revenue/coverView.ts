/**
 * What a split screen says about the two steps of a split
 * (docs/inprogress/PLAN_COVER_THEN_SURPLUS.md §7.1). Pure; the amounts are
 * `coverSplit`'s.
 */

import { memberKey } from './coverSplit';
import { rikmaKey } from './memberShares';

export type CoverSteps = {
  /** What everyone together was missing before this income. */
  need: number;
  /** How much of the income covers it, and how much is left beyond it. */
  cover: number;
  surplus: number;
};

/**
 * - `covered`: nothing was missing, so all of it is surplus;
 * - `over`: everything is covered now, and something is left;
 * - `exact`: everything is covered now, to the cent;
 * - `short`: the income covers a part.
 */
export type CoverStage = 'covered' | 'over' | 'exact' | 'short';

export function coverStage({ need, cover, surplus }: CoverSteps): CoverStage {
  if (need <= 0) return 'covered';
  if (surplus > 0) return 'over';
  return cover >= need ? 'exact' : 'short';
}

/** The part of what was missing that is covered now, in percent. Never says 100 while something is missing. */
export function coverPercent({ need, cover }: CoverSteps): number {
  if (need <= 0) return 100;
  const p = (100 * cover) / need;
  return p >= 10 ? Math.floor(p) : Number(p.toPrecision(2));
}

/** Whose key in `covered` a row of the shares page is: a member's, or a partner rikma's. */
export const coverKeyOf = (m: { uid: string | number; rikmaId?: string | null }): string =>
  m.rikmaId ? rikmaKey(m.rikmaId) : memberKey(m.uid);

/** One person's line of the calculation: brought, covered before, still missing. */
export function coverLine(value: number, before: number | undefined) {
  const had = Math.min(value, Math.max(0, before ?? 0));
  return { value, before: had, missing: Math.max(0, value - had) };
}
