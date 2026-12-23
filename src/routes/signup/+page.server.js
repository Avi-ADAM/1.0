import { redirect, fail } from '@sveltejs/kit';
import { importInvitedMeeting } from '$lib/server/importInvitedMeeting.js';

import { sendToSer } from '$lib/send/sendToSer.js';
import { extendedIdOf, extendedRowOf } from '$lib/server/assistant/extendedSignature.js';
import { signupCookieOptions } from '$lib/server/signupCookies.js';
import { EVENT_SIGNUP_COOKIE } from '$lib/server/events/signupCookie.js';
import { REG_NEXT_COOKIE } from '$lib/concierge/regIntent.js';
import { isMeetingsUrl } from '$lib/auth/redirectTarget.js';

export async function load({ cookies, url, fetch }) {
  const opts = signupCookieOptions(url);

  // The signed link from the "continue your signup" mail. Seats everything,
  // then moves on to the ordinary ?fp= address, so the token leaves the URL
  // while a browser that dropped the cookies still has what it needs.
  const continueToken = url.searchParams.get('c');
  if (continueToken) {
    const res = await fetch('/api/chezin/continue', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'open', t: continueToken })
    }).catch(() => null);
    const signature = res?.ok ? await res.json().catch(() => null) : null;

    if (!signature?.ok) {
      throw redirect(303, signature?.reason === 'registered' ? '/login' : '/hascama');
    }
    const countries = signature.countries.join(',');
    cookies.set('fpval', signature.id, { ...opts, httpOnly: true });
    cookies.set('un', signature.name, { ...opts, httpOnly: false });
    cookies.set('email', signature.email, { ...opts, httpOnly: false });
    cookies.set('country', countries, { ...opts, httpOnly: false });

    const next = new URLSearchParams({ fp: signature.id, un: signature.name, con: countries });
    throw redirect(303, `/signup?${next}`);
  }

  // /hascama also passes the signatory id (and name/countries) in the URL,
  // because a cookie written by the browser does not always survive the hop —
  // see signupCookies.js. Re-seat whatever is missing so the action below and
  // the page's own cookie readers find it.
  let fpval = cookies.get('fpval');
  const fromUrl = url.searchParams.get('fp');
  if (!fpval && fromUrl) {
    fpval = fromUrl;
    cookies.set('fpval', fromUrl, { ...opts, httpOnly: true });
  }

  if (!fpval) {
    throw redirect(302, '/hascama');
  }

  for (const [param, name] of [
    ['un', 'un'],
    ['con', 'country']
  ]) {
    const value = url.searchParams.get(param);
    if (value && !cookies.get(name)) {
      cookies.set(name, value, { ...opts, httpOnly: false });
    }
  }

  // The agreement on agreement.1lev1.com says nothing about 1💗1, so whoever
  // signed that one takes on the rule of this house (mutual agreement in every
  // rikma) by opening the account: the screen states it above the button. The
  // short agreement of /hascama already holds that clause, so its signatories
  // are not asked twice. When the row cannot be read, the line is shown.
  const signatureId = extendedIdOf(fpval);
  const signature = signatureId
    ? extendedRowOf(
        await sendToSer({ id: signatureId }, '386getChezinForAgentSign', 0, 0, true, fetch).catch(() => null)
      )
    : null;

  return {
    // Came from meetings.1lev1.com and will be sent back there after the email
    // confirmation (see /hascama and /confirm-email): word the screen for that.
    // The cookie is httpOnly, so it is read here and not in the page.
    meetings: isMeetingsUrl(cookies.get(REG_NEXT_COOKIE)),
    pledge: signature?.fullAgreement !== false
  };
}

export const actions = {
  default: async ({ request, cookies, fetch, url, locals }) => {
    const data = await request.formData();
    const email = String(data.get('email') || '')
      .trim()
      .toLowerCase();
    const password = String(data.get('password') || '');
    const displayName = String(
      data.get('displayName') || cookies.get('un') || ''
    ).trim();

    // The form posts back to this same URL, so the ?fp=/&con= fallback from
    // load() is still available if the cookie never stuck.
    const fpval = cookies.get('fpval') || url.searchParams.get('fp') || '';
    const countryCookie =
      cookies.get('country') || url.searchParams.get('con') || '';
    const countries = countryCookie
      ? countryCookie
          .split(',')
          .map((id) => id.trim())
          .filter(Boolean)
      : [];

    if (!email || !password) {
      return fail(400, { errorKey: 'missing' });
    }

    if (password.length < 8 || !/[A-Z]/.test(password)) {
      return fail(400, { errorKey: 'weakPassword' });
    }

    const username = displayName
      ? displayName.trim()
      : `${(email.split('@')[0] || 'u').trim()}_${Math.floor(Math.random() * 9999)}`;

    try {
      const registerBody = { username, email, password };
      if (displayName) registerBody.name = displayName;
      if (fpval) registerBody.chezin = fpval;
      if (countries.length > 0) registerBody.cuntries = countries;

      // Through our own auth proxy — never straight at Strapi. As an internal
      // caller this action gets the jwt back in the body and sets the session
      // cookie itself, below.
      const res = await fetch('/api/auth/local/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registerBody)
      });

      if (!res.ok) {
        const err = await res.json();
        const msg = err?.error?.message || '';
        // The only upstream message we act on is a duplicate email; everything
        // else is a technical Strapi/JS sentence. Log it, never show it: the
        // screen answers with `reg.signup.err.*` in all five languages.
        console.error('[signup] registration failed:', msg || err);
        return fail(400, {
          errorKey:
            msg.toLowerCase().includes('already taken') || msg.toLowerCase().includes('already exist')
              ? 'emailTaken'
              : 'failed'
        });
      }

      const { jwt, user } = await res.json();

      const isProduction = import.meta.env.PROD;
      const cookieOptions = {
        path: '/',
        expires: new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
        secure: isProduction,
        sameSite: /** @type {'none' | 'lax'} */ (isProduction ? 'none' : 'lax'),
        domain: isProduction ? '.1lev1.com' : undefined
      };

      // With email confirmation enabled, Strapi's register returns no jwt —
      // the user gets one only after confirming. Setting it unconditionally
      // wrote the literal string "undefined" into the cookie, which then looks
      // like a session to everything downstream: SocketClient immediately tried
      // to authenticate with it and logged "Invalid or expired JWT" on the very
      // first screen after signup.
      if (jwt) {
        cookies.set('jwt', jwt, { ...cookieOptions, httpOnly: true });
      }
      cookies.set('id', String(user.id), { ...cookieOptions, httpOnly: false });
      cookies.set('un', user.name || displayName || user.username, {
        ...cookieOptions,
        httpOnly: false
      });
      cookies.set('when', Date.now().toString(), {
        ...cookieOptions,
        httpOnly: false
      });
      cookies.set('email', email, { ...cookieOptions, httpOnly: false });
      cookies.set('guidMe', 'again', { ...cookieOptions, httpOnly: false });

      // If the user arrived from an email-bound meeting invitation
      // (/hascama?invite=<token>), import that meeting into the new account.
      // Best-effort: signup must not fail if the import does.
      const inviteToken = cookies.get('invite_token');
      if (inviteToken) {
        try {
          await importInvitedMeeting(
            inviteToken,
            String(user.id),
            email,
            fetch
          );
        } catch (err) {
          console.error('[signup] invited-meeting import failed:', err);
        }
        cookies.delete('invite_token', { path: '/' });
      }

      // Opened from a rikma event's "next step" (PLAN_EVENTS_WEBINARS W4): tell
      // the registration and its lead who this person is now. Best-effort.
      const eventToken = cookies.get(EVENT_SIGNUP_COOKIE);
      if (eventToken && user?.id) {
        try {
          const { actionService } = await import('$lib/server/actions/index.js');
          const { adminToken } = await import('$lib/server/adminToken.js');
          await actionService.executeAction(
            'linkEventSignup',
            { token: eventToken, userId: String(user.id) },
            { userId: '', jwt: adminToken(), lang: locals?.lang || cookies.get('lang') || 'he', fetch }
          );
        } catch (err) {
          console.error('[signup] event registration link failed:', err);
        }
        cookies.delete(EVENT_SIGNUP_COOKIE, { path: '/' });
      }

      throw redirect(303, '/signup/check-email');
    } catch (err) {
      if (/** @type {any} */ (err)?.status === 303) throw err;
      // A raw JS error message is technical English, not something a person
      // signing up should read. It belongs in the log; the screen shows its
      // own translated `unknown` line (PLAN_EN_READINESS stage 4.4).
      console.error('[signup] unexpected error:', err);
      return fail(400, { errorKey: 'unknown' });
    }
  }
};
