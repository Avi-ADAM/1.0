/**
 * Sign-in with Google, for members who already have an account.
 *
 * Never a signup: joining goes through the declaration (/signup). The browser
 * goes /login/google → Google → /login/google/callback; the callback trades the
 * code for an ID token and hands it to Strapi (`/api/auth/google-login`, a
 * route of 1.0b), which verifies it and issues the session only for an address
 * it already knows. Setup: docs/GOOGLE_LOGIN_SETUP.md.
 */

import { createHash, randomBytes } from 'node:crypto';
import { env } from '$env/dynamic/private';

/** Holds `{ state, verifier, from }` while the visitor is at Google. */
export const FLOW_COOKIE = 'google_login';
export const FLOW_PATH = '/login/google';
export const FLOW_MAX_AGE_S = 10 * 60;

/** What /login knows how to explain; anything else reads as `failed`. */
export const GOOGLE_ERRORS = ['no_account', 'not_confirmed', 'blocked', 'failed'];

/** @returns {{ clientId: string, clientSecret: string } | null} null = the feature is off */
export function googleLoginConfig() {
  const clientId = (env.GOOGLE_LOGIN_CLIENT_ID || '').trim();
  const clientSecret = (env.GOOGLE_LOGIN_CLIENT_SECRET || '').trim();
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

/**
 * Google refuses OAuth inside an app's embedded browser (`disallowed_useragent`),
 * so a visitor who opened the link from Facebook, Instagram and the like would
 * meet an error page. They keep the password form only.
 *
 * @param {string | null} userAgent
 */
export function isEmbeddedBrowser(userAgent) {
  return /; wv\)|FBAN|FBAV|Instagram|\bLine\//.test(userAgent || '');
}

/** @param {string} origin */
export const callbackUrl = (origin) => `${origin}${FLOW_PATH}/callback`;

/**
 * A new flow: the secrets to remember, and the address to send the visitor to.
 * @param {string} clientId
 * @param {string} origin
 */
export function startFlow(clientId, origin) {
  const state = randomBytes(24).toString('base64url');
  const verifier = randomBytes(48).toString('base64url');
  const authorize = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authorize.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callbackUrl(origin),
    response_type: 'code',
    scope: 'openid email',
    state,
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
    // Someone with several Google accounts must be able to pick the one whose
    // address they registered with.
    prompt: 'select_account'
  }).toString();
  return { state, verifier, location: authorize.href };
}

/**
 * @param {string | undefined} raw  the flow cookie
 * @returns {{ state: string, verifier: string, from: string } | null}
 */
export function readFlow(raw) {
  try {
    const flow = JSON.parse(raw || '');
    if (typeof flow?.state !== 'string' || !flow.state) return null;
    if (typeof flow.verifier !== 'string' || !flow.verifier) return null;
    return { state: flow.state, verifier: flow.verifier, from: String(flow.from ?? '') };
  } catch {
    return null;
  }
}

/**
 * Trade the authorization code for an ID token.
 * @param {{ code: string, verifier: string, origin: string, config: { clientId: string, clientSecret: string }, fetch: typeof globalThis.fetch }} p
 * @returns {Promise<string>}
 */
export async function exchangeCode({ code, verifier, origin, config, fetch }) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      code_verifier: verifier,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: callbackUrl(origin)
    }),
    signal: AbortSignal.timeout(15000)
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.id_token) {
    throw new Error(`Google token exchange failed: ${res.status} ${body.error ?? ''}`);
  }
  return body.id_token;
}

/**
 * Back to the login page, keeping where the visitor was headed.
 * @param {string} from  already checked by safeRedirectTarget
 * @param {string} [error]  one of GOOGLE_ERRORS; none = they simply cancelled
 */
export function loginUrl(from, error) {
  const query = new URLSearchParams();
  if (error) query.set('google', GOOGLE_ERRORS.includes(error) ? error : 'failed');
  if (from) query.set('from', from);
  const search = query.toString();
  return `/login${search ? `?${search}` : ''}`;
}
