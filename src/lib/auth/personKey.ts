/**
 * The person's own key: a signing key that a passkey can make again anywhere it
 * goes, so a new device is vouched for by its owner and by nobody else.
 *
 * Until now a second device was believed because a first one signed for it
 * ($lib/crypto/deviceCert), or because the server let it in. Whoever lost the
 * first was left with the server. A passkey travels between a person's devices by
 * itself, and the authenticator gives each site a secret of its own for it (PRF).
 * From that secret comes an Ed25519 key, always the same one. It is registered as
 * one more device of its member, and it signs the certificate of every new one.
 *
 * The secret never leaves the page that asked for it: the server is sent the
 * public key and nothing it could make the private one from.
 */
import { b64urlDecode, b64urlEncode } from '$lib/crypto/b64';
import type { IdentityRecord } from '$lib/crypto/identity';

/** Both are part of the key. Changing either makes a different person of everybody. */
const SALT = new TextEncoder().encode('1lev1/person-key/v1');
const INFO = new TextEncoder().encode('1lev1 person key, Ed25519, v1');
/** An Ed25519 private key in PKCS #8 is these bytes and then the seed; a public one in SPKI, those and then the key. */
const PKCS8 = [0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20];
const SPKI = [0x30, 0x2a, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x03, 0x21, 0x00];

/** What to ask the passkey for, beside its usual answer. */
export const prfRequest = () => ({ prf: { eval: { first: SALT } } });

/** The secret in an authenticator's answer, if it gave one. */
export function prfSecret(extensions: unknown): Uint8Array<ArrayBuffer> | null {
  const first = (extensions as { prf?: { results?: { first?: ArrayBuffer | ArrayBufferView } } } | null)?.prf?.results?.first;
  if (!first) return null;
  const bytes = ArrayBuffer.isView(first) ? new Uint8Array(first.buffer, first.byteOffset, first.byteLength) : new Uint8Array(first);
  return bytes.length >= 32 ? new Uint8Array(bytes) : null;
}

/** The answer as the server may see it: with the secret taken out. */
export function withoutSecret<T extends { clientExtensionResults: object }>(response: T): T {
  const { prf: _secret, ...rest } = response.clientExtensionResults as { prf?: unknown };
  return { ...response, clientExtensionResults: rest };
}

/** The key itself, or null on a browser that has no Ed25519. It cannot be taken out of the page that made it. */
export async function personKeyFrom(secret: Uint8Array<ArrayBuffer>, userId: string): Promise<IdentityRecord | null> {
  try {
    const { subtle } = crypto;
    const base = await subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
    const seed = new Uint8Array(await subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: INFO }, base, 256));
    const pkcs8 = new Uint8Array([...PKCS8, ...seed]);
    // Only an extractable key tells its public half, so that one is made for a moment.
    const { x } = await subtle.exportKey('jwk', await subtle.importKey('pkcs8', pkcs8, { name: 'Ed25519' }, true, ['sign']));
    const privateKey = await subtle.importKey('pkcs8', pkcs8, { name: 'Ed25519' }, false, ['sign']);
    seed.fill(0);
    pkcs8.fill(0);
    const spki = new Uint8Array([...SPKI, ...b64urlDecode(x!)]);
    return {
      id: 'self', userId, algo: 'Ed25519', privateKey, pubSpki: spki.buffer, devicePubB64: b64urlEncode(spki), createdAt: Date.now(),
      publicKey: await subtle.importKey('spki', spki, { name: 'Ed25519' }, true, ['verify'])
    };
  } catch {
    return null;
  }
}
