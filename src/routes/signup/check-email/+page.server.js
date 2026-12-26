/**
 * The worldwide agreement is offered here, once the account is open: never as
 * a step of the signup. Whoever arrived from its site has signed it already
 * (`fpval` is the id of that signature), so they are not asked again.
 */
export function load({ cookies }) {
  return { offerAgreement: !cookies.get('fpval') };
}
