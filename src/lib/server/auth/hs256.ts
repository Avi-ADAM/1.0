/**
 * The session token: an HS256 JWT signed with the secret Strapi signs with, so
 * that either side reads the other's for as long as both of them are running.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';

const mac = (text: string, secret: string) => createHmac('sha256', secret).update(text).digest();
const part = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url');

export function signHs256(payload: Record<string, unknown>, secret: string): string {
  const text = `${part({ alg: 'HS256', typ: 'JWT' })}.${part(payload)}`;
  return `${text}.${mac(text, secret).toString('base64url')}`;
}

/**
 * The payload, or null when the signature does not hold or the token is
 * malformed. Nothing but HS256 is accepted, on purpose: `alg: none` and an
 * RS→HS confusion are the tricks this check exists to refuse. `exp` is the
 * caller's to check.
 */
export function verifyHs256(token: string, secret: string): Record<string, any> | null {
  try {
    const [header, payload, signature, ...rest] = String(token).split('.');
    if (!signature || rest.length || !secret) return null;
    if (JSON.parse(Buffer.from(header, 'base64url').toString('utf8'))?.alg !== 'HS256') return null;
    const expected = mac(`${header}.${payload}`, secret);
    const actual = Buffer.from(signature, 'base64url');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
    const out = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return out && typeof out === 'object' ? out : null;
  } catch {
    return null;
  }
}
