// C2 (O-9, SPEC §13.2) — the hybrid wrap, v2: ECDH P-256 + ML-KEM-768.
// The v2 cases need ML-KEM in WebCrypto (Node ≥ 24.7) and skip elsewhere;
// the downgrade case runs only where ML-KEM is missing (Node 22, browsers).

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { pqCapabilities } from '$lib/crypto/pqCapabilities';
import { b64urlEncode, b64urlDecode } from '$lib/crypto/b64';

const store = vi.hoisted(() => new Map<string, unknown>());
vi.mock('$lib/crypto/keystore', () => ({
  idbGet: async (_s: string, id: string) => store.get(id),
  idbPut: async (_s: string, rec: { id: string }) => void store.set(rec.id, rec)
}));

const {
  kemWrap, kemWrapV2, kemWrapFor, kemUnwrap, kemPrivateOf, ensureKemKeypair,
  wrapVersion, KEM_ALGO, MLKEM_ALGO, MLKEM768_CT_BYTES, KEM_DOWNGRADE_TAG
} = await import('./kem');
const { buildEpochPredicate, unwrapEpochKey, generateEpochKeyRaw } = await import('./epoch');

const { mlkem768: HAS_MLKEM } = await pqCapabilities();

async function ecdhPair() {
  const kp = (await crypto.subtle.generateKey(KEM_ALGO, false, ['deriveBits'])) as CryptoKeyPair;
  return { priv: kp.privateKey, spki: b64urlEncode(await crypto.subtle.exportKey('spki', kp.publicKey)) };
}
async function mlkemPair() {
  const kp = (await crypto.subtle.generateKey(MLKEM_ALGO as any, false, ['encapsulateBits', 'decapsulateBits'] as any)) as CryptoKeyPair;
  return { priv: kp.privateKey, spki: b64urlEncode(await crypto.subtle.exportKey('spki', kp.publicKey)) };
}
const payload = crypto.getRandomValues(new Uint8Array(32));
/** What a v2 recipient opens with: both private keys and both public keys (the transcript). */
const me = (e: { priv: CryptoKey; spki: string }, m: { priv: CryptoKey; spki: string }) => ({
  ecdh: e.priv, mlkem: m.priv, kemPubSpkiB64: e.spki, mlkemPubSpkiB64: m.spki
});
const flip = (b64: string, at = 0) => {
  const u = b64urlDecode(b64);
  u[at] ^= 1;
  return b64urlEncode(u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer);
};

beforeEach(() => store.clear());

describe('v1 is unchanged', () => {
  it('a recipient with no ML-KEM key gets a v1 wrap, opened by the bare ECDH key as before', async () => {
    const e = await ecdhPair();
    const w = await kemWrapFor(payload, { kemPubSpkiB64: e.spki });
    expect(w).not.toHaveProperty('v');
    expect(wrapVersion(w)).toBe(1);
    expect(await kemUnwrap(w, e.priv)).toEqual(payload);
    expect(await kemUnwrap(w, { ecdh: e.priv, mlkem: null })).toEqual(payload);
  });

  it('a version this code does not know opens to nothing', async () => {
    const e = await ecdhPair();
    const w = await kemWrap(payload, e.spki);
    expect(await kemUnwrap({ ...(w as any), v: 3 }, e.priv)).toBeNull();
  });
});

describe.skipIf(!HAS_MLKEM)('v2 — ECDH P-256 + ML-KEM-768', () => {
  it('round-trips, and carries the ML-KEM ciphertext', async () => {
    const [e, m] = [await ecdhPair(), await mlkemPair()];
    const w = await kemWrapV2(payload, e.spki, m.spki);
    expect(w.v).toBe(2);
    expect(Object.keys(w).sort()).toEqual(['ct', 'epk', 'iv', 'kemCt', 'v']);
    expect(b64urlDecode(w.kemCt).length).toBe(MLKEM768_CT_BYTES);
    expect(await kemUnwrap(w, me(e, m))).toEqual(payload);
  });

  it('needs BOTH private keys: ECDH alone, or the wrong ML-KEM key, opens nothing', async () => {
    const [e, m, other] = [await ecdhPair(), await mlkemPair(), await mlkemPair()];
    const w = await kemWrapV2(payload, e.spki, m.spki);
    expect(await kemUnwrap(w, e.priv)).toBeNull();
    expect(await kemUnwrap(w, { ...me(e, m), mlkem: null })).toBeNull();
    expect(await kemUnwrap(w, { ...me(e, m), mlkem: other.priv })).toBeNull();
    const wrongEcdh = await ecdhPair();
    expect(await kemUnwrap(w, { ...me(e, m), ecdh: wrongEcdh.priv })).toBeNull();
  });

  it('the KEK is bound to the transcript: the right private keys with a wrong public key open nothing', async () => {
    const [e, m, other, otherE] = [await ecdhPair(), await mlkemPair(), await mlkemPair(), await ecdhPair()];
    const w = await kemWrapV2(payload, e.spki, m.spki);
    expect(await kemUnwrap(w, me(e, m))).toEqual(payload);
    expect(await kemUnwrap(w, { ...me(e, m), mlkemPubSpkiB64: other.spki })).toBeNull();
    expect(await kemUnwrap(w, { ...me(e, m), kemPubSpkiB64: otherE.spki })).toBeNull();
    // without the public keys there is no transcript, so no v2 opening at all
    expect(await kemUnwrap(w, { ecdh: e.priv, mlkem: m.priv })).toBeNull();
  });

  it('any tampered field opens nothing (ML-KEM implicit rejection lands in AES-GCM)', async () => {
    const [e, m] = [await ecdhPair(), await mlkemPair()];
    const w = await kemWrapV2(payload, e.spki, m.spki);
    const mine = me(e, m);
    expect(await kemUnwrap({ ...w, kemCt: flip(w.kemCt, 100) }, mine)).toBeNull();
    expect(await kemUnwrap({ ...w, kemCt: b64urlEncode(new Uint8Array(10).buffer) }, mine)).toBeNull();
    expect(await kemUnwrap({ ...w, epk: flip(w.epk, 40) }, mine)).toBeNull();
    expect(await kemUnwrap({ ...w, ct: flip(w.ct) }, mine)).toBeNull();
    // Dropping `v` makes it a v1 wrap: the v1 KEK cannot open a v2 ciphertext.
    const { v: _v, kemCt: _k, ...asV1 } = w;
    expect(await kemUnwrap(asV1, mine)).toBeNull();
  });

  it('kemWrapFor picks v2 for a recipient that published an ML-KEM key', async () => {
    const [e, m] = [await ecdhPair(), await mlkemPair()];
    const w = await kemWrapFor(payload, { kemPubSpkiB64: e.spki, mlkemPubSpkiB64: m.spki });
    expect(wrapVersion(w)).toBe(2);
    expect(await kemUnwrap(w, me(e, m))).toEqual(payload);
  });

  it('ensureKemKeypair gives a new device both pairs, and extends a v1 record without touching its ECDH key', async () => {
    const fresh = await ensureKemKeypair();
    expect(fresh.mlkemPubSpkiB64).toBeTruthy();
    expect(fresh.mlkemPrivateKey?.extractable).toBe(false);

    store.clear();
    const e = await ecdhPair();
    store.set('kem', { id: 'kem', privateKey: e.priv, publicKey: null, kemPubSpkiB64: e.spki, createdAt: 1 });
    const extended = await ensureKemKeypair();
    expect(extended.kemPubSpkiB64).toBe(e.spki);
    expect(extended.privateKey).toBe(e.priv);
    expect(extended.mlkemPubSpkiB64).toBeTruthy();
    expect((await ensureKemKeypair()).mlkemPubSpkiB64).toBe(extended.mlkemPubSpkiB64); // once

    const w = await kemWrapFor(payload, { kemPubSpkiB64: extended.kemPubSpkiB64, mlkemPubSpkiB64: extended.mlkemPubSpkiB64 });
    expect(await kemUnwrap(w, kemPrivateOf(extended))).toEqual(payload);
  });

  it('an epoch rotate mixes v1 and v2 wraps, each device opens its own', async () => {
    const [a, am, b] = [await ecdhPair(), await mlkemPair(), await ecdhPair()];
    const raw = generateEpochKeyRaw();
    const pred = await buildEpochPredicate(1, 'manual', raw, [
      { device: 'A', kemPubSpkiB64: a.spki, mlkemPubSpkiB64: am.spki },
      { device: 'B', kemPubSpkiB64: b.spki }
    ]);
    expect(wrapVersion(pred.wraps.A)).toBe(2);
    expect(wrapVersion(pred.wraps.B)).toBe(1);
    const ev = { id: 'r1', action: 'epoch.rotate', predicate: pred } as any;
    expect(await unwrapEpochKey(ev, 'A', me(a, am))).toEqual(raw);
    expect(await unwrapEpochKey(ev, 'B', b.priv)).toEqual(raw);
    expect(await unwrapEpochKey(ev, 'A', a.priv)).toBeNull(); // v2 without the ML-KEM key
  });
});

describe.skipIf(HAS_MLKEM)('without ML-KEM in this runtime', () => {
  it('a v2 recipient gets v1 — and the downgrade is logged, never silent', async () => {
    const e = await ecdhPair();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const w = await kemWrapFor(payload, { kemPubSpkiB64: e.spki, mlkemPubSpkiB64: 'AAAA' });
    expect(wrapVersion(w)).toBe(1);
    expect(warn).toHaveBeenCalledWith(KEM_DOWNGRADE_TAG, expect.any(String));
    expect(await kemUnwrap(w, e.priv)).toEqual(payload);
    warn.mockRestore();
  });

  it('a device record gets no ML-KEM pair', async () => {
    expect((await ensureKemKeypair()).mlkemPubSpkiB64).toBeUndefined();
  });
});
