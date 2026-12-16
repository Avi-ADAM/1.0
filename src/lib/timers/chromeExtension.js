/**
 * The 1lev1 Timer Chrome extension (extensions/chrome-timer) — where to get it
 * and who can use it. Pure, no I/O.
 *
 * The invitations to install it (ChromeTimerInvite.svelte) read everything from
 * here, so a new store address or a new rule about who sees the invitation is
 * one edit.
 */

/** The Chrome Web Store item id (Developer Dashboard → item). */
export const CHROME_EXTENSION_ID = 'kmdneolgcggehemdphnpifedoojegpph';

/** The public listing. The store localises it from the browser's own language. */
export const CHROME_EXTENSION_URL = `https://chromewebstore.google.com/detail/1lev1-timer/${CHROME_EXTENSION_ID}`;

/**
 * The listing with `utm_source`, which the Developer Dashboard reports per
 * source — so each place on the site that invites can be told apart.
 *
 * @param {string} [source] a short placement name, `download`, `timers`, …
 */
export function chromeExtensionUrl(source) {
  if (!source || !/^[a-z0-9-]{1,40}$/.test(source)) return CHROME_EXTENSION_URL;
  return `${CHROME_EXTENSION_URL}?utm_source=1lev1-${source}`;
}

/**
 * localStorage key: the member closed the invitation ("I have it" / ✕). Only
 * the optional nudges (timers page, mission page) honour it; the download page
 * and the footer always list the extension.
 */
export const CHROME_INVITE_DISMISSED_KEY = 'chromeTimerInviteDismissed';

/**
 * Whether this browser can install a Chrome Web Store extension: a Chromium
 * browser on a computer (Chrome, Edge, Brave, Opera, Vivaldi…). Phones and
 * tablets, Firefox and Safari cannot, and inside our own apps (the Windows
 * WebView, the mobile build) there is no toolbar to put it on — the caller
 * passes `inApp` for that.
 *
 * @param {string | undefined | null} userAgent
 * @param {{ brands?: { brand: string }[], mobile?: boolean } | undefined | null} [uaData] `navigator.userAgentData`
 * @returns {boolean}
 */
export function canInstallChromeExtension(userAgent, uaData) {
  const ua = userAgent || '';
  if (uaData && Array.isArray(uaData.brands) && uaData.brands.length > 0) {
    if (uaData.mobile) return false;
    return uaData.brands.some((b) => /chromium|google chrome|microsoft edge/i.test(b?.brand || ''));
  }
  // No Client Hints (older Chromium, Firefox, Safari): read the user agent.
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return false;
  if (/Firefox|FxiOS/i.test(ua)) return false;
  return /\b(Chrome|Chromium|Edg|OPR)\//.test(ua);
}
