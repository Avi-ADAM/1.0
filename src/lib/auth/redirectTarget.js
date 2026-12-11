import { signupFromOf } from './signupFrom.js';

/**
 * Which `?from=` values /login may send a browser to.
 *
 * After a successful sign-in the login page does `window.location.href = from`.
 * Unchecked, that turns /login into an open redirect: `/login?from=https://evil.example`
 * carries the visitor off the instant they finish typing their password, from a
 * page that genuinely was ours — which is the whole trick.
 *
 * Two shapes are legitimate:
 *
 *   - a path inside this app (`lev/123`, `/onboard?x=1`) — what hooks.server.js,
 *     ErrorScreen and SessionExpiredBanner ask for when they want a way back;
 *   - an absolute url on the 1lev1 family of hosts — how a sister app
 *     (meetings.1lev1.com) hands over a visitor whose session it cannot renew
 *     itself. It has to be the full url: the value is used verbatim, so a bare
 *     `meetings.1lev1.com` would resolve against www.1lev1.com and 404.
 *
 * Everything else falls back to the normal landing page.
 */

/**
 * Where a missing or rejected `from` lands: the hub, the member's personal
 * manager (docs/inprogress/PLAN_DISCOVERY_NETWORK.md §8.3). It used to be /onboard,
 * which a returning member had finished long ago; the hub recognises a new
 * member by itself and offers the onboarding there (FirstSteps). A brand-new
 * signup still goes to /onboard — /confirm-email names it explicitly.
 */
export const DEFAULT_REDIRECT = '/hub';

/**
 * Hosts a signed-in visitor may be handed to. The dot in the suffix matters:
 * it is what keeps `evil1lev1.com` and `1lev1.com.evil.example` out.
 *
 * @param {string} hostname
 */
function isOwnHost(hostname) {
  const host = hostname.toLowerCase();
  return (
    host === '1lev1.com' ||
    host.endsWith('.1lev1.com') ||
    // Local development, where the sister app runs on another port. Sending a
    // visitor to their own machine is not a phishing vector.
    host === 'localhost' ||
    host === '127.0.0.1'
  );
}

/**
 * Reduce a `from` value to something safe to navigate to.
 *
 * @param {unknown} from - the raw `?from=` / form value
 * @param {string} [fallback] - used when `from` is missing or not allowed
 * @returns {string} a path relative to this app, or an absolute url on a 1lev1 host
 */
export function safeRedirectTarget(from, fallback = DEFAULT_REDIRECT) {
  if (typeof from !== 'string') return fallback;

  const value = from.trim();
  if (!value) return fallback;

  // `//evil.example` and `/\evil.example` are protocol-relative urls, not paths —
  // browsers read both slash characters the same way here, so both are refused.
  if (/^[\/\\]{2}/.test(value) || value.startsWith('\\')) return fallback;

  // A scheme means an absolute url. Anything else is a path, and a path can only
  // ever resolve against this origin.
  if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) return value;

  let url;
  try {
    url = new URL(value);
  } catch {
    return fallback;
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return fallback;
  return isOwnHost(url.hostname) ? url.href : fallback;
}

/**
 * A `from` that hands the visitor back to a sister site (meetings.1lev1.com,
 * consensus.1lev1.com): an allowed absolute url on a host other than this one.
 * Those are the visitors a signup must return — they came to use the other
 * app, not to start 1lev1's onboarding.
 *
 * @param {unknown} from - the raw value
 * @param {string} ownHostname - this request's `url.hostname`
 * @returns {string} the checked absolute url, or '' when it is not one
 */
export function sisterReturnTarget(from, ownHostname) {
  const target = safeRedirectTarget(from, '');
  if (!/^https?:\/\//i.test(target)) return '';
  const url = new URL(target);
  // localhost on another port is the sister app in development; compare the
  // origin there, not only the hostname, or it would read as "this app".
  const isLocal = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (!isLocal && url.hostname === ownHostname) return '';
  return target;
}

/**
 * Where a signup may return after the email confirmation (the `reg_next`
 * cookie): a path of ours, or a sister site's absolute url. A same-host
 * absolute url is refused rather than kept, so a stored value is always one
 * of the two shapes /confirm-email expects.
 *
 * @param {unknown} value - the raw `?next=` or the stored cookie
 * @param {string} ownHostname - this request's `url.hostname`
 * @returns {string} the checked target, or ''
 */
export function signupReturnTarget(value, ownHostname) {
  const sister = sisterReturnTarget(value, ownHostname);
  if (sister) return sister;
  const target = safeRedirectTarget(value, '');
  return target.startsWith('/') && !target.startsWith('//') ? target : '';
}

/**
 * Where /login's "sign up" button goes, given its already-checked `from`.
 *
 * A visitor who must come back somewhere — an agent's OAuth consent page, or
 * a sister site — goes to the agreement with `?next=`, which /hascama stores
 * in a cookie that the email confirmation reads (the chain crosses a client
 * `goto`, a form post and a mailbox, so a query parameter would not survive).
 * Anyone else keeps the old route through the home page.
 *
 * @param {string} from - output of safeRedirectTarget (may be '')
 * @param {string} ownHostname - this request's `url.hostname`
 */
export function signupHrefFor(from, ownHostname) {
  if (from && (from.startsWith('/mcp-connect') || sisterReturnTarget(from, ownHostname))) {
    return `/hascama?next=${encodeURIComponent(from)}`;
  }
  // A guest who was reading a public page (a rikma, an open mission) or a
  // track page: the agreement reads `from` itself and lands them back there,
  // or in their track, after the email confirmation (signupFrom.js). Through
  // the home page it was dropped.
  if (signupFromOf(from)) return `/hascama?from=${encodeURIComponent(from)}`;
  return `/${from ? `?from=${encodeURIComponent(from)}` : ''}`;
}

/**
 * "This signup is returning to the meetings app" — for wording only, never
 * for a redirect decision.
 *
 * @param {unknown} target - an already-checked return url
 */
export function isMeetingsUrl(target) {
  if (typeof target !== 'string' || !/^https?:\/\//i.test(target)) return false;
  try {
    return new URL(target).hostname.toLowerCase().startsWith('meetings.');
  } catch {
    return false;
  }
}
