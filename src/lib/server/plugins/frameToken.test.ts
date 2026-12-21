import { describe, expect, it } from 'vitest';
import { generateKeyPairSync } from 'node:crypto';
import { frameJwks, loadFrameKey, mintFrameToken, pageOrigin, readFrameToken, FRAME_TOKEN_TTL_S } from './frameToken';

/**
 * The frame token (PLAN_PLUGINS): a plugin learns the rikma and the member from
 * it, so only a token signed by us, for its own origin and not expired, reads.
 */

const pem = () =>
  generateKeyPairSync('ed25519').privateKey.export({ format: 'pem', type: 'pkcs8' }).toString();
const AUD = 'https://promo.example.com';
const claims = { rikma: '42', sub: '7', tool: 'c-abc123xyz0', aud: AUD };

describe('frame token', () => {
  const key = loadFrameKey(pem())!;

  it('reads back what it was minted with', () => {
    const now = Date.UTC(2026, 11, 21, 12);
    const { token, exp } = mintFrameToken(claims, key, now);
    expect(exp).toBe(now / 1000 + FRAME_TOKEN_TTL_S);
    const c = readFrameToken(token, key.publicKey, AUD, now + 1000);
    expect(c).toMatchObject({ ...claims, iss: 'https://www.1lev1.com' });
  });

  it('refuses another origin, an expired token and another key', () => {
    const now = Date.now();
    const { token } = mintFrameToken(claims, key, now);
    expect(readFrameToken(token, key.publicKey, 'https://evil.example.com', now)).toBeNull();
    expect(readFrameToken(token, key.publicKey, AUD, now + (FRAME_TOKEN_TTL_S + 1) * 1000)).toBeNull();
    expect(readFrameToken(token, loadFrameKey(pem())!.publicKey, AUD, now)).toBeNull();
  });

  it('refuses a token whose body was changed', () => {
    const now = Date.now();
    const [h, , s] = mintFrameToken(claims, key, now).token.split('.');
    const body = Buffer.from(JSON.stringify({ ...claims, rikma: '43', iss: 'https://www.1lev1.com', iat: 1, exp: 9e9 })).toString('base64url');
    expect(readFrameToken(`${h}.${body}.${s}`, key.publicKey, AUD, now)).toBeNull();
  });

  it('serves the public key only, and nothing without a key', () => {
    const jwks = frameJwks(key);
    expect(jwks.keys).toHaveLength(1);
    expect(jwks.keys[0]).toMatchObject({ kty: 'OKP', crv: 'Ed25519', alg: 'EdDSA', kid: key.kid });
    expect(jwks.keys[0]).not.toHaveProperty('d');
    expect(frameJwks(null)).toEqual({ keys: [] });
  });

  it('takes a one-line env PEM, and refuses anything that is not Ed25519', () => {
    expect(loadFrameKey(pem().replace(/\n/g, '\\n'))).not.toBeNull();
    expect(loadFrameKey('')).toBeNull();
    expect(loadFrameKey('not a key')).toBeNull();
    const rsa = generateKeyPairSync('rsa', { modulusLength: 1024 }).privateKey.export({ format: 'pem', type: 'pkcs8' }).toString();
    expect(loadFrameKey(rsa)).toBeNull();
  });

  it('gives an origin for https pages only', () => {
    expect(pageOrigin('https://promo.example.com/r/1?x=2')).toBe(AUD);
    expect(pageOrigin('http://promo.example.com')).toBeNull();
    expect(pageOrigin('nope')).toBeNull();
  });
});
