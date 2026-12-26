import { redirect, fail } from '@sveltejs/kit';
import { importInvitedMeeting } from '$lib/server/importInvitedMeeting.js';

import { sendToSer } from '$lib/send/sendToSer.js';
import { extendedIdOf, extendedRowOf } from '$lib/server/assistant/extendedSignature.js';
import { signupCookieOptions } from '$lib/server/signupCookies.js';
import { keepSignupParams, sendMemberOn } from '$lib/server/signupEntry.js';
import { recordDeclaration, settleDeclaration } from '$lib/server/declaration.js';
import { canKeepWorldwide, recordWorldwide, setWorldwideOutcome } from '$lib/server/worldwide.js';
import { isCurrentDeclaration } from '$lib/declaration/version.js';
import { joinsWorldwide } from '$lib/declaration/worldwide.js';
import { EVENT_SIGNUP_COOKIE } from '$lib/server/events/signupCookie.js';
import { REG_NEXT_COOKIE, setAgentIntent } from '$lib/concierge/regIntent.js';
import { isMeetingsUrl } from '$lib/auth/redirectTarget.js';

/**
 * The signup: name, email and password, then the personal declaration on a
 * screen of its own. The account opens only once the declaration is confirmed
 * (the action refuses without it), and which wording was confirmed is kept with
 * the account ($lib/server/declaration.ts).
 *
 * The worldwide agreement is a choice inside that screen, never a condition: an
 * empty checkbox at the end of the declaration ($lib/server/worldwide.ts).
 * Whoever signed it first, on agreement.1lev1.com, is the other way round. They
 * arrive with `fpval`, the id of their signature: the screen shows it as signed,
 * the declaration is still theirs to confirm, and the action ties the signature
 * to the account when the email matches.
 */
export async function load({ cookies, url, fetch, locals }) {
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
      throw redirect(303, signature?.reason === 'registered' ? '/login' : '/signup');
    }
    const countries = signature.countries.join(',');
    cookies.set('fpval', signature.id, { ...opts, httpOnly: true });
    cookies.set('un', signature.name, { ...opts, httpOnly: false });
    cookies.set('email', signature.email, { ...opts, httpOnly: false });
    cookies.set('country', countries, { ...opts, httpOnly: false });

    const next = new URLSearchParams({ fp: signature.id, un: signature.name, con: countries });
    throw redirect(303, `/signup?${next}`);
  }

  const agentToken = url.searchParams.get('agent');
  if (locals?.uid && !agentToken) sendMemberOn(url);

  // The agreement site passes the signatory id (and name/countries) in the URL
  // too, because a cookie does not always survive the hop (signupCookies.js).
  const fromUrl = extendedIdOf(url.searchParams.get('fp'));
  if (fromUrl) {
    // Signed the worldwide agreement right after opening an account here, and
    // it sent them back: the account is waiting for its email, not for a form.
    const opened = Number(cookies.get('when'));
    if (cookies.get('id') && opened > Date.now() - 1000 * 60 * 60 * 24) {
      throw redirect(303, '/signup/check-email');
    }
    if (!cookies.get('fpval')) cookies.set('fpval', fromUrl, { ...opts, httpOnly: true });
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

  // An agent-prepared signup (PLAN_AI_SIGNUP_CONCIERGE §5.3): the same two
  // screens, with what the person told their agent already filled in. The token
  // is opened on the VPS (its key lives only there); an expired or broken one
  // simply means the ordinary signup, and the screen says so.
  let agent = null;
  if (agentToken) {
    const res = await fetch(`/api/assistant/signup-token?t=${encodeURIComponent(agentToken)}`).catch(() => null);
    const body = res?.ok ? await res.json().catch(() => null) : null;
    if (body?.ok) {
      const { name = '', email = '', intent = '' } = body.prefill ?? {};
      agent = { token: agentToken, name, email, intent };
    }
  }

  const email = agent?.email || cookies.get('email') || '';
  const [signature, worldwideOffer] = await Promise.all([
    signatureOf(cookies.get('fpval') || fromUrl || '', email, fetch),
    canKeepWorldwide(fetch)
  ]);

  return {
    ...keepSignupParams({ url, cookies, agent: !!agent }),
    agent,
    agentExpired: !!agentToken && !agent,
    prefill: { name: agent?.name || cookies.get('un') || '', email },
    // Signed the worldwide agreement with this very email. The page shows it as
    // signed for as long as the email stays the one it was signed with.
    signed: signature?.full ? { email: signature.email, at: signature.at } : null,
    worldwideOffer,
    // Came from meetings.1lev1.com and will be sent back there after the email
    // confirmation (see /confirm-email): word the screen for that. The cookie
    // is httpOnly, so it is read here and not in the page.
    meetings: isMeetingsUrl(cookies.get(REG_NEXT_COOKIE))
  };
}

/**
 * The signature of the worldwide agreement this browser holds, when it may be
 * tied to the account being opened: signed with this very email, and nobody
 * else's yet. Anything else opens the account without it, because the
 * agreement is a choice and not a condition.
 *
 * `full`: the agreement itself, and not only the short line that signing up here
 * used to ask for.
 *
 * @param {string} id
 * @param {string} email
 * @param {typeof globalThis.fetch} fetch
 * @returns {Promise<{ id: string, email: string, full: boolean, at: string | null } | null>}
 */
async function signatureOf(id, email, fetch) {
  const signatureId = extendedIdOf(id);
  const mine = email.trim().toLowerCase();
  if (!signatureId || !mine) return null;
  let res = null;
  try {
    res = await sendToSer({ id: signatureId }, '386getChezinForAgentSign', 0, 0, true, fetch);
  } catch {
    // Not reached: the account opens without it.
  }
  const row = extendedRowOf(res);
  if (row?.email?.trim().toLowerCase() !== mine || row.userId) return null;
  return { id: signatureId, email: mine, full: row.fullAgreement === true, at: row.createdAt };
}

/**
 * Strapi says "Email or Username are already taken" for both. The person needs
 * to know which one to change.
 *
 * @param {string} email
 * @param {typeof globalThis.fetch} fetch
 */
async function takenField(email, fetch) {
  const res = await sendToSer({ email }, 'chezinEmailHasAccount', 0, 0, true, fetch).catch(() => null);
  const rows = res?.data?.usersPermissionsUsers?.data;
  return Array.isArray(rows) && rows.length === 0 ? 'nameTaken' : 'emailTaken';
}

export const actions = {
  default: async ({ request, cookies, fetch, url, locals }) => {
    const data = await request.formData();
    const email = String(data.get('email') || '')
      .trim()
      .toLowerCase();
    const password = String(data.get('password') || '');
    const displayName = String(data.get('displayName') || '').trim().slice(0, 80);
    const lang = locals?.lang || cookies.get('lang') || 'he';

    // Name and email go back with a refusal, for a browser that posted the form
    // without scripts. Never the password.
    const refuse = (/** @type {string} */ errorKey) => fail(400, { errorKey, name: displayName, email });

    if (!displayName) return refuse('nameRequired');
    if (!email || !password) return refuse('missing');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return refuse('emailInvalid');
    if (password.length < 8 || !/[A-Z]/.test(password)) {
      return refuse('weakPassword');
    }
    // No account without the declaration, whatever posted the form.
    if (!isCurrentDeclaration(data.get('declaration'))) {
      return refuse('declaration');
    }

    // The agreement they signed on its own site, before an agent's row can take
    // the cookie's place. The form posts back to this same URL, so the ?fp=/&con=
    // fallback from load() is still available if the cookie never stuck.
    const found = await signatureOf(cookies.get('fpval') || url.searchParams.get('fp') || '', email, fetch);

    // Prepared by the person's agent: what it prepared is claimed through a
    // signatory row tied to it. When that does not work out the account still
    // opens; only the prepared draft is not waiting in it.
    let signature = null;
    const agentToken = String(data.get('agent') || '');
    if (agentToken) {
      const res = await fetch('/api/assistant/agent-sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ t: agentToken, name: displayName, email, declaration: data.get('declaration') })
      }).catch(() => null);
      const signed = res?.ok ? await res.json().catch(() => null) : null;
      if (signed?.ok) {
        signature = String(signed.chezinId);
        cookies.set('fpval', signature, { ...signupCookieOptions(url), httpOnly: true });
        // After the email confirmation: continue into what was prepared.
        if (signed.tied) setAgentIntent(cookies, url);
      }
    }

    let countries = /** @type {string[]} */ ([]);
    if (!signature && found) {
      signature = found.id;
      countries = (cookies.get('country') || url.searchParams.get('con') || '')
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean);
    }
    const signedThere = !!found?.full && signature === found.id;

    try {
      const registerBody = /** @type {Record<string, unknown>} */ ({
        // Strapi asks a username for three characters; a name may have two.
        username: displayName.length < 3 ? `${displayName}_${Math.floor(Math.random() * 9999)}` : displayName,
        name: displayName,
        email,
        password
      });
      if (signature) registerBody.chezin = signature;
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
        // The only upstream message we act on is a duplicate; everything else
        // is a technical Strapi/JS sentence. Log it, never show it: the screen
        // answers in its own words, in every language.
        console.error('[signup] registration failed:', msg || err);
        return refuse(/already (taken|exist)/i.test(msg) ? await takenField(email, fetch) : 'failed');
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

      // Best-effort: the account is open, and a field that is not deployed yet
      // must not turn that into an error (see declaration.ts).
      const uid = String(user.id);
      settleDeclaration(cookies, url, uid, await recordDeclaration({ uid, lang }, fetch));

      // The choice inside it, in the language it was read in. A box ticked in an
      // older wording joins nothing, and the mail screen says it was not kept.
      const ticked = data.has('worldwide');
      const readIn = String(data.get('worldwideAsked') || '');
      const kept =
        ticked &&
        joinsWorldwide(data.get('worldwide'), readIn) &&
        (await recordWorldwide({ uid, lang: readIn }, fetch));
      setWorldwideOutcome(
        cookies,
        url,
        signedThere ? 'both' : kept ? 'saved' : ticked ? 'failed' : readIn ? 'skipped' : 'none'
      );

      // If the user arrived from an email-bound meeting invitation
      // (?invite=<token>), import that meeting into the new account.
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
            { userId: '', jwt: adminToken(), lang, fetch }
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
      return refuse('unknown');
    }
  }
};
