// Builds the cross-language test vectors in spec/consent-v1/ (the contract of
// docs/SPEC_CONSENT_FORMAT.md). Everything here runs THROUGH the reference
// TS implementation — signCanonical, project, computeStateRoot, normalizeState
// — so the files freeze exactly what this codebase produces today. A second
// implementation (Rust/WASM) is conformant when it reproduces them.
//
// Deterministic by construction: keys are derived from
// sha256("1lev1-consent-v1/<label>"), nonces / IVs / ephemeral keys the same
// way, timestamps are literals, and Ed25519 signatures are deterministic
// (RFC 8032). The one exception is ECDSA-P256, whose WebCrypto signatures are
// randomized: that signature is frozen — reused from `previous` when its body
// is unchanged — and checked by verification only.
//
// Hand-written expectations (the canonical strings, the RFC 8032 vector) are
// asserted here before anything is returned: a builder that disagrees with
// them throws instead of writing a wrong contract.

import { createECDH } from 'node:crypto';
import { canonicalize, type JsonValue } from '$lib/crypto/canonical';
import { signCanonical, bodyForSigning, bodyWithSig } from '$lib/crypto/sign';
import { b64urlEncode, b64urlDecode } from '$lib/crypto/b64';
import { canonicalBytes } from '$lib/crypto/canonical';
import { isLowS, mirrorS, normalizeLowS } from '$lib/crypto/lowS';
import { deviceFingerprint } from '$lib/crypto/deviceId';
import { ED25519_L, ed25519AddOrder2, ed25519BaseMul, ed25519LeToBig } from '$lib/crypto/ed25519Strict';
import type { ConsentEvent, Delta } from '$lib/consent/event';
import { project, topoSort, emptyState, type ProjectState } from '$lib/consent/projection';
import { verifyQuorum, type QuorumProof, type QuorumResult, type QuorumRule } from '$lib/consent/quorum';
import { checkDeltas } from '$lib/consent/deltaCheck';
import { compareIds } from '$lib/consent/ids';
import { dedupeKey } from '$lib/consent/event';
import { computeStateRoot, normalizeState, stateVersionForEvent } from '$lib/consent/stateRoot';
import { isConsentEventShape } from '$lib/consent/event';
import { computeHeads } from '$lib/space/protocol';
import { keyCommitment } from '$lib/space/e2e/epoch';
import { pqCapabilities } from '$lib/crypto/pqCapabilities';

export const VECTOR_FILES = ['canonical', 'signatures', 'events', 'e2e', 'quorum'] as const;
export type VectorFile = (typeof VECTOR_FILES)[number];
export type VectorSet = Record<VectorFile, Record<string, unknown>>;

const LABEL_PREFIX = '1lev1-consent-v1/';
const enc = new TextEncoder();

// ── byte helpers ────────────────────────────────────────────────────────────

function toBuf(u8: Uint8Array): ArrayBuffer {
  return u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) as ArrayBuffer;
}

export function hex(u8: Uint8Array | ArrayBuffer): string {
  const v = u8 instanceof Uint8Array ? u8 : new Uint8Array(u8);
  return [...v].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function unhex(s: string): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(s.length / 2));
  for (let i = 0; i < out.length; i++) out[i] = parseInt(s.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

async function sha256(bytes: Uint8Array): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', toBuf(bytes)));
}

/** sha256("1lev1-consent-v1/<label>") — the derivation every seed/nonce/IV uses. */
export async function derive(label: string): Promise<Uint8Array> {
  return sha256(enc.encode(LABEL_PREFIX + label));
}

function assertEq(actual: unknown, expected: unknown, what: string): void {
  if (actual !== expected) {
    throw new Error(`vectors: ${what}\n  expected ${String(expected)}\n  actual   ${String(actual)}`);
  }
}

// ── keys ────────────────────────────────────────────────────────────────────

// PKCS#8 wrapper of a raw 32-byte Ed25519 seed (RFC 8410).
const PKCS8_ED25519_PREFIX = '302e020100300506032b657004220420';

export type EdKey = {
  label: string;
  seedHex: string;
  publicKeyHex: string;
  spki: string; // b64url(SPKI DER) — the `device` value
  privateKey: CryptoKey;
  publicKey: CryptoKey;
};

export async function edKeyFromSeed(label: string, seed: Uint8Array): Promise<EdKey> {
  const pkcs8 = concat(unhex(PKCS8_ED25519_PREFIX), seed);
  const privateKey = await crypto.subtle.importKey('pkcs8', toBuf(pkcs8), { name: 'Ed25519' }, true, ['sign']);
  const jwk = await crypto.subtle.exportKey('jwk', privateKey);
  const publicKey = await crypto.subtle.importKey(
    'jwk',
    { kty: 'OKP', crv: 'Ed25519', x: jwk.x },
    { name: 'Ed25519' },
    true,
    ['verify']
  );
  const spkiBuf = await crypto.subtle.exportKey('spki', publicKey);
  const raw = await crypto.subtle.exportKey('raw', publicKey);
  return {
    label,
    seedHex: hex(seed),
    publicKeyHex: hex(raw),
    spki: b64urlEncode(spkiBuf),
    privateKey,
    publicKey
  };
}

async function edKey(label: string): Promise<EdKey> {
  return edKeyFromSeed(label, await derive('ed25519/' + label));
}

type P256Material = { dHex: string; x: string; y: string; spki: string };

/** P-256 scalar d from a label; x/y from node's ECDH (WebCrypto cannot derive them). */
async function p256Material(label: string): Promise<P256Material> {
  const d = await derive('p256/' + label);
  const ecdh = createECDH('prime256v1');
  ecdh.setPrivateKey(Buffer.from(d));
  const pub = new Uint8Array(ecdh.getPublicKey()); // 04 ‖ x ‖ y
  const x = b64urlEncode(pub.slice(1, 33));
  const y = b64urlEncode(pub.slice(33, 65));
  const pubKey = await crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', x, y },
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['verify']
  );
  return { dHex: hex(d), x, y, spki: b64urlEncode(await crypto.subtle.exportKey('spki', pubKey)) };
}

function p256Jwk(m: P256Material): JsonWebKey {
  return { kty: 'EC', crv: 'P-256', x: m.x, y: m.y, d: b64urlEncode(unhex(m.dHex)) };
}

// ── canonical.json ──────────────────────────────────────────────────────────

type CanonCase = { name: string; note?: string; input: string; canonical: string };
type CanonReject = { name: string; note: string; input: string };

// `input` is JSON TEXT: the parse step is part of the contract (numbers parse
// to IEEE-754 doubles, escapes resolve before NFC). `canonical` is hand-written.
const CANON_CASES: CanonCase[] = [
  { name: 'key-order-basic', input: '{"b":1,"a":2}', canonical: '{"a":2,"b":1}' },
  {
    name: 'key-order-utf16-not-utf8',
    note: 'U+1F600 is the surrogate pair D83D DE00, which sorts BEFORE U+E000 in UTF-16; in UTF-8 byte order it would sort after.',
    input: String.raw`{"":1,"😀":2}`,
    canonical: '{"\u{1F600}":2,"":1}'
  },
  {
    name: 'key-order-case-digits-empty',
    note: 'Plain code-unit order: no numeric ordering of integer-like keys, uppercase before lowercase.',
    input: '{"a":1,"B":2,"10":3,"9":4,"":5}',
    canonical: '{"":5,"10":3,"9":4,"B":2,"a":1}'
  },
  { name: 'whitespace-removed', input: '{ "a" : [ 1 , 2 ] ,\n "b" : { } }', canonical: '{"a":[1,2],"b":{}}' },
  { name: 'array-order-preserved', input: '[3,1,2]', canonical: '[3,1,2]' },
  {
    name: 'nested',
    input: '{"z":{"y":[{"b":null,"a":true}],"x":false}}',
    canonical: '{"z":{"x":false,"y":[{"a":true,"b":null}]}}'
  },
  {
    name: 'numbers-ecmascript',
    note: 'Every number is an IEEE-754 double, printed by ECMAScript Number::toString. 9007199254740993 is not representable and parses to ...992 — a parser that keeps exact integers (serde_json u64) is non-conformant.',
    input: '[0,-0,1,-1,1.5,0.1,1e21,1e20,1e-7,1e-6,5e-324,1.7976931348623157e308,9007199254740993,0.30000000000000004,123456789012345680000,100,1E2]',
    canonical: '[0,0,1,-1,1.5,0.1,1e+21,100000000000000000000,1e-7,0.000001,5e-324,1.7976931348623157e+308,9007199254740992,0.30000000000000004,123456789012345680000,100,100]'
  },
  {
    name: 'string-escapes',
    note: 'Only " \\ and U+0000–U+001F are escaped (short forms for \\b \\t \\n \\f \\r, lowercase \\u00xx otherwise). "/", DEL and U+2028 are emitted raw.',
    input: String.raw`"\u0000\u0007\b\t\n\f\r\u001f\"\\\/\u007f é"`,
    canonical: String.raw`"\u0000\u0007\b\t\n\f\r\u001f\"\\/` + '\u007f é"'
  },
  {
    name: 'nfc-string',
    note: 'e + U+0301 COMBINING ACUTE becomes U+00E9 (ours — RFC 8785 has no normalization step).',
    input: String.raw`"café"`,
    canonical: '"café"'
  },
  {
    name: 'nfc-key-sorted-after-normalization',
    note: 'The key is normalized to U+00E9 first and THEN sorted, so it lands after "f".',
    input: String.raw`{"é":1,"f":2}`,
    canonical: '{"f":2,"é":1}'
  },
  {
    name: 'hebrew-and-emoji',
    input: '{"name":"רקמה \u{1F3A8}","n":[]}',
    canonical: '{"n":[],"name":"רקמה \u{1F3A8}"}'
  },
  {
    name: 'unicode-escapes-resolved',
    input: String.raw`"רקמה"`,
    canonical: '"רקמה"'
  }
];

const CANON_REJECTS: CanonReject[] = [
  { name: 'lone-high-surrogate', note: 'Not representable in strict UTF-8.', input: String.raw`"\ud800"` },
  { name: 'lone-low-surrogate-in-key', note: 'Keys are held to the same rule.', input: String.raw`{"\udc00":1}` },
  {
    name: 'nfc-duplicate-keys',
    note: 'U+00E9 and e+U+0301 normalize to the same key.',
    input: String.raw`{"é":1,"é":2}`
  },
  { name: 'non-finite-number', note: '1e400 overflows to Infinity.', input: '1e400' }
];

async function buildCanonical(): Promise<Record<string, unknown>> {
  const cases = [];
  for (const c of CANON_CASES) {
    const got = canonicalize(JSON.parse(c.input) as JsonValue);
    assertEq(got, c.canonical, `canonical case ${c.name}`);
    cases.push({ ...c, sha256: b64urlEncode(toBuf(await sha256(enc.encode(got)))) });
  }
  for (const r of CANON_REJECTS) {
    let threw = false;
    try {
      canonicalize(JSON.parse(r.input) as JsonValue);
    } catch {
      threw = true;
    }
    if (!threw) throw new Error(`vectors: canonical reject case ${r.name} was accepted`);
  }
  return {
    about: 'Canonical JSON (SPEC_CONSENT_FORMAT §2). Parse `input` as JSON text, canonicalize, compare to `canonical`; sha256 is b64url(SHA-256(UTF-8(canonical))). Every `rejects` entry must fail (at parse or at canonicalization).',
    cases,
    rejects: CANON_REJECTS
  };
}

// ── signed objects ──────────────────────────────────────────────────────────

type Obj = Record<string, unknown>;

function strip(o: Obj): Obj {
  const out: Obj = {};
  for (const [k, v] of Object.entries(o)) if (v !== undefined) out[k] = v;
  return out;
}

async function signWith(body: Obj, key: CryptoKey, algo: 'Ed25519' | 'ECDSA-P256'): Promise<Obj> {
  const clean = strip(body);
  const { sig, id } = await signCanonical(clean as JsonValue, key, algo);
  return { ...clean, sig, id };
}

function describeSigned(o: Obj): Obj {
  return {
    canonicalBody: canonicalize(bodyForSigning(o as { id: string; sig: string })),
    canonicalBodyWithSig: canonicalize(bodyWithSig(o as { id: string; sig: string }))
  };
}

// RFC 8032 §7.1 TEST 1 — the independent anchor that pins the Ed25519
// key-import path (seed → public key → signature) to the standard.
const RFC8032_TEST1 = {
  seedHex: '9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60',
  publicKeyHex: 'd75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a',
  messageHex: '',
  signatureHex:
    'e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e065224901555fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b'
};

const ACTORS = ['alice', 'bob', 'carol'] as const;
type Actor = (typeof ACTORS)[number];
const userId = (a: Actor) => `u-${a}`;

const T0 = 1_760_000_000_000;

async function nonceFor(label: string): Promise<string> {
  return b64urlEncode(toBuf((await derive('nonce/' + label)).slice(0, 16)));
}

/** Flip a zero padding bit in the last b64url char: same bytes to atob, a different string. */
function nonCanonicalB64(s: string): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const last = alphabet.indexOf(s[s.length - 1]);
  return s.slice(0, -1) + alphabet[last | 1];
}

// ── B3 (O-1): Ed25519 edges ─────────────────────────────────────────────────

/**
 * Raw (key, message, signature) triples at the edges where Ed25519 libraries
 * disagree, each with what SPEC §3 rules 1–4 decide. Built from alice's seed
 * by hand-rolled RFC 8032 signing, so every case is deterministic.
 */
async function buildEd25519Edge(alice: EdKey): Promise<Obj[]> {
  const sha512 = async (...parts: Uint8Array[]) =>
    ed25519LeToBig(new Uint8Array(await crypto.subtle.digest('SHA-512', toBuf(concat(...parts))))) % ED25519_L;
  const le32 = (n: bigint) => {
    const out = new Uint8Array(32);
    for (let i = 0; i < 32; i++) { out[i] = Number(n & 0xffn); n >>= 8n; }
    return out;
  };
  const h = new Uint8Array(await crypto.subtle.digest('SHA-512', toBuf(unhex(alice.seedHex))));
  const aBytes = h.slice(0, 32);
  aBytes[0] &= 248; aBytes[31] &= 127; aBytes[31] |= 64;
  const a = ed25519LeToBig(aBytes);
  const prefix = h.slice(32);
  const A = unhex(alice.publicKeyHex);
  const kOf = (R: Uint8Array, key: Uint8Array, m: Uint8Array) => sha512(R, key, m);
  const signOver = async (key: Uint8Array, m: Uint8Array) => {
    const r = await sha512(prefix, m);
    const R = ed25519BaseMul(r);
    const S = (r + (await kOf(R, key, m)) * a) % ED25519_L;
    return concat(R, le32(S));
  };
  const IDENTITY = le32(1n);
  const P = (1n << 255n) - 19n;
  /** First 'label/i' whose challenge k is even — a torsion of order 2 then cancels. */
  const evenK = async (label: string, R: (m: Uint8Array) => Promise<Uint8Array> | Uint8Array, key: Uint8Array) => {
    for (let i = 0; ; i++) {
      const m = enc.encode(label + '/' + i);
      if ((await kOf(await R(m), key, m)) % 2n === 0n) return m;
    }
  };

  // 1. the honest signature — and the hand-rolled signer matches WebCrypto.
  const mValid = enc.encode('edge/valid');
  const sigValid = await signOver(A, mValid);
  assertEq(hex(sigValid), hex(await crypto.subtle.sign({ name: 'Ed25519' }, alice.privateKey, toBuf(mValid))), 'hand-rolled Ed25519 = WebCrypto');

  // 2. S + L: the same point equation, a second encoding of S.
  const sigSL = concat(sigValid.slice(0, 32), le32(ed25519LeToBig(sigValid.slice(32)) + ED25519_L));

  // 3–5. small-order / non-canonical keys with R = O, S = 0.
  const zeroSig = concat(IDENTITY, le32(0n));
  const mAny = enc.encode('edge/any message');
  const order2 = le32(P - 1n);
  const mOrder2 = await evenK('edge/order2', () => IDENTITY, order2);

  // 6. alice's key plus an order-2 point, signed with alice's scalar.
  const mixed = ed25519AddOrder2(A);
  const mMixed = await evenK('edge/mixed', async (m) => ed25519BaseMul(await sha512(prefix, m)), mixed);
  const sigMixed = await signOver(mixed, mMixed);

  // 7. R = O under an honest key: S = k·a.
  const mIdR = enc.encode('edge/identity-r');
  const sigIdR = concat(IDENTITY, le32(((await kOf(IDENTITY, A, mIdR)) * a) % ED25519_L));

  const row = (name: string, key: Uint8Array, m: Uint8Array, sig: Uint8Array, expect: 'accept' | 'reject', reason: string | null, note: string) => ({
    name, publicKeyHex: hex(key), messageHex: hex(m), signatureHex: hex(sig), expect, ...(reason ? { reason } : {}), note
  });
  return [
    row('honest', A, mValid, sigValid, 'accept', null, 'RFC 8032 signature by alice.'),
    row('s-plus-l', A, mValid, sigSL, 'reject', 'bad_signature:non_canonical_s', 'Rule 2. S + L satisfies the same equation; S must be < L.'),
    row('identity-key', le32(1n), mAny, zeroSig, 'reject', 'weak_key:small_order', 'Rule 1. A = O: R = O, S = 0 verifies EVERY message under a cofactorless verifier that skips the key check.'),
    row('order-2-key', order2, mOrder2, zeroSig, 'reject', 'weak_key:small_order', 'Rule 1. A of order 2; the message is chosen so k is even and R = O, S = 0 satisfies the equation.'),
    row('non-canonical-identity-key', le32(P + 1n), mAny, zeroSig, 'reject', 'weak_key:non_canonical', 'Rule 1. y = p + 1 ≡ 1: the identity in a second spelling.'),
    row('mixed-order-key', mixed, mMixed, sigMixed, 'reject', 'weak_key:mixed_order', 'Rule 1. A + T (T of order 2), signed with alice\u2019s scalar; k is even so the cofactorless equation holds.'),
    row('identity-r', A, mIdR, sigIdR, 'reject', 'bad_signature:identity_r', 'Rule 3. R = O and S = k·a under an honest key: the cofactorless equation holds; dalek verify_strict refuses it.')
  ];
}

async function buildSignatures(
  keys: Record<string, EdKey>,
  firstEvent: Obj,
  previous: Obj | undefined
): Promise<Record<string, unknown>> {
  // RFC 8032 anchor.
  const rfc = await edKeyFromSeed('rfc8032-test1', unhex(RFC8032_TEST1.seedHex));
  assertEq(rfc.publicKeyHex, RFC8032_TEST1.publicKeyHex, 'RFC 8032 public key');
  const rfcSig = hex(await crypto.subtle.sign({ name: 'Ed25519' }, rfc.privateKey, new Uint8Array(0)));
  assertEq(rfcSig, RFC8032_TEST1.signatureHex, 'RFC 8032 signature');

  // A minimal, non-event signed object: the pipeline is shape-agnostic.
  const minimal = await signWith(
    { v: 1, actor: 'u-alice', device: keys.alice.spki, note: 'שלום', n: 1.5 },
    keys.alice.privateKey,
    'Ed25519'
  );

  // DeviceCert: alice's laptop authorizes her phone (T7).
  const certBody = {
    v: 1,
    kind: 'deviceCert',
    userId: 'u-alice',
    devicePubKey: keys['alice-phone'].spki,
    deviceLabel: 'טלפון',
    capabilities: ['sign'],
    notBefore: T0,
    parentDevicePubKey: keys.alice.spki,
    actor: 'u-alice',
    device: keys.alice.spki,
    nonce: await nonceFor('deviceCert/alice-phone')
  };
  const deviceCert = await signWith(certBody, keys.alice.privateKey, 'Ed25519');

  // ECDSA-P256 (the fallback algorithm; iOS Secure Enclave's only curve).
  const dave = await p256Material('dave');
  const daveBody = strip({
    v: 1,
    actor: 'u-dave',
    device: dave.spki,
    action: 'project.join',
    subject: { type: 'project', id: 'p-1' },
    parents: [],
    ts: T0,
    nonce: await nonceFor('p256/dave')
  });
  const prevP256 = (previous?.valid as Obj[] | undefined)?.find((v) => v.name === 'ecdsa-p256-event')?.object as
    | Obj
    | undefined;
  let p256Event: Obj;
  if (prevP256 && canonicalize(bodyForSigning(prevP256 as { id: string; sig: string })) === canonicalize(daveBody as JsonValue)) {
    p256Event = prevP256; // frozen: ECDSA signatures are randomized
  } else {
    const priv = await crypto.subtle.importKey('jwk', p256Jwk(dave), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    p256Event = await signWith(daveBody, priv, 'ECDSA-P256');
  }

  // O-2 (B2): the same signing act in its HIGH-S mirror. Derived from the
  // frozen event, so it is deterministic. A verifier accepts it (events signed
  // before the signer normalised stay valid); a signer never emits it.
  const frozenSig = b64urlDecode(p256Event.sig as string);
  const highSig = isLowS(frozenSig) ? mirrorS(frozenSig) : frozenSig;
  const highSBody = bodyForSigning(p256Event as { id: string; sig: string }) as Obj;
  const highSSigB64 = b64urlEncode(highSig);
  const highSEvent: Obj = {
    ...highSBody,
    sig: highSSigB64,
    id: b64urlEncode(await crypto.subtle.digest('SHA-256', canonicalBytes({ ...highSBody, sig: highSSigB64 } as JsonValue)))
  };
  const lowSSig = b64urlEncode(normalizeLowS(highSig));

  // B4 (O-7): `device` as the 43-char fingerprint b64url(SHA-256(SPKI DER)).
  // Ed25519 is deterministic, so these rebuild byte for byte.
  const aliceId = await deviceFingerprint(keys.alice.spki);
  const fpEvent = await signWith(
    strip({
      v: 1,
      actor: 'u-alice',
      device: aliceId,
      action: 'project.join',
      subject: { type: 'project', id: 'p-1' },
      parents: [],
      ts: T0,
      nonce: await nonceFor('deviceId/alice')
    }),
    keys.alice.privateKey,
    'Ed25519'
  );
  const fpCert = await signWith(
    { ...certBody, device: aliceId, nonce: await nonceFor('deviceCert/alice-phone/by-id') },
    keys.alice.privateKey,
    'Ed25519'
  );
  // bob's event naming bob's key by deviceId, but signed with alice's key: the
  // lookup finds a key (bob's, under bob), and it is the wrong one.
  const { id: _fi, sig: _fs, ...fpBody } = fpEvent;
  const fpOtherKey = await signWith(
    { ...fpBody, actor: 'u-bob', device: await deviceFingerprint(keys.bob.spki) },
    keys.alice.privateKey,
    'Ed25519'
  );
  const fpUnknown = { ...fpEvent, device: await deviceFingerprint((await edKey('mallory')).spki) };
  // 43 characters, 32 bytes under a lenient decoder — but not the canonical
  // spelling, so it is no fingerprint (and no SPKI either).
  const fpNonCanonical = { ...fpEvent, device: nonCanonicalB64(aliceId) };

  const tamperedPredicate = { ...firstEvent, predicate: { settings: { name: 'זיוף', restime: 172800000 } } };
  const badId = { ...firstEvent, id: b64urlEncode(toBuf(await derive('not-the-id'))) };
  const badSigEncoding = { ...firstEvent, sig: nonCanonicalB64(firstEvent.sig as string) };
  // A real key that is deliberately absent from `keys` below.
  const unknownDevice = { ...firstEvent, device: (await edKey('mallory')).spki };
  const loneSurrogate = { ...minimal, note: '\ud800' };
  const nfcDuplicate = { ...minimal, note: { 'é': 1, 'é': 2 } };
  const otherSigner = { ...minimal, sig: (deviceCert.sig as string) };

  return {
    about: 'Signed objects (SPEC_CONSENT_FORMAT §3). Resolve `device` against `keys`; every `valid` object must verify, every `invalid` one must fail with the given reason class. Ed25519 objects must also be reproduced byte-for-byte by re-signing their body.',
    deviceIdRule: 'device is either the SPKI (b64url) or its deviceId = b64url(SHA-256(SPKI DER)), 43 chars (SPEC §1, O-7). A 43-char canonical b64url string of 32 bytes is a deviceId; nothing else is. Resolve by either; both forms are valid forever.',
    rfc8032: RFC8032_TEST1,
    ed25519EdgeRule: 'Rules of SPEC §3 (O-1): (1) A canonical, on the curve, in the prime-order subgroup; (2) S < L; (3) R ≠ identity; (4) cofactorless equation, R compared as bytes. Run each ed25519Edge triple through all four; `reason` is the first rule that fails.',
    ed25519Edge: await buildEd25519Edge(keys.alice),
    keys: [
      ...(await Promise.all(Object.values(keys).map(async (k) => ({
        label: k.label,
        alg: 'Ed25519',
        seedHex: k.seedHex,
        publicKeyHex: k.publicKeyHex,
        spki: k.spki,
        deviceId: await deviceFingerprint(k.spki)
      })))),
      { label: 'dave', alg: 'ECDSA-P256', dHex: dave.dHex, spki: dave.spki, deviceId: await deviceFingerprint(dave.spki) }
    ],
    valid: [
      { name: 'minimal-object', alg: 'Ed25519', object: minimal, ...describeSigned(minimal) },
      { name: 'consent-event', alg: 'Ed25519', object: firstEvent, ...describeSigned(firstEvent) },
      { name: 'device-cert', alg: 'Ed25519', object: deviceCert, ...describeSigned(deviceCert) },
      {
        name: 'ecdsa-p256-event',
        alg: 'ECDSA-P256',
        note: 'Signature is frozen (ECDSA is randomized): verify only. IEEE P1363 r‖s, 64 bytes — not DER.',
        object: p256Event,
        ...describeSigned(p256Event)
      },
      {
        name: 'ecdsa-p256-high-s-event',
        alg: 'ECDSA-P256',
        note: 'The ecdsa-p256-event signing act with s replaced by n − s (SPEC §3, O-2). A verifier MUST accept it; a signer MUST NOT emit it — normalising its sig gives `lowSSig`. Same body, different sig ⇒ different id: why signers normalise.',
        object: highSEvent,
        lowSSig,
        ...describeSigned(highSEvent)
      },
      {
        name: 'device-id-event',
        alg: 'Ed25519',
        note: 'device is the deviceId of the signing key (SPEC §1, O-7): b64url(SHA-256(SPKI DER)), 43 chars. A verifier resolves either form; this is the same key as consent-event.',
        object: fpEvent,
        ...describeSigned(fpEvent)
      },
      {
        name: 'device-cert-by-device-id',
        alg: 'Ed25519',
        note: 'device-cert with device = the deviceId of the parent; parentDevicePubKey stays the SPKI. The alias check is "device names the parent", not string equality.',
        object: fpCert,
        ...describeSigned(fpCert)
      }
    ],
    invalid: [
      { name: 'tampered-predicate', reason: 'bad_signature', object: tamperedPredicate },
      { name: 'wrong-id', reason: 'bad_id', object: badId },
      { name: 'non-canonical-sig-encoding', reason: 'bad_sig_encoding', note: 'Decodes to the same 64 bytes under a lenient decoder; must still be rejected.', object: badSigEncoding },
      { name: 'unknown-device', reason: 'unknown_or_revoked_device', object: unknownDevice },
      { name: 'signature-by-another-object', reason: 'bad_signature', object: otherSigner },
      { name: 'lone-surrogate-in-body', reason: 'non_canonical_body', object: loneSurrogate },
      { name: 'nfc-duplicate-keys-in-body', reason: 'non_canonical_body', object: nfcDuplicate },
      { name: 'device-id-of-unknown-key', reason: 'unknown_or_revoked_device', object: fpUnknown },
      { name: 'device-id-of-another-key', reason: 'bad_signature', note: 'actor u-bob, device = deviceId of bob, signed with the key of alice.', object: fpOtherKey },
      { name: 'device-id-non-canonical-spelling', reason: 'unknown_or_revoked_device', note: 'Same 32 bytes as the deviceId of alice under a lenient decoder; not a deviceId, not an SPKI.', object: fpNonCanonical }
    ]
  };
}

// ── quorum.json — QuorumProof rules and declared deltas (O-4) ───────────────
//
// Both checks run in strict-mode verification (SPEC §7), so a second
// implementation that disagrees with either one splits the rikma. Every
// expectation is computed by quorum.ts / deltaCheck.ts — this file freezes
// what they answer today, reasons included.

/** The part of ProjectState that checkDeltas reads, in the vector's JSON form. */
export type DeltaStateJson = {
  members: string[];
  balances: Record<string, string>; // agorot, decimal string
  tosplits?: Record<string, { approved: boolean }>;
  rounds?: Record<string, { current: number; start: number; closed?: { round: number; reachedAt: number; decision: 'approve' | 'reject' } }>;
};

export function deltaStateFromJson(j: DeltaStateJson): ProjectState {
  const s = emptyState('p-1');
  for (const m of j.members) s.members.add(m);
  for (const [m, a] of Object.entries(j.balances)) s.balances.set(m, BigInt(a));
  for (const [id, t] of Object.entries(j.tosplits ?? {})) {
    s.tosplits.set(id, { id, createdBy: '', createdAt: 0, predicate: undefined, votes: new Map(), approved: t.approved });
  }
  for (const [k, r] of Object.entries(j.rounds ?? {})) s.rounds.set(k, { ...r });
  return s;
}

const sortAgreers = (r: QuorumResult): Obj =>
  r.ok ? { ok: true, agreers: [...r.agreers].sort(compareIds) } : { ok: false, reason: r.reason };

async function buildQuorum(keys: Record<string, EdKey>): Promise<Record<string, unknown>> {
  const VOTE = 'mission.approve.vote';
  const subject = { type: 'mission', id: 'm-1' };
  const vote = async (label: string, actor: Actor, what: boolean, t: number, action = VOTE): Promise<ConsentEvent> =>
    (await signWith(
      {
        v: 1,
        actor: userId(actor),
        device: keys[actor].spki,
        action,
        subject,
        predicate: action === VOTE ? { what, order: 0 } : { hoursDone: 8 },
        parents: [],
        ts: T0 + t,
        nonce: await nonceFor(`quorum/${label}`)
      },
      keys[actor].privateKey,
      'Ed25519'
    )) as unknown as ConsentEvent;

  const ev = {
    context: await vote('context', 'bob', true, 0, 'mission.complete'),
    aliceYes: await vote('alice-yes', 'alice', true, 10),
    bobYes: await vote('bob-yes', 'bob', true, 20),
    carolYes: await vote('carol-yes', 'carol', true, 30),
    carolNo: await vote('carol-no', 'carol', false, 40) // later than carolYes: her re-vote
  };
  type V = keyof typeof ev;
  const events = new Map(Object.values(ev).map((e) => [e.id, e]));
  const all = ['u-alice', 'u-bob', 'u-carol'];
  const absent = b64urlEncode(toBuf(await derive('quorum/absent-evidence')));

  type Case = {
    name: string;
    rule: QuorumRule;
    evidence: (V | '!absent')[];
    eligible?: string[];
    weights?: Record<string, string>;
    attestedTs?: number;
  };
  const W = { 'u-alice': '100000', 'u-bob': '50000', 'u-carol': '0' };
  const cases: Case[] = [
    { name: 'unanimous-pass', rule: { kind: 'unanimous' }, evidence: ['aliceYes', 'bobYes', 'carolYes'] },
    { name: 'unanimous-context-event-skipped', rule: { kind: 'unanimous' }, evidence: ['context', 'aliceYes', 'bobYes', 'carolYes'] },
    { name: 'unanimous-revote-no-wins', rule: { kind: 'unanimous' }, evidence: ['aliceYes', 'bobYes', 'carolYes', 'carolNo'] },
    { name: 'unanimous-missing-voter', rule: { kind: 'unanimous' }, evidence: ['aliceYes', 'bobYes'] },
    { name: 'majority-pass', rule: { kind: 'majority' }, evidence: ['aliceYes', 'bobYes'] },
    { name: 'majority-fail', rule: { kind: 'majority' }, evidence: ['aliceYes', 'carolNo'] },
    { name: 'k-of-n-pass', rule: { kind: 'k-of-n', k: 2 }, evidence: ['aliceYes', 'bobYes'] },
    { name: 'k-of-n-fail', rule: { kind: 'k-of-n', k: 3 }, evidence: ['aliceYes', 'bobYes'] },
    { name: 'agreers-only-pass', rule: { kind: 'agreers-only' }, evidence: ['aliceYes'] },
    { name: 'agreers-only-fail', rule: { kind: 'agreers-only' }, evidence: ['carolNo'] },
    // O-10: a "no" is leaving the agreers, never a veto.
    { name: 'agreers-only-no-leaves', rule: { kind: 'agreers-only' }, evidence: ['aliceYes', 'bobYes', 'carolNo'] },
    { name: 'agreers-only-revote-no-leaves', rule: { kind: 'agreers-only' }, evidence: ['aliceYes', 'carolYes', 'carolNo'] },
    { name: 'timeout-pass', rule: { kind: 'timeout', expectedEnd: T0 + 1000, clockTolerance: 100 }, evidence: [], attestedTs: T0 + 900 },
    { name: 'timeout-too-early', rule: { kind: 'timeout', expectedEnd: T0 + 1000, clockTolerance: 100 }, evidence: [], attestedTs: T0 + 899 },
    { name: 'timeout-needs-attestedTs', rule: { kind: 'timeout', expectedEnd: T0 + 1000, clockTolerance: 100 }, evidence: [] },
    { name: 'weighted-unanimous-positive-pass', rule: { kind: 'weighted-unanimous-positive' }, evidence: ['aliceYes', 'bobYes', 'carolNo'], weights: W },
    { name: 'weighted-unanimous-positive-no-vote', rule: { kind: 'weighted-unanimous-positive' }, evidence: ['aliceYes', 'bobYes', 'carolNo'], weights: { ...W, 'u-carol': '1' } },
    { name: 'weighted-unanimous-positive-missing', rule: { kind: 'weighted-unanimous-positive' }, evidence: ['aliceYes'], weights: W },
    { name: 'weighted-unanimous-positive-no-weights', rule: { kind: 'weighted-unanimous-positive' }, evidence: ['aliceYes'] },
    { name: 'weighted-threshold-pass', rule: { kind: 'weighted-threshold', thresholdBps: 6667 }, evidence: ['aliceYes', 'bobYes'], weights: { ...W, 'u-carol': '50000' } },
    { name: 'weighted-threshold-fail', rule: { kind: 'weighted-threshold', thresholdBps: 6667 }, evidence: ['aliceYes'], weights: { ...W, 'u-carol': '50000' } },
    { name: 'weighted-threshold-zero-total', rule: { kind: 'weighted-threshold', thresholdBps: 5001 }, evidence: ['aliceYes'], weights: { 'u-alice': '0', 'u-bob': '0', 'u-carol': '0' } },
    { name: 'missing-evidence', rule: { kind: 'unanimous' }, evidence: ['aliceYes', '!absent'] },
    { name: 'ineligible-voter', rule: { kind: 'k-of-n', k: 1 }, evidence: ['aliceYes'], eligible: ['u-bob', 'u-carol'] }
  ];

  const quorumCases = cases.map((c) => {
    const evidence = c.evidence.map((k) => (k === '!absent' ? absent : ev[k].id));
    const eligible = c.eligible ?? all;
    const proof: QuorumProof = { rule: c.rule, evidence, ...(c.attestedTs !== undefined ? { attestedTs: c.attestedTs } : {}) };
    const result = verifyQuorum(proof, {
      eligibleMembers: new Set(eligible),
      events,
      voteAction: VOTE,
      ...(c.weights ? { memberWeights: new Map(Object.entries(c.weights).map(([m, w]) => [m, BigInt(w)])) } : {})
    });
    return strip({ name: c.name, proof, eligibleMembers: eligible, memberWeights: c.weights, expect: sortAgreers(result) });
  });

  // checkDeltas: before → after, a declaration, and the verdict.
  const base: DeltaStateJson = { members: ['u-alice', 'u-bob'], balances: { 'u-alice': '100000', 'u-bob': '50000' } };
  const withCarol: DeltaStateJson = { ...base, members: [...base.members, 'u-carol'] };
  const credited: DeltaStateJson = { ...base, balances: { ...base.balances, 'u-bob': '60000' } };
  const moved: DeltaStateJson = { ...base, balances: { 'u-alice': '90000', 'u-bob': '60000' } };
  type DCase = { name: string; before: DeltaStateJson; after: DeltaStateJson; deltas: Delta[] };
  const dcases: DCase[] = [
    { name: 'member-add-ok', before: base, after: withCarol, deltas: [{ kind: 'member.add', member: 'u-carol' }] },
    { name: 'member-add-already-member', before: withCarol, after: withCarol, deltas: [{ kind: 'member.add', member: 'u-carol' }] },
    { name: 'member-remove-ok', before: withCarol, after: base, deltas: [{ kind: 'member.remove', member: 'u-carol' }] },
    { name: 'member-remove-not-removed', before: withCarol, after: withCarol, deltas: [{ kind: 'member.remove', member: 'u-carol' }] },
    { name: 'hervachti-add-ok', before: base, after: credited, deltas: [{ kind: 'hervachti.add', member: 'u-bob', amount: '10000', code: 'ILS' }] },
    { name: 'hervachti-add-mismatch', before: base, after: credited, deltas: [{ kind: 'hervachti.add', member: 'u-bob', amount: '9999', code: 'ILS' }] },
    { name: 'hervachti-add-bad-amount', before: base, after: credited, deltas: [{ kind: 'hervachti.add', member: 'u-bob', amount: '10.5', code: 'ILS' }] },
    { name: 'hervachti-move-ok', before: base, after: moved, deltas: [{ kind: 'hervachti.move', from: 'u-alice', to: 'u-bob', amount: '10000', code: 'ILS' }] },
    { name: 'hervachti-move-from-mismatch', before: base, after: credited, deltas: [{ kind: 'hervachti.move', from: 'u-alice', to: 'u-bob', amount: '10000', code: 'ILS' }] },
    // shareBps floors: 50000/150000 = 3333, 60000/160000 = 3750.
    { name: 'share-bump-ok', before: base, after: credited, deltas: [{ kind: 'hervachti.add', member: 'u-bob', amount: '10000', code: 'ILS' }, { kind: 'share.bump', member: 'u-bob', oldBps: 3333, newBps: 3750 }] },
    { name: 'share-bump-rounded-up-rejected', before: base, after: credited, deltas: [{ kind: 'hervachti.add', member: 'u-bob', amount: '10000', code: 'ILS' }, { kind: 'share.bump', member: 'u-bob', oldBps: 3334, newBps: 3750 }] },
    { name: 'value-set-balance-ok', before: base, after: credited, deltas: [{ kind: 'value.set', path: 'balances/u-bob', before: '50000', after: '60000' }] },
    { name: 'value-set-after-mismatch', before: base, after: credited, deltas: [{ kind: 'value.set', path: 'balances/u-bob', before: '50000', after: 60000 }] },
    { name: 'value-set-unmodeled-path-unchecked', before: base, after: base, deltas: [{ kind: 'value.set', path: 'settings/name', before: 'a', after: 'b' }] },
    { name: 'consensus-reach-tosplit-ok', before: base, after: { ...base, tosplits: { 't-1': { approved: true } } }, deltas: [{ kind: 'consensus.reach', subject: 'tosplit:t-1', decision: 'approve' }] },
    { name: 'consensus-reach-round-closed-mismatch', before: base, after: { ...base, rounds: { 'mission:m-1': { current: 0, start: T0, closed: { round: 0, reachedAt: T0 + 5, decision: 'reject' } } } }, deltas: [{ kind: 'consensus.reach', subject: 'mission:m-1', decision: 'approve' }] },
    { name: 'consensus-reach-unmodeled-subject-unchecked', before: base, after: base, deltas: [{ kind: 'consensus.reach', subject: 'mission:m-1', decision: 'approve' }] },
    { name: 'round-advance-ok', before: { ...base, rounds: { 'mission:m-1': { current: 0, start: T0 } } }, after: { ...base, rounds: { 'mission:m-1': { current: 1, start: T0 + 5 } } }, deltas: [{ kind: 'round.advance', subject: 'mission:m-1', from: 0, to: 1, reason: 'counter' }] },
    { name: 'round-advance-to-mismatch', before: base, after: { ...base, rounds: { 'mission:m-1': { current: 1, start: T0 + 5 } } }, deltas: [{ kind: 'round.advance', subject: 'mission:m-1', from: 0, to: 2, reason: 'counter' }] },
    { name: 'unknown-kind-unchecked', before: base, after: base, deltas: [{ kind: 'future.thing' } as unknown as Delta] },
    { name: 'undeclared-balance-change', before: base, after: credited, deltas: [] },
    { name: 'undeclared-membership-change', before: base, after: withCarol, deltas: [] },
    { name: 'empty-declaration-no-change', before: base, after: base, deltas: [] }
  ];
  const deltaCases = dcases.map((c) => ({
    ...c,
    expect: checkDeltas(deltaStateFromJson(c.before), deltaStateFromJson(c.after), c.deltas)
  }));

  return {
    about: 'QuorumProof rules (quorum.ts) and declared deltas (deltaCheck.ts) — SPEC_CONSENT_FORMAT §7.4 / §10, O-4. `votes` are signed (resolve against signatures.json keys). For each quorum case: verify `proof` with the given eligible members, voteAction "mission.approve.vote" and weights (agorot strings), and reproduce `expect` — `agreers` sorted by code units. For each delta case: build the states (members, balances, tosplits.approved, rounds; everything else empty) and reproduce `expect`, reasons byte for byte.',
    voteAction: VOTE,
    votes: Object.fromEntries(Object.entries(ev)),
    quorum: quorumCases,
    deltas: deltaCases
  };
}

// ── events.json — scenarios folded through the projection ───────────────────

type Step = {
  label: string;
  actor: Actor;
  action: string;
  subject: [string, string];
  predicate?: Obj;
  t: number; // ms after T0
  parents?: string[]; // labels (or literal ids prefixed "!"); default: the previous step
  commit?: boolean; // carry parentStateRoots + stateRoot (SPEC §7.3)
  v2?: boolean; // B5: `v: 2` with `device` = deviceId, committed under state root v3
};

type Scenario = { name: string; projectId: string | null; description: string; steps: Step[]; genesis?: boolean; formatV2?: boolean };

const SCENARIOS: Scenario[] = [
  {
    name: 'rikma-lifecycle',
    projectId: 'p-1',
    description:
      'Three members, one of every category-A entity, ties, a merge, a branch, dedupe, redaction, money as strings, an action with no reducer, and a final event that commits to its parent and resulting state roots.',
    steps: [
      { label: 's01', actor: 'alice', action: 'project.create', subject: ['project', 'p-1'], predicate: { settings: { name: 'רקמת דוגמה', restime: 172800000 } }, t: 0, parents: [] },
      { label: 's02', actor: 'bob', action: 'project.join', subject: ['project', 'p-1'], t: 1000, parents: ['s01'] },
      { label: 's03', actor: 'carol', action: 'project.join', subject: ['project', 'p-1'], t: 1000, parents: ['s01'] },
      { label: 's04', actor: 'alice', action: 'mission.create', subject: ['mission', 'm-1'], predicate: { name: 'עיצוב לוגו 🎨', hours: 12.5, perhour: 80, stageIds: ['pendm-7'] }, t: 10_000, parents: ['s02', 's03'] },
      { label: 's05', actor: 'alice', action: 'pendm.vote', subject: ['pendm', 'pendm-7'], predicate: { what: true, order: 1 }, t: 20_000 },
      { label: 's06', actor: 'bob', action: 'pendm.vote', subject: ['pendm', 'pendm-7'], predicate: { what: true, order: 1 }, t: 21_000 },
      // JS truthiness: the STRING "false" is a yes (SPEC §6.4).
      { label: 's07', actor: 'carol', action: 'pendm.vote', subject: ['pendm', 'pendm-7'], predicate: { what: 'false', order: 1 }, t: 22_000 },
      // start and stop share a dedupe key (no `order`) — only the stop survives (SPEC §6.2).
      { label: 's08', actor: 'bob', action: 'time.tick', subject: ['mission', 'm-1'], predicate: { op: 'start' }, t: 30_000 },
      { label: 's09', actor: 'bob', action: 'time.tick', subject: ['mission', 'm-1'], predicate: { op: 'stop', sessionMs: 5_400_000 }, t: 5_430_000 },
      { label: 's10', actor: 'bob', action: 'mission.complete', subject: ['mission', 'm-1'], predicate: { hoursDone: 12.5, why: 'נמסר ללקוחה' }, t: 6_000_000 },
      { label: 's11', actor: 'bob', action: 'payload.redact', subject: ['mission', 'm-1'], predicate: {}, t: 6_100_000 },
      { label: 's12', actor: 'alice', action: 'mission.approve', subject: ['mission', 'm-1'], predicate: { payee: 'u-bob', amount: { amount: '100000', code: 'ILS' } }, t: 7_000_000 },
      { label: 's13', actor: 'alice', action: 'forum.create', subject: ['forum', 'f-1'], predicate: { kind: 'mission' }, t: 7_100_000 },
      // Stored NON-normalized: signatures and roots see the NFC form (SPEC §2.2).
      { label: 's14', actor: 'bob', action: 'message.post', subject: ['message', 'msg-2'], predicate: { forumId: 'f-1', body: 'שלום 👋 café' }, t: 7_200_000 },
      // Branch off s13, same ts as s14: messages order by (ts, id).
      { label: 's15', actor: 'carol', action: 'message.post', subject: ['message', 'msg-1'], predicate: { forumId: 'f-1', body: 'תודה!' }, t: 7_200_000, parents: ['s13'] },
      { label: 's16', actor: 'carol', action: 'payload.redact', subject: ['message', 'msg-1'], predicate: {}, t: 7_300_000, parents: ['s14', 's15'] },
      { label: 's17', actor: 'alice', action: 'sale.record', subject: ['sale', 's-1'], predicate: { holder: 'u-bob', holderStatus: 'open', decisionId: 'd-1', total: 350, quantity: 1, kindOf: 'logo', saleDate: '2026-10-01' }, t: 8_000_000 },
      { label: 's18', actor: 'alice', action: 'decision.create', subject: ['decision', 'd-1'], predicate: { kind: 'saleClaim', ref: 's-1' }, t: 8_000_001 },
      { label: 's19', actor: 'bob', action: 'proposal.counter', subject: ['decision', 'd-1'], predicate: { order: 2, total: 300 }, t: 8_100_000 },
      { label: 's20', actor: 'alice', action: 'decision.vote', subject: ['decision', 'd-1'], predicate: { what: true, order: 2 }, t: 8_200_000 },
      { label: 's21', actor: 'alice', action: 'tosplit.create', subject: ['tosplit', 'ts-1'], predicate: { total: { amount: '35000', code: 'ILS' } }, t: 9_000_000 },
      // Re-vote: same dedupe key, the later ts wins.
      { label: 's22', actor: 'alice', action: 'tosplit.vote', subject: ['tosplit', 'ts-1'], predicate: { what: false }, t: 9_100_000 },
      { label: 's23', actor: 'alice', action: 'tosplit.vote', subject: ['tosplit', 'ts-1'], predicate: { what: true }, t: 9_200_000 },
      { label: 's24', actor: 'bob', action: 'tosplit.vote', subject: ['tosplit', 'ts-1'], predicate: { what: true }, t: 9_300_000 },
      { label: 's25', actor: 'carol', action: 'tosplit.vote', subject: ['tosplit', 'ts-1'], predicate: { what: 1 }, t: 9_400_000 },
      { label: 's26', actor: 'alice', action: 'haluka.create', subject: ['haluka', 'h-1'], predicate: { from: 'u-alice', to: 'u-bob', tosplitId: 'ts-1', amount: 120.5, code: 'ILS' }, t: 10_000_000 },
      // " 12050 " parses (ECMAScript StringToBigInt trims); "12.5" does not and is skipped (SPEC §6.4).
      { label: 's27', actor: 'alice', action: 'haluka.approve', subject: ['haluka', 'h-1'], predicate: { hervachDeltas: [{ member: 'u-alice', amount: { amount: '-12050', code: 'ILS' } }, { member: 'u-carol', amount: { amount: ' 12050 ', code: 'ILS' } }, { member: 'u-bob', amount: { amount: '12.5', code: 'ILS' } }] }, t: 10_100_000 },
      { label: 's28', actor: 'bob', action: 'haluka.confirm', subject: ['haluka', 'h-1'], predicate: {}, t: 10_200_000 },
      { label: 's29', actor: 'carol', action: 'member.away', subject: ['user', 'u-carol'], predicate: { until: T0 + 1_000_000_000 }, t: 11_000_000 },
      { label: 's30', actor: 'alice', action: 'project.amend', subject: ['project', 'p-1'], predicate: { path: 'restime', value: 86400000 }, t: 12_000_000 },
      { label: 's31', actor: 'bob', action: 'pgisha.create', subject: ['pgisha', 'g-1'], predicate: { date: '2026-11-01', name: 'פגישת צוות' }, t: 13_000_000 },
      { label: 's32', actor: 'carol', action: 'pgisha.approve', subject: ['pgisha', 'g-1'], predicate: {}, t: 13_100_000, parents: ['s31'] },
      // No reducer: entity state untouched, but asOf still advances (SPEC §6.3).
      { label: 's33', actor: 'alice', action: 'epoch.grant', subject: ['space', 'project:p-1'], predicate: { epoch: 0, wraps: {} }, t: 13_200_000, parents: ['s31'] },
      // Merges the two heads and commits to both parent roots and its own
      // resulting root. Deliberately NOT a vote: vote reducers write ev.id
      // into the state, and ev.id is a hash over the signed stateRoot — a
      // vote can never commit to its own root (SPEC §7.3, open item O-3). And
      // quorum-free, so strict-mode verification needs no QuorumProof.
      { label: 's34', actor: 'bob', action: 'member.away', subject: ['user', 'u-bob'], predicate: { until: T0 + 900_000_000 }, t: 14_000_000, parents: ['s32', 's33'], commit: true }
    ]
  },
  {
    name: 'dedupe-tostring-and-dangling',
    projectId: null,
    description:
      'order 1 and order "1" are the SAME dedupe key (ECMAScript ToString); a dangling parent is ignored for ordering; equal ts ties break by id. No members, so votes approve only if every recorded vote is yes.',
    steps: [
      { label: 'b01', actor: 'alice', action: 'decision.vote', subject: ['decision', 'd-9'], predicate: { what: true, order: 1 }, t: 1000, parents: [] },
      { label: 'b02', actor: 'alice', action: 'decision.vote', subject: ['decision', 'd-9'], predicate: { what: false, order: '1' }, t: 2000, parents: ['b01'] },
      { label: 'b03', actor: 'bob', action: 'decision.vote', subject: ['decision', 'd-9'], predicate: { what: true }, t: 500, parents: ['!missing-parent-id'] },
      { label: 'b04', actor: 'carol', action: 'decision.vote', subject: ['decision', 'd-9'], predicate: { what: true, order: 1 }, t: 2000, parents: [] }
    ]
  },
  {
    name: 'genesis-snapshot',
    projectId: 'p-2',
    genesis: true,
    description:
      'T6 migration: a parentless snapshot.commit with upTo:"genesis" carries a normalized state inline; members and balances merge into the fold, the snapshot mark itself stays out of the state root.',
    steps: [
      // predicate filled in by the builder (needs the genesis state's root)
      { label: 'c01', actor: 'alice', action: 'snapshot.commit', subject: ['project', 'p-2'], t: 0, parents: [] },
      { label: 'c02', actor: 'carol', action: 'project.join', subject: ['project', 'p-2'], t: 5000 }
    ]
  },
  {
    name: 'timer-cosigned-by-device',
    projectId: 'p-3',
    description:
      'A clock moved through another channel (Telegram, MCP, the assistant) and co-signed by the member\'s own device carries `via`; the reducer reads it as any other tick. `order` is the interval time, so start and stop keep separate dedupe keys.',
    steps: [
      { label: 'd01', actor: 'alice', action: 'project.create', subject: ['project', 'p-3'], predicate: { settings: { name: 'p-3' } }, t: 0, parents: [] },
      { label: 'd02', actor: 'alice', action: 'time.tick', subject: ['timer', 't-1'], predicate: { op: 'start', order: T0 + 60_000, fresh: true, mission: 'm-3', via: 'telegram' }, t: 61_000 },
      { label: 'd03', actor: 'alice', action: 'time.tick', subject: ['timer', 't-1'], predicate: { op: 'stop', order: T0 + 3_660_000, sessionMs: 3_600_000, via: 'mcp' }, t: 3_662_000 }
    ]
  },
  {
    name: 'rikma-settings',
    projectId: 'p-4',
    description:
      'A2b settings vocabulary (SPEC §6.6): a proposal is decision.create (kind, ref = the path, the proposed value) + decision.vote; project.amend is signed when the change takes effect, with the WHOLE new value — `restime` as its code, `values` as the full sorted set, a cleared text as null — and an optional `decisionId` the reducer ignores. `order` is the string "<path>#<decisionId | direct>": the dedupe key (§6.2) has no path, so without it every amend of one member would fold into the latest. A later amend of the same path wins by topological order.',
    steps: [
      { label: 'g01', actor: 'alice', action: 'project.create', subject: ['project', 'p-4'], predicate: { settings: { name: 'רקמה' } }, t: 0, parents: [] },
      { label: 'g02', actor: 'bob', action: 'project.join', subject: ['project', 'p-4'], t: 1000 },
      // a rikma of two: a direct edit of a minor link, and a cleared description
      { label: 'g03', actor: 'bob', action: 'project.amend', subject: ['project', 'p-4'], predicate: { path: 'links/github', value: 'https://github.com/example/p-4', order: 'links/github#direct' }, t: 2000 },
      { label: 'g04', actor: 'bob', action: 'project.amend', subject: ['project', 'p-4'], predicate: { path: 'publicDescription', value: null, order: 'publicDescription#direct' }, t: 2001 },
      // the name goes through a Decision: proposal, both yes votes, then the amend
      { label: 'g05', actor: 'alice', action: 'decision.create', subject: ['decision', 'dn-1'], predicate: { kind: 'name', ref: 'name', value: 'רקמת הגינה' }, t: 3000 },
      { label: 'g06', actor: 'alice', action: 'decision.vote', subject: ['decision', 'dn-1'], predicate: { what: true, order: 0 }, t: 3001 },
      { label: 'g07', actor: 'bob', action: 'decision.vote', subject: ['decision', 'dn-1'], predicate: { what: true, order: 0 }, t: 4000 },
      { label: 'g08', actor: 'bob', action: 'project.amend', subject: ['project', 'p-4'], predicate: { path: 'name', value: 'רקמת הגינה', decisionId: 'dn-1', order: 'name#dn-1' }, t: 4001 },
      { label: 'g09', actor: 'alice', action: 'project.amend', subject: ['project', 'p-4'], predicate: { path: 'restime', value: 'feh', decisionId: 'dt-1', order: 'restime#dt-1' }, t: 5000 },
      { label: 'g10', actor: 'alice', action: 'project.amend', subject: ['project', 'p-4'], predicate: { path: 'values', value: ['12', '7', '9'], decisionId: 'dv-1', order: 'values#dv-1' }, t: 6000 },
      { label: 'g11', actor: 'alice', action: 'project.amend', subject: ['project', 'p-4'], predicate: { path: 'codeLicense', value: { license: 'mit', openYears: null }, decisionId: 'dl-1', order: 'codeLicense#dl-1' }, t: 7000 },
      // a second name later: the latest amend of a path is the setting
      { label: 'g12', actor: 'bob', action: 'project.amend', subject: ['project', 'p-4'], predicate: { path: 'name', value: 'הגינה', decisionId: 'dn-2', order: 'name#dn-2' }, t: 8000 }
    ]
  },
  {
    name: 'split-settled',
    projectId: 'p-6',
    description:
      'SPEC §6.7: the money a split moved. tosplit.settle carries one phase (`order`: "approved" | "received") and its entries in agorot, signed strings. A phase counts once whoever signs: f04 repeats f03 from another member and f07 repeats it with other amounts, and neither moves anything. f06 has one malformed entry, so none of it counts. f08 is signed by someone outside the rikma. The mark is a closed round `tosplit.settle:<id>:<phase>`. f05 settles a split whose creation is not on the chain (a scheduled run).',
    steps: [
      { label: 'f01', actor: 'alice', action: 'project.join', subject: ['project', 'p-6'], t: 0, parents: [] },
      { label: 'f02', actor: 'bob', action: 'project.join', subject: ['project', 'p-6'], t: 1000 },
      { label: 'f03', actor: 'alice', action: 'tosplit.settle', subject: ['tosplit', 'ts-6'], predicate: { order: 'approved', entries: [{ member: userId('alice'), amount: '5000' }] }, t: 2000 },
      { label: 'f04', actor: 'bob', action: 'tosplit.settle', subject: ['tosplit', 'ts-6'], predicate: { order: 'approved', entries: [{ member: userId('alice'), amount: '5000' }] }, t: 2001 },
      { label: 'f05', actor: 'bob', action: 'tosplit.settle', subject: ['tosplit', 'ts-7'], predicate: { order: 'received', entries: [{ member: userId('alice'), amount: '-1250' }, { member: userId('bob'), amount: '37790' }] }, t: 3000 },
      { label: 'f06', actor: 'alice', action: 'tosplit.settle', subject: ['tosplit', 'ts-6'], predicate: { order: 'received', entries: [{ member: userId('alice'), amount: '100' }, { member: userId('bob'), amount: '1.5' }] }, t: 4000 },
      { label: 'f07', actor: 'alice', action: 'tosplit.settle', subject: ['tosplit', 'ts-7'], predicate: { order: 'received', entries: [{ member: userId('alice'), amount: '999999' }] }, t: 5000 },
      { label: 'f08', actor: 'carol', action: 'tosplit.settle', subject: ['tosplit', 'ts-8'], predicate: { order: 'approved', entries: [{ member: userId('carol'), amount: '1' }] }, t: 6000 }
    ]
  },
  {
    name: 'hours-approval-terms',
    projectId: 'p-7',
    description:
      'SPEC §6.8: a yes on work hours carries `terms` — whole minutes, the value of an hour, and the amount in agorot as a decimal string. h03 is the reporter\'s own yes on round 0, h04 a counter (a yes on the next round, on other hours), h05 the reporter\'s yes on it. h06 is a vote without terms, as every vote before V1. No reducer reads `terms`: the state is the one the same votes give without it.',
    steps: [
      { label: 'h01', actor: 'alice', action: 'project.join', subject: ['project', 'p-7'], t: 0, parents: [] },
      { label: 'h02', actor: 'bob', action: 'project.join', subject: ['project', 'p-7'], t: 1000 },
      { label: 'h03', actor: 'bob', action: 'mission.approve.vote', subject: ['finiapruval', 'fa-7'], predicate: { what: true, order: 0, terms: { minutes: 480, perhour: 62.5, amount: '50000' } }, t: 2000 },
      { label: 'h04', actor: 'alice', action: 'mission.approve.vote', subject: ['finiapruval', 'fa-7'], predicate: { what: true, why: '⇄ 8→5.333333 | two sessions overlap', order: 1, terms: { minutes: 320, perhour: 62.5, amount: '33333' } }, t: 3000 },
      { label: 'h05', actor: 'bob', action: 'mission.approve.vote', subject: ['finiapruval', 'fa-7'], predicate: { what: true, order: 1, terms: { minutes: 320, perhour: 62.5, amount: '33333' } }, t: 4000 },
      { label: 'h06', actor: 'alice', action: 'mission.approve.vote', subject: ['finiapruval', 'fa-8'], predicate: { what: true, order: 0 }, t: 5000 }
    ]
  },
  {
    name: 'value-ledger',
    projectId: 'p-8',
    formatV2: true,
    description:
      'SPEC §6.9: ledger.post, each entry continuing its source. v03 opens two accounts (hours with their basis and approval, a resource, and a partner rikma); v04 is the same opening by another device and moves nothing; v05 grows one row and corrects another down; v06 has one entry that continues nothing (skipped alone) beside one that does; v07 repeats a source, so the whole list is malformed; v08 is signed by someone who is not a member; v09 takes a source to zero, which removes it. The ledger is in the v3 root only: under v2 the state is the one the two joins give.',
    steps: [
      { label: 'v01', actor: 'alice', action: 'project.join', subject: ['project', 'p-8'], t: 0, parents: [] },
      { label: 'v02', actor: 'bob', action: 'project.join', subject: ['project', 'p-8'], t: 1000 },
      { label: 'v03', actor: 'alice', action: 'ledger.post', subject: ['project', 'p-8'], predicate: { order: 1, entries: [
        { account: 'value/rikma:12', source: 'rikmash:4', from: '0', to: '70000' },
        { account: `value/user:${userId('bob')}`, source: 'finnished-mission:55', from: '0', to: '50000', basis: { minutes: 480, perhour: 62.5 }, because: ['finiapruval:7'] },
        { account: `value/user:${userId('bob')}`, source: 'rikmash:3', from: '0', to: '1250' }
      ] }, t: 2000 },
      { label: 'v04', actor: 'bob', action: 'ledger.post', subject: ['project', 'p-8'], predicate: { order: 1, entries: [
        { account: `value/user:${userId('bob')}`, source: 'finnished-mission:55', from: '0', to: '50000' }
      ] }, t: 3000 },
      { label: 'v05', actor: 'bob', action: 'ledger.post', subject: ['project', 'p-8'], predicate: { order: 2, entries: [
        { account: 'value/rikma:12', source: 'rikmash:4', from: '70000', to: '65000' },
        { account: `value/user:${userId('bob')}`, source: 'finnished-mission:55', from: '50000', to: '83333', because: ['finiapruval:9'] }
      ] }, t: 4000 },
      { label: 'v06', actor: 'alice', action: 'ledger.post', subject: ['project', 'p-8'], predicate: { order: 2, entries: [
        { account: `value/user:${userId('alice')}`, source: 'stipend-payment:2', from: '0', to: '-15000' },
        { account: `value/user:${userId('bob')}`, source: 'finnished-mission:55', from: '50000', to: '99999' }
      ] }, t: 5000 },
      { label: 'v07', actor: 'alice', action: 'ledger.post', subject: ['project', 'p-8'], predicate: { order: 3, entries: [
        { account: 'value/none', source: 'rikmash:9', from: '0', to: '1' },
        { account: 'value/none', source: 'rikmash:9', from: '1', to: '2' }
      ] }, t: 6000 },
      { label: 'v08', actor: 'carol', action: 'ledger.post', subject: ['project', 'p-8'], predicate: { order: 1, entries: [
        { account: `value/user:${userId('carol')}`, source: 'rikmash:8', from: '0', to: '1000000' }
      ] }, t: 7000 },
      { label: 'v09', actor: 'bob', action: 'ledger.post', subject: ['project', 'p-8'], predicate: { order: 3, entries: [
        { account: `value/user:${userId('bob')}`, source: 'rikmash:3', from: '1250', to: '0' }
      ] }, t: 8000 }
    ]
  },
  {
    name: 'held-money',
    projectId: 'p-10',
    formatV2: true,
    description:
      'SPEC §6.9, §6.11: the `held/` book. m03 opens it with two sales, one with each member; m04 is bob\'s own word that his is with him (evidence: no reducer reads it, no root moves). m05 is a split agreed: its sales leave the book and what bob still has to pass on takes their place. m06 is his transfer received: it moves to alice. m07 closes the split and the book is empty again. The two books are one ledger, so both are in the v3 root and neither is in v2.',
    steps: [
      { label: 'm01', actor: 'alice', action: 'project.join', subject: ['project', 'p-10'], t: 0, parents: [] },
      { label: 'm02', actor: 'bob', action: 'project.join', subject: ['project', 'p-10'], t: 1000 },
      { label: 'm03', actor: 'alice', action: 'ledger.post', subject: ['project', 'p-10'], predicate: { order: 1, entries: [
        { account: `held/user:${userId('alice')}`, source: 'sale:1', from: '0', to: '20000', because: ['sale:1'] },
        { account: `held/user:${userId('bob')}`, source: 'sale:2', from: '0', to: '100000', because: ['sale:2'] }
      ] }, t: 2000 },
      { label: 'm04', actor: 'bob', action: 'held.confirm', subject: ['project', 'p-10'], predicate: { order: 1, holds: [{ source: 'sale:2', amount: '100000' }], why: 'device-match' }, t: 3000 },
      { label: 'm05', actor: 'bob', action: 'ledger.post', subject: ['project', 'p-10'], predicate: { order: 2, entries: [
        { account: `held/user:${userId('alice')}`, source: 'sale:1', from: '20000', to: '0' },
        { account: `held/user:${userId('alice')}`, source: 'tosplit:9', from: '0', to: '20000', because: ['tosplit:9'] },
        { account: `held/user:${userId('bob')}`, source: 'sale:2', from: '100000', to: '0' },
        { account: `held/user:${userId('bob')}`, source: 'tosplit:9', from: '0', to: '100000', because: ['tosplit:9'] }
      ] }, t: 4000 },
      { label: 'm06', actor: 'alice', action: 'ledger.post', subject: ['project', 'p-10'], predicate: { order: 2, entries: [
        { account: `held/user:${userId('alice')}`, source: 'tosplit:9', from: '20000', to: '60000', because: ['haluka:4'] },
        { account: `held/user:${userId('bob')}`, source: 'tosplit:9', from: '100000', to: '60000', because: ['haluka:4'] }
      ] }, t: 5000 },
      { label: 'm07', actor: 'alice', action: 'ledger.post', subject: ['project', 'p-10'], predicate: { order: 3, entries: [
        { account: `held/user:${userId('alice')}`, source: 'tosplit:9', from: '60000', to: '0' },
        { account: `held/user:${userId('bob')}`, source: 'tosplit:9', from: '60000', to: '0' }
      ] }, t: 6000 }
    ]
  },
  {
    name: 'value-approval-terms',
    projectId: 'p-9',
    description:
      'SPEC §6.10: a yes on a resource or a stipend carries `terms` — which accounts move and by how much, in agorot. r03 is a giver reporting a delivery, r04 a counter by another member on the next round, r05 the clock closing that round. r06 is the payer of a stipend (credit 1.5 × paid, debit 1 × paid), r07 the receiver saying less arrived, on the next round. r08 is a yes that moves nobody (a gift), r09 an objection. No reducer reads either action: the state is the one the two joins give.',
    steps: [
      { label: 'r01', actor: 'alice', action: 'project.join', subject: ['project', 'p-9'], t: 0, parents: [] },
      { label: 'r02', actor: 'bob', action: 'project.join', subject: ['project', 'p-9'], t: 1000 },
      { label: 'r03', actor: 'alice', action: 'value.vote', subject: ['maap', '12'], predicate: { what: true, order: 0, terms: { moves: [{ account: `value/user:${userId('alice')}`, amount: '125000' }], basis: { units: 10, price: 125 } } }, t: 2000 },
      { label: 'r04', actor: 'bob', action: 'value.vote', subject: ['maap', '12'], predicate: { what: true, why: 'one box was missing', order: 1, terms: { moves: [{ account: `value/user:${userId('alice')}`, amount: '112500' }], basis: { units: 9, price: 125 } } }, t: 3000 },
      { label: 'r05', actor: 'bob', action: 'value.timeout', subject: ['maap', '12'], predicate: { order: 1, expectedEnd: T0 + 3500, attestedNow: T0 + 4000 }, t: 4000 },
      { label: 'r06', actor: 'alice', action: 'value.vote', subject: ['stipend-payment', '7'], predicate: { what: true, order: 0, terms: { moves: [{ account: `value/user:${userId('alice')}`, amount: '150000' }, { account: `value/user:${userId('bob')}`, amount: '-100000' }], basis: { paid: '100000', from: `user:${userId('alice')}`, to: `user:${userId('bob')}` } } }, t: 5000 },
      { label: 'r07', actor: 'bob', action: 'value.vote', subject: ['stipend-payment', '7'], predicate: { what: true, order: 1, terms: { moves: [{ account: `value/user:${userId('alice')}`, amount: '60000' }, { account: `value/user:${userId('bob')}`, amount: '-40000' }], basis: { paid: '40000', from: `user:${userId('alice')}`, to: `user:${userId('bob')}` } } }, t: 6000 },
      { label: 'r08', actor: 'bob', action: 'value.vote', subject: ['stipend-payment', '8'], predicate: { what: true, order: 0, terms: { moves: [], basis: { paid: '5000', from: `user:${userId('alice')}`, to: `user:${userId('bob')}` } } }, t: 7000 },
      { label: 'r09', actor: 'bob', action: 'value.vote', subject: ['maap', '13'], predicate: { what: false, order: 0 }, t: 8000 }
    ]
  },
  {
    name: 'format-v2-mixed',
    projectId: 'p-5',
    formatV2: true,
    description:
      'B5 (SPEC §4, §6.5, §7): one chain of `v: 1` and `v: 2` events. A v2 event names its device by deviceId. `what: "false"` is a yes in v1 (Boolean, frozen) — and a re-vote in v2 by the same member replaces it, because the dedupe key is the same in both versions. The v2 vote m08 commits to the root it produces: under state root v3 (no vote eventId) that is possible, under v2 it never is. m09/m10 have keys that collided before the escape (O-5) — both are applied. Every root in `expect` that is not suffixed V3 is under state root v2, like every other scenario; `stateRootV3`, `normalizedStateV3` and `steps[i].rootAfterV3` are the same folds under v3.',
    steps: [
      { label: 'm01', actor: 'alice', action: 'project.create', subject: ['project', 'p-5'], predicate: { settings: { name: 'רקמה מעורבת' } }, t: 0, parents: [] },
      { label: 'm02', actor: 'bob', action: 'project.join', subject: ['project', 'p-5'], t: 1000, v2: true },
      { label: 'm03', actor: 'carol', action: 'project.join', subject: ['project', 'p-5'], t: 2000 },
      { label: 'm04', actor: 'alice', action: 'tosplit.create', subject: ['tosplit', 'ts-5'], predicate: { total: { amount: '10000', code: 'ILS' } }, t: 3000 },
      { label: 'm05', actor: 'alice', action: 'tosplit.vote', subject: ['tosplit', 'ts-5'], predicate: { what: true }, t: 4000 },
      // v1: the string "false" is a yes (Boolean), forever
      { label: 'm06', actor: 'bob', action: 'tosplit.vote', subject: ['tosplit', 'ts-5'], predicate: { what: 'false' }, t: 5000 },
      // v2 re-vote by the same member: same dedupe key across versions, later wins
      { label: 'm07', actor: 'bob', action: 'tosplit.vote', subject: ['tosplit', 'ts-5'], predicate: { what: false }, t: 6000, v2: true },
      // a v2 vote committing to its own resulting root (O-3)
      { label: 'm08', actor: 'carol', action: 'tosplit.vote', subject: ['tosplit', 'ts-5'], predicate: { what: true }, t: 7000, v2: true, commit: true },
      // O-5: these two keys were identical before the escape
      { label: 'm09', actor: 'alice', action: 'decision.vote', subject: ['decision', 'd|decision.vote'], predicate: { what: true }, t: 8000 },
      { label: 'm10', actor: 'alice', action: 'decision.vote|decision.vote', subject: ['decision', 'd'], t: 9000 }
    ]
  }
];

/** B5: events no reader may accept, whatever their signature (SPEC §4). */
async function buildShapeRejects(keys: Record<string, EdKey>): Promise<Obj[]> {
  const base = async (name: string, over: Obj) => {
    const body: Obj = {
      v: 2,
      actor: userId('alice'),
      device: await deviceFingerprint(keys.alice.spki),
      action: 'tosplit.vote',
      subject: { type: 'tosplit', id: 'ts-5' },
      parents: [],
      ts: T0,
      nonce: await nonceFor('shape/' + name),
      ...over
    };
    const ev = await signWith(body, keys.alice.privateKey, 'Ed25519');
    assertEq(isConsentEventShape(ev), false, 'shape reject ' + name);
    return ev;
  };
  return [
    { name: 'v2-what-string', reason: 'v2 `what` must be a boolean (O-6)', event: await base('v2-what-string', { predicate: { what: 'false' } }) },
    { name: 'v2-what-number', reason: 'v2 `what` must be a boolean (O-6)', event: await base('v2-what-number', { predicate: { what: 1 } }) },
    { name: 'v2-predicate-array', reason: 'a v2 predicate is an object', event: await base('v2-predicate-array', { predicate: [true] }) },
    { name: 'v3', reason: 'no such event version', event: await base('v3', { v: 3, predicate: { what: true } }) }
  ];
}

async function genesisPredicate(): Promise<Obj> {
  const g = emptyState('p-2');
  g.members.add('u-alice');
  g.members.add('u-bob');
  g.balances.set('u-alice', 250000n);
  g.balances.set('u-bob', -1n);
  g.settings.set('name', 'רקמה מיובאת');
  g.asOf = T0 - 1;
  return { upTo: 'genesis', stateRoot: await computeStateRoot(g), state: normalizeState(g) as unknown as Obj };
}

/** Ancestor closure inside the scenario (dangling ids are skipped). */
function closureOf(roots: string[], byId: Map<string, ConsentEvent>): ConsentEvent[] {
  const out = new Map<string, ConsentEvent>();
  const stack = [...roots];
  while (stack.length) {
    const id = stack.pop()!;
    if (out.has(id)) continue;
    const ev = byId.get(id);
    if (!ev) continue;
    out.set(id, ev);
    stack.push(...ev.parents);
  }
  return [...out.values()];
}

async function buildScenario(sc: Scenario, keys: Record<string, EdKey>): Promise<Obj> {
  const events: ConsentEvent[] = [];
  const idOf = new Map<string, string>();
  const labels: Record<string, string> = {};
  const byId = new Map<string, ConsentEvent>();

  for (let i = 0; i < sc.steps.length; i++) {
    const st = sc.steps[i];
    const parentLabels = st.parents ?? (i > 0 ? [sc.steps[i - 1].label] : []);
    const parents = parentLabels.map((l) => (l.startsWith('!') ? l.slice(1) : idOf.get(l)!));
    const predicate = sc.genesis && st.label === 'c01' ? await genesisPredicate() : st.predicate;
    const key = keys[st.actor];
    const body: Obj = {
      v: st.v2 ? 2 : 1,
      actor: userId(st.actor),
      device: st.v2 ? await deviceFingerprint(key.spki) : key.spki,
      action: st.action,
      subject: { type: st.subject[0], id: st.subject[1] },
      predicate,
      parents,
      ts: T0 + st.t,
      nonce: await nonceFor(`${sc.name}/${st.label}`)
    };
    if (st.commit) {
      const rootV = stateVersionForEvent({ v: body.v as 1 | 2 });
      const roots: string[] = [];
      for (const p of parents) roots.push(await computeStateRoot(project(closureOf([p], byId), sc.projectId), rootV));
      body.parentStateRoots = roots;
      // The event's own id is unknowable before signing; the placeholder is
      // harmless only because this step's reducer never reads ev.id.
      const draft = { ...strip(body), id: '', sig: '' } as unknown as ConsentEvent;
      body.stateRoot = await computeStateRoot(project([...closureOf(parents, byId), draft], sc.projectId), rootV);
    }
    const ev = (await signWith(body, key.privateKey, 'Ed25519')) as unknown as ConsentEvent;
    events.push(ev);
    byId.set(ev.id, ev);
    idOf.set(st.label, ev.id);
    labels[ev.id] = st.label;
  }

  // Expected outputs — all from the reference implementation.
  const ordered = topoSort(events);
  const kept = new Map<string, ConsentEvent>();
  for (const e of ordered) {
    const k = dedupeKey(e);
    const cur = kept.get(k);
    if (!cur || e.ts > cur.ts) kept.set(k, e);
  }
  const applied = ordered.filter((e) => kept.get(dedupeKey(e)) === e);

  const steps = [];
  for (let i = 0; i < applied.length; i++) {
    const prefix = applied.slice(0, i + 1);
    const folded = project(prefix, sc.projectId);
    steps.push({
      id: applied[i].id,
      label: labels[applied[i].id],
      rootAfter: await computeStateRoot(folded, 2),
      ...(sc.formatV2 ? { rootAfterV3: await computeStateRoot(folded, 3) } : {})
    });
  }
  const finalState = project(events, sc.projectId);

  return {
    name: sc.name,
    description: sc.description,
    projectId: sc.projectId,
    labels,
    events,
    expect: {
      topoOrder: ordered.map((e) => e.id),
      dedupeKeys: Object.fromEntries(events.map((e) => [e.id, dedupeKey(e)])),
      applied: applied.map((e) => e.id),
      heads: computeHeads(events),
      steps,
      normalizedState: normalizeState(finalState, 2),
      stateRoot: await computeStateRoot(finalState, 2),
      ...(sc.formatV2
        ? { normalizedStateV3: normalizeState(finalState, 3), stateRootV3: await computeStateRoot(finalState, 3) }
        : {})
    }
  };
}

// ── e2e.json ────────────────────────────────────────────────────────────────

const HKDF_INFO = 'freemates-epoch-wrap-v1';
const HKDF_INFO_V2 = 'freemates-epoch-wrap-v2';

type SubtleKem = {
  encapsulateBits(alg: unknown, key: CryptoKey): Promise<{ sharedKey: ArrayBuffer; ciphertext: ArrayBuffer }>;
  decapsulateBits(alg: unknown, key: CryptoKey, ciphertext: ArrayBuffer): Promise<ArrayBuffer>;
};

/**
 * C2 (O-9) — the hybrid wrap, v2. ML-KEM encapsulation is randomized, so the
 * one value that cannot be derived — the ML-KEM ciphertext `kemCt` — is
 * frozen: reused from `previous` while the recipient's ML-KEM seed is the
 * same. Everything else is recomputed on every build: the recipient's ML-KEM
 * key from its fixed 64-byte seed, ss_mlkem by decapsulating kemCt, ss_ecdh,
 * the KEK and the ciphertext from fixed keys and IV. A runtime without ML-KEM
 * (Node 22) cannot rebuild it and keeps `previous` as it is; the first build
 * needs Node ≥ 24.7.
 */
async function buildKemWrapV2(
  epochKey: Uint8Array,
  recipient: P256Material,
  previous: Obj | undefined
): Promise<Obj | undefined> {
  if (!(await pqCapabilities()).mlkem768) return previous;
  const subtle = crypto.subtle as unknown as SubtleKem & SubtleCrypto;
  const alg = { name: 'ML-KEM-768' };

  const seed = concat(await derive('mlkem-768/kem-recipient/d'), await derive('mlkem-768/kem-recipient/z'));
  const mlkemPriv = await crypto.subtle.importKey('raw-seed' as any, toBuf(seed), alg as any, true, ['decapsulateBits'] as any);
  const pubB64 = ((await crypto.subtle.exportKey('jwk', mlkemPriv)) as { pub?: string }).pub;
  if (!pubB64) throw new Error('vectors: ML-KEM jwk export has no pub');
  const mlkemPub = await crypto.subtle.importKey('raw-public' as any, toBuf(b64urlDecode(pubB64)), alg as any, true, ['encapsulateBits'] as any);
  const mlkemSpki = b64urlEncode(await crypto.subtle.exportKey('spki', mlkemPub));

  const prevRecipient = (previous?.recipient as Obj | undefined)?.mlkem as Obj | undefined;
  const prevCt = prevRecipient?.seedHex === hex(seed) ? ((previous?.wrapped as Obj | undefined)?.kemCt as string | undefined) : undefined;
  const kemCt = prevCt ? b64urlDecode(prevCt) : new Uint8Array((await subtle.encapsulateBits(alg, mlkemPub)).ciphertext);
  const ssMlkem = new Uint8Array(await subtle.decapsulateBits(alg, mlkemPriv, toBuf(kemCt)));

  const eph = await p256Material('kem-ephemeral-v2');
  const ecdhParams = { name: 'ECDH', namedCurve: 'P-256' };
  const ephPriv = await crypto.subtle.importKey('jwk', p256Jwk(eph), ecdhParams, false, ['deriveBits']);
  const recipientPub = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: recipient.x, y: recipient.y }, ecdhParams, true, []);
  const ssEcdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: recipientPub }, ephPriv, 256));

  // The transcript binds the KEK to this wrap and this recipient (bound
  // 2026-11-27, before any v2 wrap existed): lp = 4-byte big-endian length.
  const lp = (b: Uint8Array) => {
    const len = new Uint8Array(4);
    new DataView(len.buffer).setUint32(0, b.length, false);
    return concat(len, b);
  };
  const transcript = concat(lp(b64urlDecode(eph.spki)), lp(b64urlDecode(recipient.spki)), lp(kemCt), lp(b64urlDecode(mlkemSpki)));
  const salt = await sha256(transcript);
  const hkdfKey = await crypto.subtle.importKey('raw', toBuf(concat(ssEcdh, ssMlkem)), 'HKDF', false, ['deriveBits']);
  const kek = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: toBuf(salt), info: enc.encode(HKDF_INFO_V2) }, hkdfKey, 256)
  );
  const iv = (await derive('kem-iv-v2/kem-recipient')).slice(0, 12);
  const kekKey = await crypto.subtle.importKey('raw', toBuf(kek), { name: 'AES-GCM' }, false, ['encrypt']);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: toBuf(iv) }, kekKey, toBuf(epochKey));

  return {
    note: 'C2 / O-9 (SPEC §9, §13.2). kemCt is frozen (ML-KEM encapsulation is randomized); every other value is derived. Open with ECDH(recipient.ecdh, epk) and ML-KEM-768.Decaps(recipient.mlkem, kemCt); the HKDF salt is SHA-256 of the transcript, which needs both recipient public keys.',
    recipient: {
      ecdh: { dHex: recipient.dHex, x: recipient.x, y: recipient.y, spki: recipient.spki },
      mlkem: { seedHex: hex(seed), seedFormat: 'FIPS 203 (d ‖ z), 64 bytes', spki: mlkemSpki }
    },
    ephemeral: { dHex: eph.dHex, spki: eph.spki },
    ssEcdhHex: hex(ssEcdh),
    ssMlkemHex: hex(ssMlkem),
    transcript: {
      formula: 'lp(epk) ‖ lp(recipient.ecdh.spki) ‖ lp(kemCt) ‖ lp(recipient.mlkem.spki), lp(x) = u32be(len(x)) ‖ x',
      lengthBytes: transcript.length,
      sha256Hex: hex(salt)
    },
    hkdf: { hash: 'SHA-256', ikm: 'ss_ecdh ‖ ss_mlkem', salt: 'SHA-256(transcript)', saltHex: hex(salt), info: HKDF_INFO_V2, lengthBits: 256 },
    kekHex: hex(kek),
    payloadHex: hex(epochKey),
    wrapped: { v: 2, epk: eph.spki, kemCt: b64urlEncode(toBuf(kemCt)), iv: b64urlEncode(toBuf(iv)), ct: b64urlEncode(ct) }
  };
}
const KC_TAG = 'freemates-epoch-kc-v1';

async function buildE2e(keys: Record<string, EdKey>, inner: Obj, previous?: Obj): Promise<Record<string, unknown>> {
  const epochKey = await derive('epoch-key/project:p-1/0');

  // Key commitment, recomputed independently of keyCommitment().
  const kc = b64urlEncode(toBuf(await sha256(concat(enc.encode(KC_TAG), epochKey))));
  assertEq(await keyCommitment(epochKey), kc, 'epoch key commitment');

  // Sealed envelope with a fixed IV / ts / nonce.
  const header = { spaceId: 'project:p-1', epoch: 0, actor: 'u-alice', device: keys.alice.spki };
  const aad = canonicalize({ actor: header.actor, device: header.device, epoch: header.epoch, kind: 'sealed', spaceId: header.spaceId });
  const iv = (await derive('seal-iv/project:p-1/0')).slice(0, 12);
  const aesKey = await crypto.subtle.importKey('raw', toBuf(epochKey), { name: 'AES-GCM' }, false, ['encrypt']);
  const plaintext = canonicalize(inner as JsonValue);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: toBuf(iv), additionalData: toBuf(enc.encode(aad)) }, aesKey, toBuf(enc.encode(plaintext)));
  const envelope = await signWith(
    {
      v: 1,
      kind: 'sealed',
      actor: header.actor,
      device: header.device,
      spaceId: header.spaceId,
      epoch: header.epoch,
      iv: b64urlEncode(toBuf(iv)),
      ct: b64urlEncode(ct),
      ts: T0 + 60_000,
      nonce: await nonceFor('sealed/0')
    },
    keys.alice.privateKey,
    'Ed25519'
  );

  // KEM wrap (ECIES over ECDH P-256) with a fixed ephemeral key.
  const recipient = await p256Material('kem-recipient');
  const eph = await p256Material('kem-ephemeral');
  const ecdhParams = { name: 'ECDH', namedCurve: 'P-256' };
  const ephPriv = await crypto.subtle.importKey('jwk', p256Jwk(eph), ecdhParams, false, ['deriveBits']);
  const recipientPub = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: recipient.x, y: recipient.y }, ecdhParams, true, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: recipientPub }, ephPriv, 256));
  const hkdfKey = await crypto.subtle.importKey('raw', toBuf(shared), 'HKDF', false, ['deriveBits']);
  const kek = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: enc.encode(HKDF_INFO) }, hkdfKey, 256)
  );
  const wrapIv = (await derive('kem-iv/kem-recipient')).slice(0, 12);
  const kekKey = await crypto.subtle.importKey('raw', toBuf(kek), { name: 'AES-GCM' }, false, ['encrypt']);
  const wrapCt = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: toBuf(wrapIv) }, kekKey, toBuf(epochKey));
  const kemWrapV2 = await buildKemWrapV2(epochKey, recipient, previous?.kemWrapV2 as Obj | undefined);

  return {
    about: 'Group encryption (SPEC_CONSENT_FORMAT §9). All binary fields b64url unless suffixed Hex.',
    epochKey: {
      rawHex: hex(epochKey),
      keyCommitment: { tag: KC_TAG, value: kc, formula: 'b64url(SHA-256(UTF-8(tag) ‖ rawKey))' }
    },
    sealed: {
      epochKeyHex: hex(epochKey),
      aad,
      plaintext,
      inner,
      envelope,
      note: 'AES-256-GCM, 12-byte IV, 16-byte tag appended to ct, AAD = UTF-8(aad). The outer envelope is a signed object (§3).'
    },
    kemWrap: {
      recipient: { dHex: recipient.dHex, x: recipient.x, y: recipient.y, spki: recipient.spki },
      ephemeral: { dHex: eph.dHex, spki: eph.spki },
      sharedSecretHex: hex(shared),
      hkdf: { hash: 'SHA-256', saltHex: hex(new Uint8Array(32)), info: HKDF_INFO, lengthBits: 256 },
      kekHex: hex(kek),
      payloadHex: hex(epochKey),
      wrapped: { epk: eph.spki, iv: b64urlEncode(toBuf(wrapIv)), ct: b64urlEncode(wrapCt) }
    },
    ...(kemWrapV2 ? { kemWrapV2 } : {})
  };
}

// ── entry point ─────────────────────────────────────────────────────────────

export async function buildKeys(): Promise<Record<string, EdKey>> {
  const keys: Record<string, EdKey> = {};
  for (const a of ACTORS) keys[a] = await edKey(a);
  keys['alice-phone'] = await edKey('alice-phone');
  return keys;
}

export async function buildVectors(previous?: Partial<VectorSet>): Promise<VectorSet> {
  const keys = await buildKeys();
  const scenarios = [];
  for (const sc of SCENARIOS) scenarios.push(await buildScenario(sc, keys));
  const firstEvent = (scenarios[0].events as unknown as Obj[])[0];

  const header = (file: string) => ({
    format: '1lev1-consent-vectors',
    version: 1,
    file,
    spec: 'docs/SPEC_CONSENT_FORMAT.md',
    generator: 'src/lib/consent/vectors/build.ts (npm run vectors:consent)',
    keyDerivation: `seed = SHA-256(UTF-8("${LABEL_PREFIX}" + label)); Ed25519 labels "ed25519/<name>", P-256 "p256/<name>", nonces "nonce/<...>" (first 16 bytes)`
  });

  return {
    canonical: { ...header('canonical'), ...(await buildCanonical()) },
    signatures: { ...header('signatures'), ...(await buildSignatures(keys, firstEvent, previous?.signatures)) },
    events: {
      ...header('events'),
      about: 'Projection + state root (SPEC_CONSENT_FORMAT §5–§8). Verify every event (§3), fold them in any input order, and reproduce `expect`. `steps[i].rootAfter` is the root after folding applied[0..i] — use it to find the first divergence.',
      stateRootVersion: 2,
      formatV2Rule: 'B5 (SPEC §4): `v` is 1 or 2. A v2 predicate, when present, is an object whose `what` (when present) is a boolean; only `true` is a yes. v1 keeps Boolean(what) forever. A v1 event commits under state root v2, a v2 event under v3. The dedupe key (§6.5) is the same for both versions.',
      scenarios,
      shapeRejects: await buildShapeRejects(keys)
    },
    e2e: { ...header('e2e'), ...(await buildE2e(keys, firstEvent, previous?.e2e as Obj | undefined)) },
    quorum: { ...header('quorum'), ...(await buildQuorum(keys)) }
  };
}
