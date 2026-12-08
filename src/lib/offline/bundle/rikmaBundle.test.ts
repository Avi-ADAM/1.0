import { describe, it, expect, beforeEach } from 'vitest';
import { generateKeyPairSync } from 'node:crypto';
import { signerFromKey } from '$lib/server/rikmaBundle/signer';
import {
  BUNDLE_FUTURE_SKEW_MS,
  plainText,
  bundleAddress,
  buildBundleBody,
  decodeBundle,
  encodeBundle,
  newerBundle,
  verifyRikmaBundle
} from './rikmaBundle';
import { __setBundleKvForTests, clearBundles, loadBundle, loadKeyring, memoryBundleKv, offerBundle, rememberKeys } from './bundleStore';
import { __resetRefreshForTests, refreshBundle } from './refreshBundle';

const newKey = () => generateKeyPairSync('ed25519').privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64');
const signer = signerFromKey(newKey())!;
const other = signerFromKey(newKey())!;

const BASE = {
  projectName: 'Bakery',
  publicDescription: 'We bake.',
  currencyCode: 'ILS',
  restime: 'feh',
  profilePic: { data: { attributes: { url: '/p.png' } } },
  user_1s: {
    data: [
      { id: '1', attributes: { username: 'dana', email: 'dana@x.com', lang: 'he', nameHebrew: 'דנה', profilePic: { data: null } } },
      { id: '2', attributes: { username: 'omar', email: 'omar@x.com', lang: 'ar' } }
    ]
  }
};
const MISSIONS = {
  open_missions: { data: [{ id: '7', attributes: { name: 'Oven', descrip: 'x'.repeat(5000), noofhours: '10', perhour: 50 } }] },
  mesimabetahaliches: { data: [{ id: '8', attributes: { name: 'Bread', iskvua: true, hoursassinged: 20, howmanyhoursalready: 3, perhour: 40, users_permissions_user: { data: { id: '2' } } } }] },
  open_mashaabims: { data: [] },
  pendms: { data: [{ id: '9', attributes: { name: 'Flour run', noofhours: 2, perhour: 'n/a' } }] },
  pmashes: { data: [] }
};
const FIN = {
  matanotofs: { data: [{ id: '3', attributes: { name: 'Loaf', price: 12 } }] },
  sales: { data: [{ id: '4', attributes: { in: 120, date: '2026-12-01', matanot: { data: { attributes: { name: 'Loaf' } } }, users_permissions_user: { data: { id: '1' } }, holderStatus: 'self' } }] },
  finnished_missions: { data: [] },
  tosplits: { data: [{ id: '5', attributes: { name: 'Nov', halukas: { data: [{ id: '6', attributes: { amount: 60, confirmed: false, usersend: { data: { id: '1' } }, userrecive: { data: { id: '2' } } } }] } } }] }
};

describe('buildBundleBody', () => {
  const body = buildBundleBody(BASE, MISSIONS, FIN);

  it('keeps no email and no language of any member', () => {
    const json = JSON.stringify(body);
    expect(json).not.toContain('@x.com');
    expect(json).not.toContain('"lang"');
    expect(body.members.map((m) => m.id)).toEqual(['1', '2']);
    expect(body.members[0].nameHebrew).toBe('דנה');
  });

  it('cuts long text and keeps numbers finite or null', () => {
    expect(body.openMissions[0].descrip!.length).toBe(1200);
    expect(body.openMissions[0].hours).toBe(10);
    expect(body.pendingMissions[0].perhour).toBeNull();
  });

  it('carries running work, sales and splits by member id', () => {
    expect(body.running[0]).toMatchObject({ holder: '2', recurring: true, hoursDone: 3 });
    expect(body.sales[0]).toMatchObject({ amount: 120, product: 'Loaf', holder: '1' });
    expect(body.splits[0].parts[0]).toEqual({ from: '1', to: '2', amount: 60, confirmed: false });
  });

  it('rich text arrives as plain text', () => {
    expect(plainText('<p style="text-align: right;">a &amp; b</p><p>c<br/>d</p>')).toBe('a & b\nc\nd');
    expect(plainText('<p></p>')).toBeNull();
    expect(buildBundleBody({ publicDescription: '<p>hi</p>' }, {}, {}).project.description).toBe('hi');
  });

  it('survives missing parts', () => {
    const empty = buildBundleBody(null, undefined, {});
    expect(empty.members).toEqual([]);
    expect(empty.project.name).toBeNull();
  });
});

describe('sign → verify', () => {
  const body = buildBundleBody(BASE, MISSIONS, FIN);

  it('a bundle the platform signed verifies under its key', async () => {
    const b = signer.sign('50', body, 1_000_000);
    const v = await verifyRikmaBundle(b, signer.keyring, { projectId: '50', now: 2_000_000 });
    expect(v.ok).toBe(true);
  });

  it('a changed byte, another rikma, another key, the future: all refused', async () => {
    const b = signer.sign('50', body, 1_000_000);
    const tampered = structuredClone(b);
    tampered.body.sales[0].amount = 1_000_000;
    expect(await verifyRikmaBundle(tampered, signer.keyring, { now: 2_000_000 })).toEqual({ ok: false, reason: 'bad-signature' });
    expect(await verifyRikmaBundle(b, signer.keyring, { projectId: '51', now: 2_000_000 })).toEqual({ ok: false, reason: 'other-rikma' });
    expect(await verifyRikmaBundle(b, other.keyring, { now: 2_000_000 })).toEqual({ ok: false, reason: 'unknown-key' });
    // a key that names itself with the platform's kid but is not the platform's
    expect(await verifyRikmaBundle(b, { [signer.kid]: other.pub }, { now: 2_000_000 })).toEqual({ ok: false, reason: 'bad-signature' });
    const early = signer.sign('50', body, 2_000_000 + BUNDLE_FUTURE_SKEW_MS + 1);
    expect((await verifyRikmaBundle(early, signer.keyring, { now: 2_000_000 })).ok).toBe(false);
    expect((await verifyRikmaBundle(null, signer.keyring)).ok).toBe(false);
    expect((await verifyRikmaBundle({ ...b, sig: b.sig + 'A' }, signer.keyring, { now: 2_000_000 })).ok).toBe(false);
  });

  it('travels as bytes and back', async () => {
    const b = signer.sign('50', body, 1_000_000);
    const back = decodeBundle(encodeBundle(b));
    expect((await verifyRikmaBundle(back, signer.keyring, { now: 2_000_000 })).ok).toBe(true);
    expect(decodeBundle(new Uint8Array([0xff, 0xfe]))).toBeNull();
  });

  it('the newer bundle wins; the address is fixed per rikma and hex', async () => {
    const a = signer.sign('50', body, 1);
    const c = signer.sign('50', body, 2);
    expect(newerBundle(a, c)).toBe(c);
    expect(newerBundle(c, a)).toBe(c);
    expect(newerBundle(null, a)).toBe(a);
    const addr = await bundleAddress('50');
    expect(addr).toMatch(/^[0-9a-f]{64}$/);
    expect(await bundleAddress('50')).toBe(addr);
    expect(await bundleAddress('51')).not.toBe(addr);
  });

  it('a key that is not Ed25519 turns the feature off', () => {
    const rsa = generateKeyPairSync('rsa', { modulusLength: 1024 }).privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64');
    expect(signerFromKey(rsa)).toBeNull();
    expect(signerFromKey('')).toBeNull();
    expect(signerFromKey('not a key')).toBeNull();
  });
});

describe('bundleStore', () => {
  const body = buildBundleBody(BASE, MISSIONS, FIN);
  const setUid = (uid: string | null) => {
    document.cookie = uid ? `id=${uid}; path=/` : 'id=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  };

  beforeEach(() => {
    __setBundleKvForTests(memoryBundleKv());
    setUid('1');
  });

  it('keeps nothing it cannot verify — and knows no key until the server gives one', async () => {
    const b = signer.sign('50', body);
    expect((await offerBundle('50', b)).reason).toBe('unknown-key');
    await rememberKeys(signer.keyring);
    expect((await offerBundle('50', b)).taken).toBe(true);
    expect((await loadBundle('50'))?.issuedAt).toBe(b.issuedAt);
  });

  it('never goes back to an older bundle', async () => {
    await rememberKeys(signer.keyring);
    const now = Date.now();
    await offerBundle('50', signer.sign('50', body, now));
    const r = await offerBundle('50', signer.sign('50', body, now - 60_000));
    expect(r).toMatchObject({ taken: false, reason: 'not-newer' });
    expect((await loadBundle('50'))?.issuedAt).toBe(now);
  });

  it('a bundle of another rikma is not kept under this one', async () => {
    await rememberKeys(signer.keyring);
    expect((await offerBundle('50', signer.sign('51', body))).reason).toBe('other-rikma');
  });

  it('ignores junk keys', async () => {
    await rememberKeys({ 'x': 'y', [signer.kid]: signer.pub, evil: 123 });
    expect(await loadKeyring()).toEqual(signer.keyring);
  });

  it('another member on the device sees nothing, and their first write wipes it', async () => {
    await rememberKeys(signer.keyring);
    await offerBundle('50', signer.sign('50', body));
    setUid('2');
    expect(await loadBundle('50')).toBeNull();
    expect(await loadKeyring()).toEqual({});
    await rememberKeys(other.keyring);
    setUid('1');
    expect(await loadBundle('50')).toBeNull();
  });

  it('sign-out clears it', async () => {
    await rememberKeys(signer.keyring);
    await offerBundle('50', signer.sign('50', body));
    await clearBundles();
    expect(await loadBundle('50')).toBeNull();
  });
});

describe('refreshBundle', () => {
  const body = buildBundleBody(BASE, MISSIONS, FIN);
  beforeEach(() => {
    __setBundleKvForTests(memoryBundleKv());
    __resetRefreshForTests();
    document.cookie = 'id=1; path=/';
  });
  const answer = (status: number, json: unknown, headers: Record<string, string> = {}) =>
    (async () => new Response(JSON.stringify(json), { status, headers: { 'content-type': 'application/json', ...headers } })) as unknown as typeof fetch;

  it('takes the bundle and the key from the server, then waits before asking again', async () => {
    const f = answer(200, { bundle: signer.sign('50', body), keys: signer.keyring });
    expect(await refreshBundle('50', { fetch: f })).toBe('taken');
    expect(await refreshBundle('50', { fetch: f })).toBe('throttled');
  });

  it('"off" stops asking; a missing rikma does not', async () => {
    expect(await refreshBundle('50', { fetch: answer(404, { message: 'Project not found' }) })).toBe('failed');
    expect(await refreshBundle('51', { fetch: answer(404, { off: true }, { 'x-rikma-bundle': 'off' }) })).toBe('off');
    expect(await refreshBundle('52', { fetch: answer(200, {}) })).toBe('off');
  });

  it('a server down is just a failure', async () => {
    const f = (async () => {
      throw new TypeError('Failed to fetch');
    }) as unknown as typeof fetch;
    expect(await refreshBundle('50', { fetch: f })).toBe('failed');
  });
});
