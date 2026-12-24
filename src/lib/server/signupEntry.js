import { redirect } from '@sveltejs/kit';
import {
  CONCIERGE_LANDING,
  isConciergeIntent,
  REG_INTENT_COOKIE,
  REG_NEXT_COOKIE,
  setConciergeIntent
} from '$lib/concierge/regIntent.js';
import { DEFAULT_REDIRECT, signupReturnTarget } from '$lib/auth/redirectTarget.js';
import { signupFromOf } from '$lib/auth/signupFrom.js';
import { EVENT_SIGNUP_COOKIE } from '$lib/server/events/signupCookie.js';

/**
 * What a link into the signup carries, kept until the signup needs it.
 *
 * Every link that ever pointed at /hascama still arrives here (that address
 * redirects with its whole query), so each parameter means what it meant there:
 *
 *   ?invite=  an email-bound meeting invitation: imported once the account
 *             exists (see importInvitedMeeting);
 *   ?event=   a rikma event's registrant (PLAN_EVENTS_WEBINARS W4): the new
 *             account is linked back to that registration and its lead;
 *   ?next=    where the email confirmation returns to: the consent page of an
 *             agent's OAuth window (PLAN_AI_SIGNUP_CONCIERGE §5.2) or the
 *             sister site the visitor came from;
 *   ?intent=concierge  came to order something: straight to the wish after the
 *             confirmation (regIntent.js);
 *   ?from=    the page they came from (PLAN_CONVERSION_FUNNEL C2.1-C2.2).
 *
 * The signup crosses a form post and a mailbox, so they ride cookies.
 *
 * @param {{ url: URL, cookies: import('@sveltejs/kit').Cookies, agent?: boolean }} event
 * @returns {{ concierge: boolean, track: import('$lib/auth/signupFrom.js').SignupTrack | null }}
 */
export function keepSignupParams({ url, cookies, agent = false }) {
  const day = /** @type {const} */ ({
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: url.protocol === 'https:',
    maxAge: 60 * 60 * 24
  });

  // A path of ours, or an absolute url on another 1lev1 host; never anything else.
  const next = signupReturnTarget(url.searchParams.get('next'), url.hostname);
  if (next) cookies.set(REG_NEXT_COOKIE, next, day);

  const invite = url.searchParams.get('invite');
  if (invite) {
    cookies.set('invite_token', invite, {
      path: '/',
      httpOnly: true,
      secure: import.meta.env.PROD,
      sameSite: 'lax',
      maxAge: 60 * 60 // 1 hour, long enough to finish signup
    });
  }

  // Shape-checked only; the token itself is verified when it is used.
  const eventToken = url.searchParams.get('event');
  if (eventToken && /^[A-Za-z0-9_-]{20,100}$/.test(eventToken)) {
    cookies.set(EVENT_SIGNUP_COOKIE, eventToken, day);
  }

  let concierge = isConciergeIntent(cookies.get(REG_INTENT_COOKIE));
  if (isConciergeIntent(url.searchParams.get('intent'))) {
    setConciergeIntent(cookies, url);
    concierge = true;
  }

  // An explicit `next` and a customer's order both outrank `from`.
  if (!next && !concierge && !agent) {
    const from = signupFromOf(url.searchParams.get('from'));
    if (from) {
      cookies.set(REG_NEXT_COOKIE, from.landing, day);
      return { concierge, track: from.track };
    }
  }
  return { concierge, track: null };
}

/**
 * A signed-in member who opened a signup link has nothing to sign up for:
 * straight to where the link was going.
 *
 * @param {URL} url
 * @returns {never}
 */
export function sendMemberOn(url) {
  const q = url.searchParams;
  const next = signupReturnTarget(q.get('next'), url.hostname);
  if (next) redirect(303, next, { external: true });
  if (isConciergeIntent(q.get('intent'))) redirect(303, CONCIERGE_LANDING);
  const from = signupFromOf(q.get('from'));
  // A public page: back to it, without the "you have just joined" greeting.
  redirect(303, from?.track === 'return' ? from.landing.replace(/([?&])joined=1(?=#|$)/, '') : DEFAULT_REDIRECT);
}
