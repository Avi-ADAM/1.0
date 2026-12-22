/**
 * Where a guest who opened a members-only page goes — decided before any load runs.
 *
 * `(reg)/+layout.server.js` redirects a guest too, but SvelteKit starts a
 * layout's load and the page's in parallel: the redirect won, and meanwhile the
 * page's own load had already sent its member-only reads as a guest. Every such
 * visit was a handful of refused calls in the log ("Principal kind "anonymous"
 * is not allowed to run …") and work for nothing. Asked once here, from the
 * hook, it covers every page of the group, the ones not written yet included.
 *
 * The question is the layout's own (`tok`, not `uid`): a member whose identity
 * could not be checked this time is not a guest.
 */
const MEMBERS_ONLY = '/(reg)/';

/**
 * @param {{ routeId: string | null | undefined, tok: unknown, pathname: string }} visit
 * @returns {string | null} the sign-in address with a way back, or null to go on
 */
export function guestLoginPath({ routeId, tok, pathname }) {
  if (tok || !routeId?.startsWith(MEMBERS_ONLY)) return null;
  return `/login?from=${pathname}`;
}
