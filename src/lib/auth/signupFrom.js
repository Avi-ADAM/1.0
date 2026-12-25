/**
 * What a signup's `?from=` says about why the visitor came, and where the
 * email confirmation should land them (PLAN_CONVERSION_FUNNEL C2.1–C2.2).
 *
 * Every track page adds `?from=<its path>` to its "start" link
 * (`registerHref`), and a public page a guest was reading (a rikma, an open
 * mission, a gift) sends its own path. Until now nobody read it: everyone
 * landed in the same onboarding, and someone who signed up to apply to one
 * mission had to find it again.
 *
 * Three kinds of answer:
 *   - a track page → the onboarding branch that track is about
 *     (provider / founder / business), skipping the "who are you" screen the
 *     visitor already answered by choosing the page;
 *   - a public page of ours → back to that page, signed in;
 *   - anything else → null, and the ordinary onboarding.
 *
 * Only paths of this app are accepted (never a url); /hascama stores the
 * answer in the `reg_next` cookie, which /confirm-email re-checks anyway.
 */

/** @typedef {'provider' | 'founder' | 'business' | 'return'} SignupTrack */

/** @type {Record<Exclude<SignupTrack, 'return'>, string[]>} */
const TRACK_PAGES = {
  provider: ['/join', '/freelance', '/flexible-work', '/no-boss', '/its-yours', '/why', '/uses'],
  founder: ['/vision', '/partnership', '/structure', '/broken-deal', '/split-profits', '/partner-not-contributing'],
  business: ['/shop']
};

/** @type {Record<Exclude<SignupTrack, 'return'>, string>} */
const TRACK_LANDING = {
  provider: '/onboard/provider',
  founder: '/onboard/business',
  business: '/onboard/business'
};

/**
 * Public pages a guest reads and may sign up from. A page behind a session
 * (/lev, /moach) is not here: a new account returning there would skip the
 * onboarding for a screen that is empty without it.
 */
const RETURN_PREFIXES = ['/project/', '/r/', '/availableMission/', '/availiableResorce/', '/gift/', '/wish/', '/maagad/', '/plugins/'];

/**
 * Return pages that greet a member who has just signed up (`?joined=1`): an
 * open mission opens on its application, ready, so the step they signed up
 * for is one click away (C4.2). It is never sent by itself.
 */
const GREETS_NEW_MEMBER = ['/availableMission/'];

/** `/x?a=1#h` → `/x?a=1&joined=1#h` */
function markJoined(/** @type {string} */ value) {
  const hashAt = value.indexOf('#');
  const base = hashAt < 0 ? value : value.slice(0, hashAt);
  const hash = hashAt < 0 ? '' : value.slice(hashAt);
  return `${base}${base.includes('?') ? '&' : '?'}joined=1${hash}`;
}

/**
 * @param {unknown} raw - the `?from=` value as it arrived
 * @returns {{ track: SignupTrack, landing: string } | null}
 */
export function signupFromOf(raw) {
  if (typeof raw !== 'string') return null;
  let value = raw.trim();
  if (!value) return null;
  // A scheme, a protocol-relative `//host` or a backslash is never a path of ours.
  if (/^[a-z][a-z0-9+.-]*:/i.test(value) || /^[\/\\]{2}/.test(value) || value.includes('\\')) return null;
  // Older callers send it without the leading slash (`gift/12`, `availableMission/5`).
  if (!value.startsWith('/')) value = `/${value}`;

  const path = value.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  for (const [track, pages] of Object.entries(TRACK_PAGES)) {
    if (pages.includes(path)) {
      const t = /** @type {Exclude<SignupTrack, 'return'>} */ (track);
      return { track: t, landing: TRACK_LANDING[t] };
    }
  }
  if (RETURN_PREFIXES.some((p) => path.startsWith(p) && path.length > p.length)) {
    const greets = GREETS_NEW_MEMBER.some((p) => path.startsWith(p));
    return { track: 'return', landing: greets ? markJoined(value) : value };
  }
  return null;
}
