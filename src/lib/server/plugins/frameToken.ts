/**
 * Who is looking, from which rikma: the one thing a rikma's own tool is told
 * (docs/inprogress/PLAN_PLUGINS.md §2 "אבטחה של קוד של אחרים", item 3).
 *
 * A tool of the rikma's own is a page on somebody else's server, shown in a
 * frame at /moach/<id>/x/<key>. Until now it was handed nothing, so a plugin
 * could not know whose data to show. The rikma now hands it a short JWT, signed
 * with Ed25519 (`alg: EdDSA`), and the plugin checks it against the public key
 * served at /.well-known/1lev1-plugin-keys.json — any JWT library can, and no
 * secret is ever shared with a plugin.
 *
 * What it says, and nothing more: the rikma id, the member's id, the tool, and
 * the page origin it is meant for (`aud`). No name, no email, no key: a plugin
 * that wants more asks the member, or (later) gets a key with granted scopes.
 *
 * Pure: the key is passed in, so the forgery cases are tested directly.
 */
import {
  createHash,
  createPrivateKey,
  createPublicKey,
  randomUUID,
  sign,
  verify,
  type KeyObject
} from 'node:crypto';

export const FRAME_TOKEN_TTL_S = 15 * 60;
export const FRAME_TOKEN_ISSUER = 'https://www.1lev1.com';

export interface FrameClaims {
  /** The rikma (project) id. */
  rikma: string;
  /** The member looking at the tool. */
  sub: string;
  /** The tool's key, `c-…`. */
  tool: string;
  /** The tool page's origin, e.g. `https://promo.example.com`. */
  aud: string;
}

export interface FrameToken extends FrameClaims {
  iss: string;
  iat: number;
  exp: number;
  jti: string;
}

export interface FrameKey {
  privateKey: KeyObject;
  publicKey: KeyObject;
  kid: string;
}

const b64url = (b: Buffer | string) => Buffer.from(b).toString('base64url');

/** A key from a PKCS#8 PEM (`openssl genpkey -algorithm ed25519`), or null. */
export function loadFrameKey(pem: string | undefined | null): FrameKey | null {
  if (!pem || !pem.trim()) return null;
  try {
    // Env files often keep a PEM on one line with literal \n.
    const privateKey = createPrivateKey(pem.includes('\\n') ? pem.replace(/\\n/g, '\n') : pem);
    if (privateKey.asymmetricKeyType !== 'ed25519') return null;
    const publicKey = createPublicKey(privateKey);
    const raw = publicKey.export({ format: 'jwk' }).x as string;
    const kid = createHash('sha256').update(raw).digest('base64url').slice(0, 16);
    return { privateKey, publicKey, kid };
  } catch {
    return null;
  }
}

/** The JWKS a plugin verifies with. */
export function frameJwks(key: FrameKey | null): { keys: Record<string, string>[] } {
  if (!key) return { keys: [] };
  const jwk = key.publicKey.export({ format: 'jwk' }) as Record<string, string>;
  return { keys: [{ kty: jwk.kty, crv: jwk.crv, x: jwk.x, kid: key.kid, alg: 'EdDSA', use: 'sig' }] };
}

/** The origin a tool page is served from, or null for anything that is not https. */
export function pageOrigin(page: string): string | null {
  try {
    const u = new URL(page);
    return u.protocol === 'https:' ? u.origin : null;
  } catch {
    return null;
  }
}

export function mintFrameToken(
  claims: FrameClaims,
  key: FrameKey,
  now: number = Date.now()
): { token: string; exp: number } {
  const iat = Math.floor(now / 1000);
  const exp = iat + FRAME_TOKEN_TTL_S;
  const header = { alg: 'EdDSA', typ: 'JWT', kid: key.kid };
  const body: FrameToken = {
    iss: FRAME_TOKEN_ISSUER,
    aud: claims.aud,
    sub: String(claims.sub),
    rikma: String(claims.rikma),
    tool: claims.tool,
    iat,
    exp,
    jti: randomUUID()
  };
  const input = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(body))}`;
  const sig = sign(null, Buffer.from(input), key.privateKey);
  return { token: `${input}.${b64url(sig)}`, exp };
}

/**
 * The claims, or null for anything forged, expired, for another page, or
 * malformed. What a plugin does with `jose`; here so the format is tested.
 */
export function readFrameToken(
  token: unknown,
  publicKey: KeyObject,
  audience: string,
  now: number = Date.now()
): FrameToken | null {
  if (typeof token !== 'string' || token.length > 4096) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [h, p, s] = parts;
  try {
    const header = JSON.parse(Buffer.from(h, 'base64url').toString('utf8'));
    if (header?.alg !== 'EdDSA') return null;
    if (!verify(null, Buffer.from(`${h}.${p}`), publicKey, Buffer.from(s, 'base64url'))) return null;
    const c = JSON.parse(Buffer.from(p, 'base64url').toString('utf8')) as FrameToken;
    const t = Math.floor(now / 1000);
    if (c.iss !== FRAME_TOKEN_ISSUER || c.aud !== audience) return null;
    if (typeof c.exp !== 'number' || c.exp <= t || typeof c.iat !== 'number' || c.iat > t + 60) return null;
    if (!c.rikma || !c.sub || !c.tool) return null;
    return c;
  } catch {
    return null;
  }
}
