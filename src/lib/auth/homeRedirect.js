const SAYS_NOTHING = /^(?:lang|theme|utm_\w+|fbclid|gclid)$/;

/**
 * Whether `/` sends this visitor on to their own home instead of rendering the
 * marketing page (docs/inprogress/PLAN_DISCOVERY_NETWORK.md §8.3).
 *
 * Only a signed-in visitor on a bare `/`. A query string keeps the page:
 * `?home=1` is the deliberate "show me the public page", and `?from=` is the
 * signup hand-off (`signupHrefFor`), which must never be skipped. What says
 * nothing about the page does not count: the language, which the site itself
 * stamps on every link outside Hebrew (`$lib/i18n/href.js`), the theme, and the
 * tags a newsletter or an ad adds.
 *
 * @param {{ loggedIn: boolean, search: string }} visit
 * @param {string} home - where this member lands (the hub, or /concierge for a customer)
 * @returns {string | null} the redirect target, or null to render `/`
 */
export function homeRedirectFor({ loggedIn, search }, home) {
  if (!loggedIn) return null;
  const asks = [...new URLSearchParams(search).keys()].some((key) => !SAYS_NOTHING.test(key));
  return asks ? null : home;
}
