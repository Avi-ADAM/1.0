import { describe, it, expect, beforeEach, vi } from 'vitest';
import { generateKeyPairSync } from 'node:crypto';

vi.mock('$lib/stores/socketClient', () => ({
  socketClient: { request: vi.fn(), send: vi.fn(), on: vi.fn(() => () => {}), onReady: vi.fn(() => () => {}), isReady: () => false }
}));

import { signerFromKey } from '$lib/server/rikmaBundle/signer';
import { memberByBundle } from '$lib/server/rikmaBundle/membershipProof';
import { BUNDLE_TICKET_MAX_AGE_MS, bundleAddress, buildBundleBody } from './rikmaBundle';
import { __setBundleKvForTests, memoryBundleKv, offerBundle, rememberKeys } from './bundleStore';
import { __resetTicketsForTests, getRoomTicket, wantsOurBundle } from './bundleRoom';
import { __resetRoomsForTests, holdRoom, releaseRoom } from '$lib/p2p/roomRefs';

const key = generateKeyPairSync('ed25519').privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64');
const signer = signerFromKey(key)!;
const body = buildBundleBody({ projectName: 'R', user_1s: { data: [{ id: '1', attributes: {} }, { id: '2', attributes: {} }] } }, {}, {});

describe('wantsOurBundle', () => {
  it('answers only an ask for this rikma at its address, and only with a bundle in hand', async () => {
    const addr = await bundleAddress('50');
    const ask = { from: 'sock', reqId: 'abcdef12', projectId: '50', hash: addr };
    expect(wantsOurBundle(ask, '50', addr, true)).toBe(true);
    expect(wantsOurBundle(ask, '50', addr, false)).toBe(false);
    expect(wantsOurBundle({ ...ask, projectId: '51' }, '50', addr, true)).toBe(false);
    expect(wantsOurBundle({ ...ask, hash: 'a'.repeat(64) }, '50', addr, true)).toBe(false);
    expect(wantsOurBundle({ ...ask, from: 3 }, '50', addr, true)).toBe(false);
    expect(wantsOurBundle(null, '50', addr, true)).toBe(false);
  });
});

describe('memberByBundle (room ticket while Strapi is down)', () => {
  const now = Date.now();
  it('a fresh bundle signed here, for this rikma, listing the member', async () => {
    const b = signer.sign('50', body, now - 1000);
    expect(await memberByBundle(b, signer.keyring, '50', '2', now)).toBe(true);
    expect(await memberByBundle(b, signer.keyring, '50', '3', now)).toBe(false);
    expect(await memberByBundle(b, signer.keyring, '51', '2', now)).toBe(false);
  });
  it('too old, or signed by another key: no', async () => {
    const old = signer.sign('50', body, now - BUNDLE_TICKET_MAX_AGE_MS - 1);
    expect(await memberByBundle(old, signer.keyring, '50', '2', now)).toBe(false);
    const other = signerFromKey(generateKeyPairSync('ed25519').privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64'))!;
    expect(await memberByBundle(other.sign('50', body, now), signer.keyring, '50', '2', now)).toBe(false);
  });
});

describe('getRoomTicket', () => {
  beforeEach(() => {
    __resetTicketsForTests();
    __setBundleKvForTests(memoryBundleKv());
    document.cookie = 'id=2; path=/';
  });

  const ok = { ticket: 't.mac', expiresAt: Date.now() + 3_600_000, iceServers: [{ urls: 'stun:x' }] };

  it('asks with the project only; on 502 asks again with the bundle as proof', async () => {
    await rememberKeys(signer.keyring);
    await offerBundle('50', signer.sign('50', body));
    const bodies: any[] = [];
    const f = (async (_url: string, init: any) => {
      bodies.push(JSON.parse(init.body));
      return bodies.length === 1
        ? new Response('{}', { status: 502 })
        : new Response(JSON.stringify(ok), { status: 200 });
    }) as unknown as typeof fetch;
    const t = await getRoomTicket('50', { fetch: f });
    expect(t?.value).toBe('t.mac');
    expect(bodies[0]).toEqual({ projectId: '50' });
    expect(bodies[1].bundle.projectId).toBe('50');
    // held for the hour: no second request
    expect(await getRoomTicket('50', { fetch: f })).toBe(t);
    expect(bodies.length).toBe(2);
  });

  it('no bundle on the device: the 502 stands', async () => {
    let calls = 0;
    const f = (async () => {
      calls++;
      return new Response('{}', { status: 502 });
    }) as unknown as typeof fetch;
    expect(await getRoomTicket('50', { fetch: f })).toBeNull();
    expect(calls).toBe(1);
  });

  it('no P2P on this server (404): stops asking', async () => {
    let calls = 0;
    const f = (async () => {
      calls++;
      return new Response('{}', { status: 404 });
    }) as unknown as typeof fetch;
    expect(await getRoomTicket('50', { fetch: f })).toBeNull();
    expect(await getRoomTicket('51', { fetch: f })).toBeNull();
    expect(calls).toBe(1);
  });
});

describe('roomRefs', () => {
  beforeEach(() => __resetRoomsForTests());
  it('only the last holder leaves the room', () => {
    holdRoom('50');
    holdRoom('50');
    expect(releaseRoom('50')).toBe(false);
    expect(releaseRoom('50')).toBe(true);
    expect(releaseRoom('50')).toBe(true); // an extra release is harmless
  });
});
