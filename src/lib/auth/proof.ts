/**
 * "This is my device, now": a device's answer to a challenge, signed with the
 * key it already signs decisions with ($lib/crypto/identity).
 *
 * Whoever holds that member's list of devices can check it, a server or another
 * member's device alike, and nothing secret changes hands. Today it renews a
 * session (docs/inprogress/PLAN_OWN_DATA_LAYER.md §6). It is the same sentence a device
 * will say to any copy of its data once there is more than one place to ask.
 */
import type { JsonValue } from '$lib/crypto/canonical';
import type { IdentityRecord } from '$lib/crypto/identity';
import { signCanonical } from '$lib/crypto/sign';
import { verifySignedObject, type PubKeyResolver } from '$lib/crypto/verify';

export type DeviceProof = {
  v: 1;
  /** No event of a rikma's chain has this kind, so neither can be passed off as the other. */
  kind: 'deviceProof';
  /** Whom it is said to: a proof given to one place is worth nothing at another. */
  audience: string;
  challenge: string;
  actor: string;
  device: string;
  id: string;
  sig: string;
};

export async function signDeviceProof(
  me: Pick<IdentityRecord, 'userId' | 'devicePubB64' | 'privateKey' | 'algo'>, audience: string, challenge: string
): Promise<DeviceProof> {
  const body = { v: 1 as const, kind: 'deviceProof' as const, audience, challenge, actor: me.userId, device: me.devicePubB64 };
  return { ...body, ...(await signCanonical(body as unknown as JsonValue, me.privateKey, me.algo)) };
}

const FIELDS = ['v', 'kind', 'audience', 'challenge', 'actor', 'device', 'id', 'sig'];

/** The device that signed, or null. `resolve` refuses a device that was revoked. */
export async function deviceProved(
  proof: unknown, expected: { actor: string; audience: string; challenge: string }, resolve: PubKeyResolver
): Promise<string | null> {
  const p = proof as DeviceProof | null;
  if (!p || typeof p !== 'object' || Object.keys(p).some((k) => !FIELDS.includes(k))) return null;
  if (p.v !== 1 || p.kind !== 'deviceProof' || typeof p.device !== 'string' || typeof p.sig !== 'string') return null;
  if (p.actor !== expected.actor || p.audience !== expected.audience || p.challenge !== expected.challenge) return null;
  return (await verifySignedObject(p, resolve)).ok ? p.device : null;
}
