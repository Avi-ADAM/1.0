/**
 * The platform key that signs rikma bundles (G2, PLAN_DISTRIBUTED_EXECUTION track G).
 *
 * `RIKMA_BUNDLE_SIGNING_KEY` — an Ed25519 private key, PKCS#8, as PEM or as
 * the base64 of its DER (`node scripts/gen-rikma-bundle-key.mjs` prints one).
 * Unset ⇒ the feature is off: the endpoint answers 404 and devices keep
 * nothing. The key id is derived from the public key, so rotating the key is
 * only replacing the env value — devices learn the new kid with their next
 * bundle and keep trusting the old one for the bundles they already hold.
 */

import { createHash, createPrivateKey, createPublicKey, sign as nodeSign, type KeyObject } from 'node:crypto';
import { env } from '$env/dynamic/private';
import {
  BUNDLE_KIND,
  BUNDLE_V,
  bundleSigningBytes,
  type BundleBody,
  type BundleKeyring,
  type RikmaBundle
} from '$lib/offline/bundle/rikmaBundle';

export interface BundleSigner {
  kid: string;
  /** Raw 32-byte public key, base64url. */
  pub: string;
  keyring: BundleKeyring;
  sign(projectId: string, body: BundleBody, now?: number): RikmaBundle;
}

let cached: { raw: string; signer: BundleSigner | null } | null = null;

function parseKey(raw: string): KeyObject | null {
  const text = raw.trim();
  if (!text) return null;
  try {
    const key = text.includes('BEGIN')
      ? createPrivateKey(text.replace(/\\n/g, '\n'))
      : createPrivateKey({ key: Buffer.from(text, 'base64'), format: 'der', type: 'pkcs8' });
    return key.asymmetricKeyType === 'ed25519' ? key : null;
  } catch {
    return null;
  }
}

export function signerFromKey(raw: string): BundleSigner | null {
  const key = parseKey(raw);
  if (!key) return null;
  const jwk = createPublicKey(key).export({ format: 'jwk' }) as { x?: string };
  const pub = String(jwk.x ?? '');
  if (!pub) return null;
  const kid = createHash('sha256').update(Buffer.from(pub, 'base64url')).digest('base64url').slice(0, 16);
  return {
    kid,
    pub,
    keyring: { [kid]: pub },
    sign(projectId, body, now = Date.now()) {
      const unsigned = { v: BUNDLE_V, kind: BUNDLE_KIND, projectId: String(projectId), issuedAt: now, kid, body } as const;
      const sig = nodeSign(null, Buffer.from(bundleSigningBytes(unsigned)), key).toString('base64url');
      return { ...unsigned, sig };
    }
  };
}

/** The configured signer, or null when the feature is off (or the key is not Ed25519). */
export function bundleSigner(): BundleSigner | null {
  const raw = env.RIKMA_BUNDLE_SIGNING_KEY || '';
  if (cached?.raw === raw) return cached.signer;
  const signer = signerFromKey(raw);
  if (raw && !signer) console.error('[rikmaBundle] RIKMA_BUNDLE_SIGNING_KEY is set but is not an Ed25519 PKCS#8 key');
  cached = { raw, signer };
  return signer;
}
