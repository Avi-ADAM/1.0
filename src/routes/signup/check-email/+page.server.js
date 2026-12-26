import { worldwideOutcomeOf } from '$lib/server/worldwide.js';

/**
 * What became of the worldwide agreement, once the account is open. Whoever
 * joined it, or arrived with it signed, reads that it was kept; whoever met the
 * checkbox and left it empty reads nothing and is not asked again.
 *
 * It is offered here only to someone who was not asked on the way (a language
 * with no approved wording yet) and did not come from its site (`fpval` is the
 * id of a signature).
 */
export function load({ cookies }) {
  const worldwide = worldwideOutcomeOf(cookies);
  return { worldwide, offerAgreement: worldwide === 'none' && !cookies.get('fpval') };
}
