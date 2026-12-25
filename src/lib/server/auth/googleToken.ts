/**
 * What Google signed about a person, checked here and not taken from the caller:
 * the route that uses it can be reached from a browser. The same rules as
 * `google-id-token.js` in the Strapi repo.
 */
import { createPublicKey, verify, type webcrypto } from 'node:crypto';

const CERTS = 'https://www.googleapis.com/oauth2/v3/certs';
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];
const HOUR = 3_600_000;
const MINUTE = 60_000;

type Key = webcrypto.JsonWebKey & { kid?: string };
let certs: { at: number; keys: Key[] } = { at: 0, keys: [] };

async function googleKey(kid: string): Promise<Key | null> {
  const find = () => certs.keys.find((k) => k.kid === kid) ?? null;
  const age = Date.now() - certs.at;
  // A token that names an unknown key may make us ask again, but not at its own pace.
  if (age > HOUR || (!find() && age > MINUTE)) {
    const res = await fetch(CERTS, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`Google certs answered ${res.status}`);
    certs = { at: Date.now(), keys: ((await res.json()) as { keys?: Key[] }).keys ?? [] };
  }
  return find();
}

/** The claims, or null when the token does not hold. Throws only when Google's keys could not be fetched. */
export async function verifyGoogleToken(
  token: string, clientId: string, { getKey = googleKey, now = Date.now() } = {}
): Promise<Record<string, unknown> | null> {
  const [head, body, signature, ...rest] = token.split('.');
  if (!clientId || !signature || rest.length) return null;
  let header, claims;
  try {
    [header, claims] = [head, body].map((p) => JSON.parse(Buffer.from(p, 'base64url').toString('utf8')));
  } catch {
    return null;
  }
  if (header?.alg !== 'RS256' || typeof header.kid !== 'string' || !claims) return null;
  const key = await getKey(header.kid);
  try {
    if (!key || !verify('RSA-SHA256', Buffer.from(`${head}.${body}`), createPublicKey({ key, format: 'jwk' }), Buffer.from(signature, 'base64url'))) return null;
  } catch {
    return null;
  }
  const holds = claims.aud === clientId && ISSUERS.includes(claims.iss) && typeof claims.exp === 'number' && claims.exp + 60 >= now / 1000;
  return holds ? claims : null;
}
