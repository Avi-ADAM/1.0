/**
 * Does a proposed resource (`Pmash`) already have someone who brings it?
 *
 * A member who proposes what they bring themselves gets, with the proposal, a
 * candidacy (`askm`) or — when it was handed over already — an application
 * (`maap`), and either one goes on to be registered on its own. So when the
 * rikma approves such a proposal there is nobody left to look for: opening the
 * resource to others would offer the same thing twice, and could book it twice.
 *
 * `isSelfProposal` alone does not say it: a product's recipe marks a proposal
 * for a member without opening anything for them, and that one still has to be
 * published to be answered.
 */
export function hasGiver(pmash: Record<string, any> | null | undefined): boolean {
  return Boolean(pmash?.askm?.data?.id || pmash?.maap?.data?.id);
}
