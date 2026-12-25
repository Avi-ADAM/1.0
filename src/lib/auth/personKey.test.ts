import { describe, it, expect } from 'vitest';
import { signDeviceCert, verifyDeviceCert } from '$lib/crypto/deviceCert';
import type { PubKeyResolver } from '$lib/crypto/verify';
import { personKeyFrom, prfSecret, withoutSecret } from './personKey';
import { deviceProved, signDeviceProof } from './proof';

const secret = (n: number) => new Uint8Array(32).fill(n);
type Key = NonNullable<Awaited<ReturnType<typeof personKeyFrom>>>;
const only = (k: Key): PubKeyResolver =>
  async (actor, device) => (actor === k.userId && device === k.devicePubB64 ? { algo: k.algo, key: k.publicKey } : null);

describe('the person’s own key', () => {
  it('is the same key wherever the passkey is, and somebody else’s for another secret', async () => {
    const [a, again, other] = await Promise.all([personKeyFrom(secret(7), '5'), personKeyFrom(secret(7), '5'), personKeyFrom(secret(8), '5')]);
    // Written down: a change to the recipe would lose every member's key.
    expect(a!.devicePubB64).toBe('MCowBQYDK2VwAyEAyZrBAaHeDFWR8c6biugwL3BEg-pW4ihvOZwC1gzbfR0');
    expect(again!.devicePubB64).toBe(a!.devicePubB64);
    expect(other!.devicePubB64).not.toBe(a!.devicePubB64);
    expect(a!.privateKey.extractable).toBe(false);
  });

  it('vouches for a new device and proves a session, as any device of its member', async () => {
    const person = (await personKeyFrom(secret(7), '5'))!;
    const fresh = (await personKeyFrom(secret(9), '5'))!;
    const cert = await signDeviceCert(person, { userId: '5', devicePubKey: fresh.devicePubB64, deviceLabel: 'new' });
    expect((await verifyDeviceCert(cert, only(person), { userId: '5', devicePubKey: fresh.devicePubB64 })).ok).toBe(true);

    const expected = { actor: '5', audience: 'site', challenge: 'c1' };
    const proof = await signDeviceProof(person, 'site', 'c1');
    expect(await deviceProved(proof, expected, only(person))).toBe(person.devicePubB64);
    expect(await deviceProved(proof, { ...expected, challenge: 'c2' }, only(person))).toBeNull();
    expect(await deviceProved(proof, { ...expected, audience: 'elsewhere' }, only(person))).toBeNull();
    expect(await deviceProved({ ...proof, challenge: 'c2' }, { ...expected, challenge: 'c2' }, only(person))).toBeNull();
    expect(await deviceProved(proof, expected, only(fresh))).toBeNull();
  });

  it('never lets the secret into what is sent to the server', () => {
    const response = { id: 'x', clientExtensionResults: { credProps: { rk: true }, prf: { enabled: true, results: { first: secret(7).buffer } } } };
    expect(prfSecret(response.clientExtensionResults)).toEqual(secret(7));
    expect(JSON.stringify(withoutSecret(response))).toBe('{"id":"x","clientExtensionResults":{"credProps":{"rk":true}}}');
  });
});
