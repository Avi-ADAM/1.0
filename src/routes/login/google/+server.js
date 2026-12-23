import { redirect } from '@sveltejs/kit';
import { safeRedirectTarget } from '$lib/auth/redirectTarget.js';
import {
  FLOW_COOKIE,
  FLOW_MAX_AGE_S,
  FLOW_PATH,
  googleLoginConfig,
  loginUrl,
  startFlow
} from '$lib/server/googleLogin.js';

/** GET /login/google?from=… — off to Google. */
/** @type {import('./$types').RequestHandler} */
export function GET({ url, cookies }) {
  const from = safeRedirectTarget(url.searchParams.get('from'), '');
  const config = googleLoginConfig();
  if (!config) redirect(303, loginUrl(from, 'failed'));

  const { state, verifier, location } = startFlow(config.clientId, url.origin);
  cookies.set(FLOW_COOKIE, JSON.stringify({ state, verifier, from }), {
    path: FLOW_PATH,
    httpOnly: true,
    // `lax` is sent on Google's top-level redirect back to the callback.
    sameSite: 'lax',
    secure: url.protocol === 'https:',
    maxAge: FLOW_MAX_AGE_S
  });
  redirect(303, location, { external: true });
}
