import {
  isConciergeIntent,
  REG_INTENT_COOKIE,
  REG_NEXT_COOKIE,
  setConciergeIntent
} from '$lib/concierge/regIntent.js';
import { signupReturnTarget } from '$lib/auth/redirectTarget.js';
import { signupFromOf } from '$lib/auth/signupFrom.js';
import { EVENT_SIGNUP_COOKIE } from '$lib/server/events/signupCookie.js';

/**
 * Capture an email-bound guest invitation token off the register link.
 *
 * The meetings app sends invited guests to `/hascama?invite=<signed-token>`.
 * The onboarding UI is client-driven and hops through /signup, so we stash the
 * token in a short-lived cookie here; the signup action consumes it after the
 * account is created and imports the meeting (see importInvitedMeeting).
 *
 * `?intent=concierge` marks a customer who came to order something: the
 * agreement is still theirs to sign, but after the email confirmation they go
 * straight to their wish instead of the onboarding (see regIntent.js).
 */
export async function load({ url, cookies, fetch }) {
  // An agent-prepared signup (PLAN_AI_SIGNUP_CONCIERGE §5.3): the agreement
  // and the password on one screen, prefilled from what the person told their
  // agent. The token is opened on the VPS (its key lives only there); an
  // expired or broken one simply means the ordinary agreement below.
  const agentToken = url.searchParams.get('agent');
  let agent = null;
  if (agentToken) {
    try {
      const res = await fetch(`/api/assistant/signup-token?t=${encodeURIComponent(agentToken)}`);
      const body = res.ok ? await res.json() : null;
      if (body?.ok) {
        // Back from signing the extended agreement on agreement.1lev1.com:
        // `full` is the row that signing made, `xn` the nonce this tab left
        // with. Only shapes here — the screen matches the nonce against its
        // own tab, and agent-sign checks the row itself.
        const full = url.searchParams.get('full');
        const xn = url.searchParams.get('xn');
        const returned =
          full && /^\d{1,12}$/.test(full) && xn && /^[A-Za-z0-9-]{8,64}$/.test(xn) ? { full, xn } : null;
        agent = { token: agentToken, prefill: body.prefill, returned };
      }
    } catch {
      agent = null;
    }
  }

  // Where to return after the email confirmation — the consent page of an
  // agent's OAuth window (PLAN_AI_SIGNUP_CONCIERGE §5.2), or the sister site
  // the visitor came from (meetings.1lev1.com sends people to
  // /login?from=<its url>). A path of ours, or an absolute url on another
  // 1lev1 host; never anything else.
  const next = signupReturnTarget(url.searchParams.get('next'), url.hostname);
  if (next) {
    cookies.set(REG_NEXT_COOKIE, next, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: url.protocol === 'https:',
      maxAge: 60 * 60 * 24
    });
  }

  const invite = url.searchParams.get('invite');
  if (invite) {
    cookies.set('invite_token', invite, {
      path: '/',
      httpOnly: true,
      secure: import.meta.env.PROD,
      sameSite: 'lax',
      maxAge: 60 * 60 // 1 hour — long enough to finish signup
    });
  }

  // Registering from a rikma event (PLAN_EVENTS_WEBINARS W4): the event's
  // "next step" link carries the registrant's token. The signup action links
  // the new account back to that registration and its lead. Shape-checked
  // only; the token itself is verified when it is used.
  const eventToken = url.searchParams.get('event');
  if (eventToken && /^[A-Za-z0-9_-]{20,100}$/.test(eventToken)) {
    cookies.set(EVENT_SIGNUP_COOKIE, eventToken, {
      path: '/',
      httpOnly: true,
      secure: url.protocol === 'https:',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 // a day — a workshop signup may be finished that evening
    });
  }

  let concierge = isConciergeIntent(cookies.get(REG_INTENT_COOKIE));
  if (isConciergeIntent(url.searchParams.get('intent'))) {
    setConciergeIntent(cookies, url);
    concierge = true;
  }

  // Why they came (PLAN_CONVERSION_FUNNEL C2.1–C2.2): a track page's "start"
  // link and a public page's "sign up" both carry `?from=`. It picks the line
  // the agreement opens with, and — through the same `reg_next` cookie as
  // `?next=` — where the email confirmation lands: the onboarding branch of
  // that track, or the page itself. An explicit `next` and a customer's order
  // (concierge) both outrank it.
  let track = null;
  if (!next && !concierge && !agent) {
    const from = signupFromOf(url.searchParams.get('from'));
    if (from) {
      track = from.track;
      cookies.set(REG_NEXT_COOKIE, from.landing, {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: url.protocol === 'https:',
        maxAge: 60 * 60 * 24
      });
    }
  }
  return { concierge, agent, track };
}
