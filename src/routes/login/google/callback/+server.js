import { redirect } from '@sveltejs/kit';
import { DEFAULT_REDIRECT, safeRedirectTarget } from '$lib/auth/redirectTarget.js';
import { signInHome } from '$lib/concierge/regIntent.js';
import { setSessionCookies } from '$lib/server/sessionCookies.js';
import {
  exchangeCode,
  FLOW_COOKIE,
  FLOW_PATH,
  googleLoginConfig,
  loginUrl,
  readFlow
} from '$lib/server/googleLogin.js';

/** GET /login/google/callback?code=…&state=… — back from Google. */
/** @type {import('./$types').RequestHandler} */
export async function GET({ url, cookies, fetch }) {
  const flow = readFlow(cookies.get(FLOW_COOKIE));
  // Single use, whatever happens next.
  cookies.delete(FLOW_COOKIE, { path: FLOW_PATH });

  const from = safeRedirectTarget(flow?.from, '');
  const config = googleLoginConfig();
  // The state ties this answer to the browser that asked: without it, a link
  // could sign a visitor into somebody else's account.
  if (!config || !flow || url.searchParams.get('state') !== flow.state) {
    redirect(303, loginUrl(from, 'failed'));
  }
  if (url.searchParams.get('error') === 'access_denied') redirect(303, loginUrl(from));
  const code = url.searchParams.get('code');
  if (!code) redirect(303, loginUrl(from, 'failed'));

  /** @type {string | null} */
  let refusal = null;
  try {
    const idToken = await exchangeCode({
      code,
      verifier: flow.verifier,
      origin: url.origin,
      config,
      fetch
    });
    // Through our own auth proxy; as an internal caller we get the jwt in the
    // body and set the cookie here (see the /login action).
    const res = await fetch('/api/auth/google-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken })
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok && body.jwt && body.user?.id != null) {
      setSessionCookies(cookies, url, {
        jwt: body.jwt,
        user: body.user,
        email: String(body.user.email ?? '')
      });
    } else {
      refusal = body?.error?.details?.code ?? 'failed';
      if (refusal === 'failed' || refusal === 'invalid') {
        console.error('[google-login] refused:', res.status, refusal);
      }
    }
  } catch (e) {
    console.error('[google-login] failed:', e);
    refusal = 'failed';
  }
  if (refusal) redirect(303, loginUrl(from, refusal));

  // A `from` may be a path with no leading slash (`lev/123`); against this
  // route's own address it would resolve under /login/google/.
  const target = safeRedirectTarget(from, signInHome(cookies, DEFAULT_REDIRECT));
  redirect(303, new URL(target, url.origin).href, { external: true });
}
