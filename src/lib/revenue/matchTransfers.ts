/**
 * Who hands money to whom so that everyone ends with their fair share — the
 * greedy matching every split runs on: the split screen (`prPr/whowhat`), its
 * preview on the sales page (`splitPreview`) and the scheduled run
 * (`planAutoSplit`). Pure.
 *
 * Largest surplus first, each time to the largest need. A receiver is a member,
 * or a partner rikma (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md §1.3): a rikma holds no
 * sales of the host's, so its whole share is a need, and its legs are written in
 * whole cents that add up to exactly that share — the row is what the partner's
 * own books will record.
 */

export type TransferGiver<T> = { of: T; id: string | number; give: number };
export type TransferReceiver<T> = {
  of: T;
  /** Same namespace as the givers' for a member; anything else for a rikma. */
  id: string | number;
  need: number;
  /** Not a member of the rikma being split: nobody "is" this receiver. */
  outside?: boolean;
};
export type TransferLeg<G, R> = { from: G; to: R; amount: number };

/** Below a cent there is nothing to hand over. */
const CENT = 0.01;
export const roundCents = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function matchTransfers<G, R>(
  givers: readonly TransferGiver<G>[],
  receivers: readonly TransferReceiver<R>[]
): TransferLeg<G, R>[] {
  const recv = receivers
    .map((r) => ({ ...r, asked: r.need, legs: [] as TransferLeg<G, R>[] }))
    .filter((r) => r.need > CENT)
    .sort((a, b) => b.need - a.need);
  const give = givers.filter((g) => g.give > CENT).sort((a, b) => b.give - a.give);

  const legs: TransferLeg<G, R>[] = [];
  for (const g of give) {
    let remaining = g.give;
    for (const r of recv) {
      if (remaining <= CENT || r.need <= CENT) continue;
      if (!r.outside && String(g.id) === String(r.id)) continue; // nobody pays themself
      const amount = Math.min(remaining, r.need);
      if (amount <= CENT) continue;
      const leg = { from: g.of, to: r.of, amount };
      legs.push(leg);
      r.legs.push(leg);
      remaining -= amount;
      r.need -= amount;
    }
  }

  for (const r of recv) if (r.outside) toExactCents(r.legs, r.asked);
  return legs;
}

/**
 * Whole cents on every leg, the last one carrying what rounding left. When the
 * givers covered the need (to the cent) the legs add up to the need itself;
 * when they could not, to what they did cover.
 */
function toExactCents(legs: { amount: number }[], asked: number) {
  if (!legs.length) return;
  const covered = legs.reduce((s, l) => s + l.amount, 0);
  const target = roundCents(asked - covered <= CENT ? asked : covered);
  let written = 0;
  for (const leg of legs.slice(0, -1)) {
    leg.amount = roundCents(leg.amount);
    written += leg.amount;
  }
  legs[legs.length - 1].amount = roundCents(target - written);
}
