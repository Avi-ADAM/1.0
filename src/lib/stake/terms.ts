/**
 * The terms a partner rikma brings into a host (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md §2.2).
 *
 * A stake enters as a resource: what it is, how it is counted (`kindOf`), its
 * price, and for a time-bound resource the period. Every negotiation round
 * carries the WHOLE set of terms — that is what makes a counter a counter-offer
 * ("not ₪8,000 a month, ₪6,000") instead of a refusal. Rounds ride the
 * Decision's existing `negoarch` component with `mode: 'keep'`.
 */

export const STAKE_KINDS = ['total', 'monthly', 'yearly', 'perUnit', 'rent'] as const;
export type StakeKindOf = (typeof STAKE_KINDS)[number];

export type StakeTerms = {
  name: string;
  descrip?: string | null;
  kindOf: StakeKindOf;
  /** Price — per unit / per month / per year, or the whole value for `total` and `rent`. */
  price: number;
  /** Quantity, for `perUnit`. */
  hm?: number | null;
  /** Period, for `monthly` and `yearly`. */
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
  if (t.kindOf === 'monthly' || t.kindOf === 'yearly') {
    if (!t.start || !t.end) return 'periodRequired';
    if (new Date(t.end).getTime() <= new Date(t.start).getTime()) return 'periodOrder';
  }
  return null;
}

const MS_PER_YEAR = 1000 * 60 * 60 * 24 * 365.25;

/**
 * The value the resource adds to the host — the same arithmetic `voteOnMaap`
 * uses when any resource is received, so a rikma's resource and a person's
 * resource with the same terms are worth the same.
 */
export function stakeValue(t: StakeTerms): number {
  const price = Number(t.price) || 0;
  if (t.kindOf === 'perUnit') return price * (Number(t.hm) || 0);
  if ((t.kindOf === 'monthly' || t.kindOf === 'yearly') && t.start && t.end) {
    const span = new Date(t.end).getTime() - new Date(t.start).getTime();
    if (!(span > 0)) return 0;
    return t.kindOf === 'monthly' ? price * (span / (MS_PER_YEAR / 12)) : price * (span / MS_PER_YEAR);
  }
  return price;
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
