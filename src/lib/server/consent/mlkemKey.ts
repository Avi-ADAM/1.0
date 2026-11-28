// C2 — the ML-KEM-768 public key a device publishes next to its ECDH key.
//
// It lives in the user-key row's JSON payload (like `recovery`), so the
// Strapi schema does not change. The registry only checks the SHAPE — an
// ML-KEM-768 SubjectPublicKeyInfo is exactly 1206 bytes under a fixed
// 22-byte header (OID 2.16.840.1.101.3.4.4.2). It does not check the key
// itself; a bad key makes the wrapper fall back to v1 (`[kem-downgrade]`),
// never makes it fail.
//
// Not bound to the device fingerprint or the DeviceCert: a registry that
// strips this key only downgrades to v1 (logged), and one that swaps it
// still cannot open a v2 wrap without the device's ECDH secret — the KEK
// needs both halves. Binding it to the cert is part of closing O-9.

import { b64urlDecode } from '$lib/crypto/b64';

const SPKI_LEN = 1206;
const SPKI_HEADER = '308204b2300b0609608648016503040402038204a100';
const B64URL = /^[A-Za-z0-9_-]+$/;

/** The key when it is a well-formed ML-KEM-768 SPKI (b64url); otherwise undefined. */
export function acceptMlkemSpki(v: unknown): string | undefined {
  if (typeof v !== 'string' || v.length > 2048 || !B64URL.test(v)) return undefined;
  let bytes: Uint8Array;
  try {
    bytes = b64urlDecode(v);
  } catch {
    return undefined;
  }
  if (bytes.length !== SPKI_LEN) return undefined;
  let hex = '';
  for (let i = 0; i < SPKI_HEADER.length / 2; i++) hex += bytes[i].toString(16).padStart(2, '0');
  return hex === SPKI_HEADER ? v : undefined;
}

/**
 * What a re-register stores. A new key wins; with none in the body the prior
 * one is kept — but only while the ECDH key it was published with is the same,
 * so an ML-KEM key never ends up paired with another device record's ECDH key.
 */
export function mlkemFor(
  accepted: string | undefined,
  kemPubSpkiB64: unknown,
  prior: { kemPubSpkiB64?: string; mlkemPubSpkiB64?: string } | undefined
): string | undefined {
  if (accepted) return accepted;
  if (!prior?.mlkemPubSpkiB64) return undefined;
  const sameEcdh = typeof kemPubSpkiB64 !== 'string' || kemPubSpkiB64 === prior.kemPubSpkiB64;
  return sameEcdh ? prior.mlkemPubSpkiB64 : undefined;
}
