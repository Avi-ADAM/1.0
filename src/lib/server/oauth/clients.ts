// src/lib/server/oauth/clients.ts
//
// Dynamic Client Registration (RFC 7591) without a database. The client_id IS
// the registration: a signed envelope carrying the redirect_uris the client
// registered. `/oauth/authorize` reads them back out of the client_id and
// verifies the signature, so a forged or edited client_id fails closed.
//
// The trade-off versus a stored client table: registrations cannot be listed or
// individually revoked. Rotating OAUTH_SECRET invalidates all of them at once.
// That is acceptable because a client_id grants nothing on its own — every
// token still requires the user to sit through the consent screen.

import crypto from 'crypto';
import { clientSigningKey, clientSecretKey, b64url, fromB64url, safeEqual } from './secret.js';
import { isAllowedRedirectUri } from './redirects.js';
import { staticClient, type GrantType } from './staticClients.js';

export interface ClientPayload {
  /** Registered redirect URIs, already allowlist-checked at registration. */
  redirect_uris: string[];
  client_name: string;
  /** Issued-at, seconds. Kept for auditing in logs; not an expiry. */
  iat: number;
}

function sign(payloadB64: string): string {
  return crypto.createHmac('sha256', clientSigningKey()).update(payloadB64).digest('base64url');
}

export function mintClientId(payload: ClientPayload): string {
  const body = b64url(JSON.stringify(payload));
  return `${body}.${sign(body)}`;
}

export function parseClientId(clientId: string): ClientPayload | null {
  if (typeof clientId !== 'string') return null;
  const dot = clientId.lastIndexOf('.');
  if (dot <= 0) return null;

  const body = clientId.slice(0, dot);
  const mac = clientId.slice(dot + 1);
  if (!safeEqual(sign(body), mac)) return null;

  try {
    const parsed = JSON.parse(fromB64url(body).toString('utf8')) as ClientPayload;
    if (!Array.isArray(parsed.redirect_uris) || parsed.redirect_uris.length === 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

export interface OAuthClient {
  client_name: string;
  grant_types: readonly GrantType[];
  /** Is this exact redirect_uri registered for the client? */
  allowsRedirect(redirectUri: string): boolean;
  /** Is the presented secret (or its absence) acceptable for the client? */
  secretOk(presented: string | null | undefined): boolean;
}

/**
 * The client behind a client_id, whichever way it was registered: by hand
 * (staticClients.ts) or by itself at /oauth/register. A hand-registered client
 * is confidential — it must present its secret — while a self-registered one
 * may stay public and rest on PKCE alone.
 */
export function resolveClient(clientId: string): OAuthClient | null {
  const fixed = staticClient(clientId);
  if (fixed) {
    return {
      client_name: fixed.client_name,
      grant_types: fixed.grant_types,
      allowsRedirect: (uri) => fixed.redirect_uris.includes(uri),
      secretOk: (presented) => !!presented && safeEqual(presented, fixed.secret)
    };
  }

  const registered = parseClientId(clientId);
  if (!registered) return null;
  return {
    client_name: registered.client_name,
    grant_types: ['authorization_code'],
    allowsRedirect: (uri) => isRegisteredRedirectUri(registered, uri),
    secretOk: (presented) => clientSecretOk(clientId, presented)
  };
}

/**
 * The redirect_uri on an /authorize request must be one the client registered.
 * Compared as exact strings (RFC 6749 §3.1.2.3) — no prefix matching, which is
 * the classic open-redirect hole. Re-checked against the host allowlist too, so
 * a client_id minted before the allowlist tightened cannot outlive it.
 */
export function isRegisteredRedirectUri(client: ClientPayload, redirectUri: string): boolean {
  if (!client.redirect_uris.some((u) => safeEqual(u, redirectUri))) return false;
  return isAllowedRedirectUri(redirectUri);
}

/**
 * A client_secret derived from the client_id, so it needs no storage either.
 *
 * We are a PKCE-only authorization server: the token endpoint is protected by
 * the code verifier, not by this secret. It exists because two real clients
 * refuse to work without one — ChatGPT's dynamic registration expects a
 * `client_secret` in the 201 even though it registers with
 * `token_endpoint_auth_method: "none"`, and Gemini Enterprise's manual MCP
 * connector form has a required Client Secret field. Handing out a value that
 * is verifiable but not load-bearing satisfies both without weakening PKCE.
 *
 * It is derived from the whole client_id, signature included, so it changes
 * with the registration and dies with OAUTH_SECRET.
 */
export function clientSecretFor(clientId: string): string {
  return crypto.createHmac('sha256', clientSecretKey()).update(clientId).digest('base64url');
}

/**
 * True when no secret was presented at all (a public client, the normal case),
 * or when the one presented is the one we would have issued. A wrong secret is
 * refused rather than ignored: a client that sends credentials is entitled to
 * be told they are wrong instead of silently succeeding.
 */
export function clientSecretOk(clientId: string, presented: string | null | undefined): boolean {
  if (!presented) return true;
  return safeEqual(presented, clientSecretFor(clientId));
}
