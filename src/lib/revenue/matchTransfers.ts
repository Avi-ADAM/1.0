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

const CENT = 0.01;
/**
 * What rounds to no cent at all is nothing to hand over. One whole cent *is*
 * something: skipping it left a receiver short by a cent for every such giver.
 * Half a cent is also far from any whole-cent amount, so float noise in a
 * subtraction (`0.02 - 0.01`) never decides whether a cent is paid.
 */
const isNothing = (n: number) => n < CENT / 2;
export const roundCents = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function matchTransfers<G, R>(
  givers: readonly TransferGiver<G>[],
  receivers: readonly TransferReceiver<R>[]
): TransferLeg<G, R>[] {
  const recv = receivers
    .map((r) => ({ ...r, asked: r.need, legs: [] as TransferLeg<G, R>[] }))
    .filter((r) => !isNothing(r.need))
    .sort((a, b) => b.need - a.need);
  const give = givers.filter((g) => !isNothing(g.give)).sort((a, b) => b.give - a.give);

  const legs: TransferLeg<G, R>[] = [];
  for (const g of give) {
    let remaining = g.give;
    for (const r of recv) {
      if (isNothing(remaining) || isNothing(r.need)) continue;
      if (!r.outside && String(g.id) === String(r.id)) continue; // nobody pays themself
      const amount = Math.min(remaining, r.need);
      const leg = { from: g.of, to: r.of, amount };
      legs.push(leg);
      r.legs.push(leg);
      remaining -= amount;
      r.need -= amount;
    }
  }

  for (const r of recv) if (r.outside) toExactCents(r.legs, r.asked);
  // Only an amount with fractions of a cent can round to an empty leg.
  return legs.filter((l) => l.amount > 0);
}

/**
 * Whole cents on every leg: each one is what brings the running total to its own
 * rounding, so no leg goes below zero however many small ones there are. When the
 * givers covered the need (to the cent) the legs add up to the need itself;
 * when they could not, to what they did cover.
 */
function toExactCents(legs: { amount: number }[], asked: number) {
  if (!legs.length) return;
  const covered = legs.reduce((s, l) => s + l.amount, 0);
  const target = roundCents(asked - covered <= CENT ? asked : covered);
  let sum = 0;
  let written = 0;
  legs.forEach((leg, i) => {
    sum += leg.amount;
    const upTo = i === legs.length - 1 ? target : Math.min(target, roundCents(sum));
    leg.amount = roundCents(upTo - written);
    written = upTo;
  });
}
