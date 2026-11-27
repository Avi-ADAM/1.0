// Key agreement (KEM) primitives for the S3a group-encryption layer.
//
// The signing identity is Ed25519 — a signature key, unusable for key
// agreement. Each device therefore holds a SECOND keypair, ECDH P-256,
// used only to receive wrapped epoch keys. P-256 (not X25519) because it is
// the one agreement curve every WebCrypto implementation ships, matching
// the repo's existing Ed25519→ECDSA-P256 fallback philosophy.
//
// Wrapping is ECIES-shaped and self-contained per recipient:
//   ephemeral ECDH keypair → deriveBits(eph.priv, recipient.pub)
//   → HKDF-SHA256 (fixed info tag) → AES-256-GCM key → encrypt payload.
// The ephemeral PUBLIC key travels with the ciphertext; the ephemeral
// private key is discarded, so only the recipient can reconstruct the KEK.
//
// C2 (PLAN_DISTRIBUTED_EXECUTION, SPEC §13.2, O-9) — the hybrid wrap, v2.
// A device that has ML-KEM-768 in WebCrypto also holds an ML-KEM keypair,
// and a wrap for it combines both secrets, bound to this very wrap:
//   transcript = lp(epk) ‖ lp(recipient.ecdh) ‖ lp(kemCt) ‖ lp(recipient.mlkem)
//   kek = HKDF-SHA256(ikm = ss_ecdh ‖ ss_mlkem, salt = SHA-256(transcript),
//                     info = "freemates-epoch-wrap-v2")
// (lp = 4-byte big-endian length, then the bytes; keys as SPKI). The epoch
// key stays secret unless BOTH ECDH and ML-KEM are broken — "harvest now,
// decrypt later" no longer reads a stored envelope — and the KEK belongs to
// one wrap and one recipient: the transcript is the generic hybrid-KEM
// combiner of draft-irtf-cfrg-hybrid-kems (X-Wing binds the classical half
// the same way). Bound on 2026-11-27, before any v2 wrap existed.
// WrappedKey v2 = {v:2, epk, kemCt, iv, ct}; v1 (no `v`) stays readable
// forever. Nothing here keeps a private key in JS memory: without ML-KEM in
// WebCrypto (browsers today) a device simply has no ML-KEM key and takes v1
// — the browser trade-off is a decision of the S3 gate (SPEC §13.2), not of
// this file. A sender that must downgrade a recipient who knows v2 says so.
//
// Pure WebCrypto — runs in browser, SW, and Node (vitest) identically.

import { idbGet, idbPut } from '$lib/crypto/keystore';
import { b64urlEncode, b64urlDecode } from '$lib/crypto/b64';
import { pqCapabilities } from '$lib/crypto/pqCapabilities';

export const KEM_ALGO = { name: 'ECDH', namedCurve: 'P-256' } as const;
export const MLKEM_ALGO = { name: 'ML-KEM-768' } as const;
const HKDF_INFO = new TextEncoder().encode('freemates-epoch-wrap-v1');
const HKDF_INFO_V2 = new TextEncoder().encode('freemates-epoch-wrap-v2');
const WRAP_IV_BYTES = 12;
/** ML-KEM-768 ciphertext length (FIPS 203). */
export const MLKEM768_CT_BYTES = 1088;

/** Tag on the line a sender logs when it has to give a v2 recipient a v1 wrap. */
export const KEM_DOWNGRADE_TAG = '[kem-downgrade]';

export type KemRecord = {
  id: 'kem';
  privateKey: CryptoKey;   // non-extractable ECDH P-256
  publicKey: CryptoKey;
  kemPubSpkiB64: string;   // b64url(SPKI) — published to the key registry
  createdAt: number;
  /** C2: non-extractable ML-KEM-768 pair, only where WebCrypto has it */
  mlkemPrivateKey?: CryptoKey;
  mlkemPublicKey?: CryptoKey;
  /** b64url(SPKI) of the ML-KEM-768 public key; absent = this device takes v1 only */
  mlkemPubSpkiB64?: string;
};

/** One wrapped payload for one recipient, v1 (ECDH only). All fields b64url. */
export type WrappedKeyV1 = {
  v?: undefined;
  epk: string;  // ephemeral ECDH public key (SPKI)
  iv: string;
  ct: string;   // AES-GCM ciphertext of the raw payload bytes
};

/** v2: ECDH P-256 + ML-KEM-768. All fields b64url. */
export type WrappedKeyV2 = {
  v: 2;
  epk: string;   // ephemeral ECDH public key (SPKI)
  kemCt: string; // ML-KEM-768 ciphertext (1088 bytes)
  iv: string;
  ct: string;
};

export type WrappedKey = WrappedKeyV1 | WrappedKeyV2;

/** A recipient's published KEM keys (the key registry's view of one device). */
export type KemRecipient = { kemPubSpkiB64: string; mlkemPubSpkiB64?: string | null };

/**
 * What a device opens wraps with. A bare CryptoKey = ECDH only (v1). A v2
 * wrap also needs the device's two PUBLIC keys — they are in its transcript,
 * and a non-extractable private key cannot give them back.
 */
export type KemPrivate =
  | CryptoKey
  | {
      ecdh: CryptoKey;
      mlkem?: CryptoKey | null;
      kemPubSpkiB64?: string | null;
      mlkemPubSpkiB64?: string | null;
    };

function toBuf(u8: Uint8Array): ArrayBuffer {
  return u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) as ArrayBuffer;
}

function concatBytes(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** 4-byte big-endian length, then the bytes. */
function lp(bytes: Uint8Array): Uint8Array {
  const len = new Uint8Array(4);
  new DataView(len.buffer).setUint32(0, bytes.length, false);
  return concatBytes(len, bytes);
}

/** SHA-256 of the v2 transcript — the HKDF salt that binds a KEK to one wrap. */
export async function wrapTranscriptSalt(
  epkSpki: Uint8Array,
  recipientEcdhSpki: Uint8Array,
  kemCt: Uint8Array,
  recipientMlkemSpki: Uint8Array
): Promise<Uint8Array> {
  const t = concatBytes(lp(epkSpki), lp(recipientEcdhSpki), lp(kemCt), lp(recipientMlkemSpki));
  return new Uint8Array(await crypto.subtle.digest('SHA-256', toBuf(t)));
}

/** The ML-KEM pair a record gets when the runtime has ML-KEM; null otherwise. */
async function generateMlkem(): Promise<Pick<KemRecord, 'mlkemPrivateKey' | 'mlkemPublicKey' | 'mlkemPubSpkiB64'> | null> {
  if (!(await pqCapabilities()).mlkem768) return null;
  try {
    const kp = (await crypto.subtle.generateKey(MLKEM_ALGO as unknown as AlgorithmIdentifier, false, [
      'encapsulateBits',
      'decapsulateBits'
    ] as unknown as KeyUsage[])) as CryptoKeyPair;
    const spki = await crypto.subtle.exportKey('spki', kp.publicKey);
    return { mlkemPrivateKey: kp.privateKey, mlkemPublicKey: kp.publicKey, mlkemPubSpkiB64: b64urlEncode(spki) };
  } catch {
    return null;
  }
}

/**
 * Lazy per-device KEM keypair, stored beside the signing identity. Where the
 * runtime has ML-KEM, the record also gets an ML-KEM pair — and an existing
 * v1-only record is extended in place the first time it is read there. The
 * ECDH key (and so kemPubSpkiB64, which the registry and the recovery
 * fingerprint carry) never changes.
 */
export async function ensureKemKeypair(): Promise<KemRecord> {
  const existing = await idbGet<KemRecord>('identity', 'kem');
  if (existing) {
    if (existing.mlkemPubSpkiB64) return existing;
    const mlkem = await generateMlkem();
    if (!mlkem) return existing;
    const extended: KemRecord = { ...existing, ...mlkem };
    await idbPut('identity', extended);
    return extended;
  }

  const kp = (await crypto.subtle.generateKey(KEM_ALGO, false, [
    'deriveBits'
  ])) as CryptoKeyPair;
  const spki = await crypto.subtle.exportKey('spki', kp.publicKey);
  const record: KemRecord = {
    id: 'kem',
    privateKey: kp.privateKey,
    publicKey: kp.publicKey,
    kemPubSpkiB64: b64urlEncode(spki),
    createdAt: Date.now(),
    ...((await generateMlkem()) ?? {})
  };
  await idbPut('identity', record);
  return record;
}

/** The private half a record opens wraps with (v1 and, if it has one, v2). */
export function kemPrivateOf(
  record: Pick<KemRecord, 'privateKey' | 'mlkemPrivateKey' | 'kemPubSpkiB64' | 'mlkemPubSpkiB64'>
): KemPrivate {
  return {
    ecdh: record.privateKey,
    mlkem: record.mlkemPrivateKey ?? null,
    kemPubSpkiB64: record.kemPubSpkiB64,
    mlkemPubSpkiB64: record.mlkemPubSpkiB64 ?? null
  };
}

export async function importKemPub(kemPubSpkiB64: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('spki', toBuf(b64urlDecode(kemPubSpkiB64)), KEM_ALGO, true, []);
}

export async function importMlkemPub(mlkemPubSpkiB64: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'spki',
    toBuf(b64urlDecode(mlkemPubSpkiB64)),
    MLKEM_ALGO as unknown as AlgorithmIdentifier,
    true,
    ['encapsulateBits'] as unknown as KeyUsage[]
  );
}

async function ecdhSecret(privateKey: CryptoKey, publicKey: CryptoKey): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: publicKey }, privateKey, 256));
}

async function kekFrom(ikm: Uint8Array, info: Uint8Array, salt: Uint8Array = new Uint8Array(32)): Promise<CryptoKey> {
  const hkdfKey = await crypto.subtle.importKey('raw', toBuf(ikm), 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: toBuf(salt), info: toBuf(info) },
    hkdfKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

type SubtleKem = {
  encapsulateBits(alg: unknown, key: CryptoKey): Promise<{ sharedKey: ArrayBuffer; ciphertext: ArrayBuffer }>;
  decapsulateBits(alg: unknown, key: CryptoKey, ciphertext: ArrayBuffer): Promise<ArrayBuffer>;
};
const subtleKem = () => crypto.subtle as unknown as SubtleKem;

/** ECIES wrap (v1): only the holder of the recipient's KEM private key can open. */
export async function kemWrap(
  payload: Uint8Array,
  recipientKemPubSpkiB64: string
): Promise<WrappedKeyV1> {
  const recipientPub = await importKemPub(recipientKemPubSpkiB64);
  const eph = (await crypto.subtle.generateKey(KEM_ALGO, true, ['deriveBits'])) as CryptoKeyPair;
  const kek = await kekFrom(await ecdhSecret(eph.privateKey, recipientPub), HKDF_INFO);
  const iv = crypto.getRandomValues(new Uint8Array(WRAP_IV_BYTES));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, kek, toBuf(payload));
  const ephSpki = await crypto.subtle.exportKey('spki', eph.publicKey);
  return { epk: b64urlEncode(ephSpki), iv: b64urlEncode(toBuf(iv)), ct: b64urlEncode(ct) };
}

/** Hybrid wrap (v2): opening needs BOTH the recipient's ECDH and ML-KEM private keys. */
export async function kemWrapV2(
  payload: Uint8Array,
  recipientKemPubSpkiB64: string,
  recipientMlkemPubSpkiB64: string
): Promise<WrappedKeyV2> {
  const recipientPub = await importKemPub(recipientKemPubSpkiB64);
  const recipientMlkem = await importMlkemPub(recipientMlkemPubSpkiB64);
  const eph = (await crypto.subtle.generateKey(KEM_ALGO, true, ['deriveBits'])) as CryptoKeyPair;
  const ssEcdh = await ecdhSecret(eph.privateKey, recipientPub);
  const { sharedKey, ciphertext } = await subtleKem().encapsulateBits(MLKEM_ALGO, recipientMlkem);
  const ephSpki = await crypto.subtle.exportKey('spki', eph.publicKey);
  const salt = await wrapTranscriptSalt(
    new Uint8Array(ephSpki),
    b64urlDecode(recipientKemPubSpkiB64),
    new Uint8Array(ciphertext),
    b64urlDecode(recipientMlkemPubSpkiB64)
  );
  const kek = await kekFrom(concatBytes(ssEcdh, new Uint8Array(sharedKey)), HKDF_INFO_V2, salt);
  const iv = crypto.getRandomValues(new Uint8Array(WRAP_IV_BYTES));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, kek, toBuf(payload));
  return {
    v: 2,
    epk: b64urlEncode(ephSpki),
    kemCt: b64urlEncode(ciphertext),
    iv: b64urlEncode(toBuf(iv)),
    ct: b64urlEncode(ct)
  };
}

/**
 * The wrap a recipient should get: v2 when they published an ML-KEM key and
 * this runtime can encapsulate, v1 otherwise. A v2 recipient that has to take
 * v1 (the sender's runtime has no ML-KEM) is never downgraded silently: the
 * line is logged under KEM_DOWNGRADE_TAG.
 */
export async function kemWrapFor(payload: Uint8Array, recipient: KemRecipient): Promise<WrappedKey> {
  if (recipient.mlkemPubSpkiB64) {
    if ((await pqCapabilities()).mlkem768) {
      return kemWrapV2(payload, recipient.kemPubSpkiB64, recipient.mlkemPubSpkiB64);
    }
    console.warn(KEM_DOWNGRADE_TAG, 'recipient knows v2, this runtime has no ML-KEM — wrapping v1');
  }
  return kemWrap(payload, recipient.kemPubSpkiB64);
}

/** The version of a wrap: 2 for the hybrid, 1 for everything else (legacy rows carry no `v`). */
export function wrapVersion(wrapped: WrappedKey): 1 | 2 {
  return (wrapped as { v?: unknown }).v === 2 ? 2 : 1;
}

export async function kemUnwrap(
  wrapped: WrappedKey,
  myKem: KemPrivate
): Promise<Uint8Array | null> {
  const pair = myKem && typeof myKem === 'object' && 'ecdh' in myKem ? myKem : null;
  const ecdh = pair ? pair.ecdh : (myKem as CryptoKey);
  const mlkem = pair ? (pair.mlkem ?? null) : null;
  const myEcdhSpki = pair?.kemPubSpkiB64 ?? null;
  const myMlkemSpki = pair?.mlkemPubSpkiB64 ?? null;
  const v = (wrapped as { v?: unknown }).v;
  if (v !== undefined && v !== 2) return null; // a version this code does not know
  try {
    const ephPub = await importKemPub(wrapped.epk);
    const ssEcdh = await ecdhSecret(ecdh, ephPub);
    let kek: CryptoKey;
    if (wrapVersion(wrapped) === 2) {
      const w = wrapped as WrappedKeyV2;
      // a v2 wrap needs this device's ML-KEM key, and both its public keys for the transcript
      if (!mlkem || !myEcdhSpki || !myMlkemSpki) return null;
      const kemCt = b64urlDecode(w.kemCt);
      if (kemCt.length !== MLKEM768_CT_BYTES) return null;
      const ssMlkem = new Uint8Array(await subtleKem().decapsulateBits(MLKEM_ALGO, mlkem, toBuf(kemCt)));
      const salt = await wrapTranscriptSalt(
        b64urlDecode(w.epk),
        b64urlDecode(myEcdhSpki),
        kemCt,
        b64urlDecode(myMlkemSpki)
      );
      kek = await kekFrom(concatBytes(ssEcdh, ssMlkem), HKDF_INFO_V2, salt);
    } else {
      kek = await kekFrom(ssEcdh, HKDF_INFO);
    }
    const pt = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: b64urlDecode(wrapped.iv) },
      kek,
      toBuf(b64urlDecode(wrapped.ct))
    );
    return new Uint8Array(pt);
  } catch {
    return null; // wrong key or tampered — indistinguishable by design
  }
}
