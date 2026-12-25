import { json, error } from '@sveltejs/kit';
import type { RequestEvent, RequestHandler } from '@sveltejs/kit';

/**
 * Auth Proxy
 *
 * The single client-facing entry point for Strapi's users-permissions auth
 * endpoints. The browser talks only to `/api/auth/<action>`; Strapi itself can
 * be locked to localhost. The JWT never reaches the client: for actions that
 * return one it is persisted as an httpOnly cookie server-side and stripped from
 * the response. `change-password` reads the token from the cookie, never from
 * the request.
 *
 * POST /api/auth/<action>
 *
 * With AUTH_ENGINE=own the same actions are answered by our own module
 * ($lib/server/auth), and so are the ones only it has: the open sessions and passkeys.
 */

import { STRAPI_URL as BASE_URL } from '$lib/server/strapiUrl.js';
import { isInternalRequest } from '$lib/server/internalSecret.js';
import { answerAuth, authEngine, compareLogin, isOwnAction } from '$lib/server/auth';
import { clearIdentityCache } from '$lib/server/identity.js';
import { clientAddressOf } from '$lib/server/clientAddress';
import { setSessionCookies } from '$lib/server/sessionCookies.js';

type AuthAction = {
  /** Requires an authenticated user; token is taken from the httpOnly cookie. */
  requiresAuth: boolean;
  /** Response carries a `jwt` that should be turned into a session cookie. */
  setsSession: boolean;
};

// Whitelist of forwardable Strapi auth endpoints. Anything else → 404.
const ALLOWED: Record<string, AuthAction> = {
  local: { requiresAuth: false, setsSession: true },
  'local/register': { requiresAuth: false, setsSession: true },
  'change-password': { requiresAuth: true, setsSession: true },
  'forgot-password': { requiresAuth: false, setsSession: false },
  'reset-password': { requiresAuth: false, setsSession: true },
  'send-email-confirmation': { requiresAuth: false, setsSession: false },
  // Confirm + sign in from the confirmation mail's "continue" button
  // (PLAN_AI_SIGNUP_CONCIERGE §5.5). A custom route in 1.0b's users-permissions
  // extension; single-use like the stock confirmation, POST so mail scanners
  // (which GET every link) cannot spend it.
  'email-confirmation-login': { requiresAuth: false, setsSession: true },
  // Sign-in with Google for an existing member (docs/GOOGLE_LOGIN_SETUP.md).
  // Strapi verifies the ID token itself, so nothing here has to be trusted.
  'google-login': { requiresAuth: false, setsSession: true }
};

/**
 * Auth actions reachable with GET, for links that arrive from an email rather
 * than from the app. Strapi answers these with a redirect, so the caller wants
 * the status, not a body.
 */
const ALLOWED_GET: Record<string, true> = {
  'email-confirmation': true
};

function buildCookieOptions(hostname: string) {
  const isProduction = import.meta.env.PROD;
  // Scope to .1lev1.com so socket.1lev1.com receives the JWT during the
  // (same-site) WebSocket handshake — but only when actually served from a
  // 1lev1.com host. On a non-matching origin (e.g. localhost) the
  // browser rejects a .1lev1.com cookie, so fall back to a host-only cookie.
  const onOwnDomain = hostname === '1lev1.com' || hostname.endsWith('.1lev1.com');
  return {
    path: '/',
    expires: new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
    secure: isProduction,
    sameSite: 'lax' as const,
    domain: onOwnDomain ? '.1lev1.com' : undefined
  };
}

type StrapiAuthResult = {
  jwt?: string;
  error?: { message?: string };
  user?: { id?: number | string; username?: string; name?: string; email?: string };
};

/** Our own engine's answer to this request, or null when it is Strapi's to give. */
async function own(event: RequestEvent, path: string, body: unknown): Promise<Response | null> {
  const { request, cookies, url } = event;
  const who = { ip: clientAddressOf(event) || null, agent: request.headers.get('user-agent'), lang: cookies.get('lang') ?? null };
  const answer = await answerAuth(path, (body && typeof body === 'object' ? body : {}) as Record<string, unknown>, who, cookies.get('jwt'));
  if (!answer) return null;
  // A session that was just closed must not live on in an answer remembered here.
  if (/^(change-password|reset-password|session\/disconnect)$/.test(path)) clearIdentityCache();
  const { jwt, ...safe } = answer.body as StrapiAuthResult;
  if (jwt && !isInternalRequest(request)) {
    const { user } = safe;
    if (user?.id != null) setSessionCookies(cookies, url, { jwt, user: { ...user, id: user.id }, email: String(user.email ?? '') });
    return json(safe, { status: answer.status });
  }
  return json(answer.body, { status: answer.status });
}

export const POST: RequestHandler = async (event) => {
  const { params, request, cookies, fetch, url } = event;
  const path = (params.path ?? '').replace(/^\/+|\/+$/g, '');
  const action = ALLOWED[path];

  if (!action && !isOwnAction(path)) {
    throw error(404, 'Unknown auth action');
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw error(400, 'Invalid JSON body');
  }

  const answered = await own(event, path, body);
  if (answered) return answered;

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };

  // The token comes from the httpOnly cookie, never from the client payload.
  if (action.requiresAuth) {
    const jwt = cookies.get('jwt');
    if (!jwt) {
      throw error(401, 'Authentication required. Please log in.');
    }
    headers.Authorization = `Bearer ${jwt}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  try {
    const res = await fetch(`${BASE_URL}/api/auth/${path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    const data = (await res.json().catch(() => ({}))) as StrapiAuthResult;
    if (path === 'local' && authEngine() === 'shadow') {
      void compareLogin(body as Record<string, unknown>, { ok: res.ok, message: data.error?.message });
    }

    // Pass Strapi's error shape and status straight through.
    if (!res.ok) {
      return json(data, { status: res.status });
    }

    // A server-side caller (an SSR load reaching this instance through
    // SSR_API_BASE) is finishing the request itself: it owns the browser
    // response, so it is the one that must set the session cookie. Hand it the
    // payload untouched — it proved it is server-originated with the internal
    // secret, which no browser can produce. Cookies set here would land on the
    // hop between the two servers and be lost.
    if (isInternalRequest(request)) {
      return json(data);
    }

    // Persist a returned JWT server-side and strip it from the client payload.
    if (action.setsSession && data?.jwt) {
      const opts = buildCookieOptions(url.hostname);
      cookies.set('jwt', data.jwt, { ...opts, httpOnly: true });

      if (data.user) {
        if (data.user.id != null) {
          cookies.set('id', String(data.user.id), { ...opts, httpOnly: false });
        }
        const un = data.user.name || data.user.username;
        if (un) {
          cookies.set('un', String(un), { ...opts, httpOnly: false });
        }
        if (data.user.email) {
          cookies.set('email', String(data.user.email), { ...opts, httpOnly: false });
        }
        cookies.set('when', Date.now().toString(), { ...opts, httpOnly: false });
      }

      const { jwt: _jwt, ...safe } = data;
      return json(safe);
    }

    return json(data);
  } catch (e) {
    clearTimeout(timeoutId);

    if (e instanceof Error && e.name === 'AbortError') {
      throw error(504, 'Gateway Timeout: the auth provider did not respond in time.');
    }

    // Re-throw SvelteKit errors.
    if (e && typeof e === 'object' && 'status' in e && 'body' in e) {
      throw e;
    }

    console.error('Auth proxy error:', e);
    throw error(500, e instanceof Error ? e.message : 'Auth request failed');
  }
};

/**
 * Confirm an email address. Strapi's endpoint is a GET with a `confirmation`
 * query param that answers with a 302 on success and a 400 on a spent token;
 * the redirect target is Strapi's, not ours, so it is never followed. The
 * caller only needs to know which of the two happened.
 *
 * GET /api/auth/email-confirmation?confirmation=<token>
 */
export const GET: RequestHandler = async (event) => {
  const { params, url, fetch } = event;
  const path = (params.path ?? '').replace(/^\/+|\/+$/g, '');
  if (!ALLOWED_GET[path]) {
    throw error(404, 'Unknown auth action');
  }

  const token = url.searchParams.get('confirmation');
  if (!token) {
    throw error(400, 'Missing confirmation token');
  }
  const answered = await answerAuth(path, { confirmation: token }, {}, undefined);
  if (answered) return json({ status: answered.status });

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  try {
    const res = await fetch(
      `${BASE_URL}/api/auth/${path}?confirmation=${encodeURIComponent(token)}`,
      { redirect: 'manual', signal: controller.signal }
    );
    clearTimeout(timeoutId);
    // `redirect: 'manual'` yields either the 3xx itself or an opaque redirect
    // (status 0) depending on the fetch implementation. Both mean success.
    return json({ status: res.status });
  } catch (e) {
    clearTimeout(timeoutId);
    if (e instanceof Error && e.name === 'AbortError') {
      throw error(504, 'Gateway Timeout: the auth provider did not respond in time.');
    }
    console.error('Auth proxy error (GET):', e);
    throw error(502, 'Confirmation request failed');
  }
};
