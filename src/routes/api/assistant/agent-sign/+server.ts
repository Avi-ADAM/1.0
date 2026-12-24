/**
 * POST /api/assistant/agent-sign: ties an agent-prepared signup to the person
 * opening the account (docs/done/PLAN_AI_SIGNUP_CONCIERGE.md §5.3, §5.4).
 *
 * Called by the /signup action, after the person confirmed the declaration and
 * before the account is created. It makes a signatory row and ties it to the
 * pending session the token names. That tie is the claim's only key, so it is
 * made here, server-side, for a row this call itself just created (or, on a
 * second press, the one it created a moment ago), and only for a live token
 * whose session is still pending and not tied yet.
 *
 * The person, not the agent, is the one pressing the button: the name and the
 * email arrive from the form (they may have corrected them), and `declaration`
 * must name the wording they were shown.
 */

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { strapiClient } from '$lib/server/actions/index.js';
import { openSignupToken } from '$lib/server/assistant/signupToken.js';
import { loadSession, saveSession } from '$lib/server/assistant/session.js';
import { takeSign } from '$lib/server/assistant/publicQuota.js';
import { signupCookieOptions } from '$lib/server/signupCookies.js';
import { extendedIdOf, extendedRowOf } from '$lib/server/assistant/extendedSignature.js';
import { canResumeSignature, isUniqueViolation } from '$lib/server/chezinResume';
import { isCurrentDeclaration } from '$lib/declaration/version.js';
import { clientAddressOf } from '$lib/server/clientAddress';

export const POST: RequestHandler = async ({ request, fetch, cookies, url, getClientAddress }) => {
  const quota = takeSign(clientAddressOf({ request, getClientAddress }));
  if (!quota.ok) return json({ ok: false, reason: 'rate-limited' }, { status: 429 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const token = openSignupToken(body?.t);
  if (!token) return json({ ok: false, reason: 'expired' }, { status: 400 });

  const name = String(body?.name ?? '').trim().slice(0, 80);
  const email = String(body?.email ?? '').trim().toLowerCase().slice(0, 200);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: false, reason: 'fields' }, { status: 400 });
  if (!isCurrentDeclaration(body?.declaration)) return json({ ok: false, reason: 'declaration' }, { status: 400 });

  // The session first: a token whose session is gone, claimed or already
  // signed for gets the ordinary path, not a second tie.
  const session = await loadSession(strapiClient, token.sid, fetch).catch(() => null);
  const tieable = !!session && session.status === 'pending' && !session.userId && !session.chezinId;

  // The client throws Strapi's refusal; it carries the `errors` read below.
  const created: any = await strapiClient
    .execute(
      '280createChezin',
      { name, email, countries: [], publishedAt: new Date().toISOString(), fullAgreement: false },
      undefined,
      fetch
    )
    .catch((e: unknown) => e);
  let chezinId = created?.data?.createChezin?.data?.id ? String(created.data.createChezin.data.id) : null;

  // This email has a row already: a first try whose account did not open, or a
  // signature of the worldwide agreement. It stands only when this browser holds it.
  if (!chezinId && isUniqueViolation(created)) {
    const seated = extendedIdOf(cookies.get('fpval'));
    const found = seated
      ? await strapiClient.execute('386getChezinForAgentSign', { id: seated }, undefined, fetch).catch(() => null)
      : null;
    if (canResumeSignature(extendedRowOf(found), { email, fullAgreement: false })) chezinId = seated;
  }
  if (!chezinId) return json({ ok: false, reason: 'failed' }, { status: 502 });

  // The session may already hold this very row, from that first try.
  let tied = !!session?.chezinId && session.chezinId === chezinId && !session.userId;
  if (tieable) {
    try {
      await saveSession(strapiClient, session!, { patch: { chezinId } }, fetch);
      tied = true;
    } catch (e) {
      // The person can still sign up; only the prepared draft is not waiting.
      console.warn('[agent-sign] could not tie the session', token.sid, e);
    }
  }

  cookies.set('fpval', chezinId, { ...signupCookieOptions(url), httpOnly: true });
  return json({ ok: true, chezinId, tied });
};
