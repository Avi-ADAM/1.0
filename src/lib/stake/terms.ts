/**
 * The terms a partner rikma brings into a host (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md §2.2).
 *
 * A stake enters as a resource: what it is, how it is counted (`kindOf`), its
 * price, and for a time-bound resource the period. Every negotiation round
 * carries the WHOLE set of terms — that is what makes a counter a counter-offer
 * ("not ₪8,000 a month, ₪6,000") instead of a refusal. Rounds ride the
 * Decision's existing `negoarch` component with `mode: 'keep'`.
 */

import { RESOURCE_KINDS, isTimed, type ResourceKind } from '$lib/resources/kinds';
import { resourceValue } from '$lib/resources/value';

export const STAKE_KINDS = RESOURCE_KINDS;
export type StakeKindOf = ResourceKind;

export type StakeTerms = {
  name: string;
  descrip?: string | null;
  kindOf: StakeKindOf;
  /** Price — of one unit, per day / month / year when counted so; the whole value for `total` and `rent`. */
  price: number;
  /** Quantity. Required for `perUnit`; none is one for `daily`, `monthly` and `yearly`. */
  hm?: number | null;
  /** Period, for `daily`, `monthly` and `yearly`. */
  start?: string | null;
  end?: string | null;
};

export type StakeRound = StakeTerms & {
  ordern: number;
  why?: string | null;
  proposedById?: string | null;
  zman?: string | null;
};

export type StakeVot = { userId: string; order: number; what: boolean; zman?: string | null; viaProject?: string | null };

export function normalizeStakeTerms(t: Partial<StakeTerms> | null | undefined): StakeTerms {
  const kindOf = (STAKE_KINDS as readonly string[]).includes(String(t?.kindOf)) ? (t!.kindOf as StakeKindOf) : 'total';
  const price = Number(t?.price);
  const hm = t?.hm == null || t?.hm === ('' as unknown) ? null : Number(t.hm);
  return {
    name: String(t?.name ?? '').trim(),
    descrip: t?.descrip ? String(t.descrip) : null,
    kindOf,
    price: Number.isFinite(price) ? price : 0,
    hm: hm != null && Number.isFinite(hm) ? hm : null,
    start: t?.start ? String(t.start) : null,
    end: t?.end ? String(t.end) : null
  };
}

/** What is wrong with these terms, or null. Keys are i18n keys under `stake.errors`. */
export function stakeTermsProblem(t: StakeTerms): string | null {
  if (!t.name) return 'nameRequired';
  if (!(t.price > 0)) return 'priceRequired';
  if (t.kindOf === 'perUnit' && !(Number(t.hm) > 0)) return 'quantityRequired';
  if (isTimed(t.kindOf)) {
    if (!t.start || !t.end) return 'periodRequired';
    // One day may start and end on the same date.
    const length = new Date(t.end).getTime() - new Date(t.start).getTime();
    if (t.kindOf === 'daily' ? length < 0 : length <= 0) return 'periodOrder';
  }
  return null;
}

/**
 * The value the resource adds to the host — the same arithmetic `voteOnMaap`
 * uses when any resource is received ($lib/resources/value), so a rikma's resource and a person's
 * resource with the same terms are worth the same.
 */
export function stakeValue(t: StakeTerms): number {
  return resourceValue({ kindOf: t.kindOf, price: t.price, units: t.hm, start: t.start, end: t.end });
}

/** The round on the table: the highest `ordern` (1 when there is only the proposal). */
export function standingRound(rounds: readonly StakeRound[]): StakeRound | null {
  let best: StakeRound | null = null;
  for (const r of rounds) if (!best || r.ordern > best.ordern) best = r;
  return best;
}

/** Who signed a given round. A vote belongs to its round; signing round 1 says nothing about round 2. */
export function signedOn(vots: readonly StakeVot[], order: number): string[] {
  return Array.from(new Set(vots.filter((v) => Number(v.order) === order && v.what !== false).map((v) => String(v.userId))));
}
