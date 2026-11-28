// Client-side PubKeyResolver backed by the peerKeys IDB store, with a
// network fill from /api/consent/keys/[userId]. Peer verification happens
// locally (the point of the whole design) — the server only supplies bytes,
// and a wrong key simply fails signature verification.

import { browser } from '$app/environment';
import { idbAll, idbGet, idbPut } from '$lib/crypto/keystore';
import { findDevice, isDeviceFingerprint } from '$lib/crypto/deviceId';
import { algoParams, type SigAlgo } from '$lib/crypto/algorithm';
import { b64urlDecode } from '$lib/crypto/b64';
import type { PubKeyResolver } from '$lib/crypto/verify';
import type { EpochRecipient } from './e2e/epoch';

type CachedPeerKey = {
  devicePubKey: string;   // IDB keyPath ('peerKeys' store)
  userId: string;
  algo: SigAlgo;
  pubSpkiB64: string;
  kemPubSpkiB64: string | null;   // S3a: peer's key-agreement key
  mlkemPubSpkiB64?: string | null; // C2: peer's ML-KEM-768 key (v2 wraps)
  revokedAt: number | null;
  fetchedAt: number;
};

const imported = new Map<string, { key: CryptoKey; algo: SigAlgo }>();
const misses = new Map<string, number>(); // devicePubB64 -> last miss ts
const MISS_TTL_MS = 60_000;

async function importSpki(algo: SigAlgo, pubSpkiB64: string) {
  const spki = b64urlDecode(pubSpkiB64);
  const buf = spki.buffer.slice(spki.byteOffset, spki.byteOffset + spki.byteLength) as ArrayBuffer;
  const key = await crypto.subtle.importKey(
    'spki',
    buf,
    algoParams(algo) as AlgorithmIdentifier,
    true,
    ['verify']
  );
  return { key, algo };
}

async function fetchAndCache(userId: string): Promise<void> {
  const res = await fetch(`/api/consent/keys/${encodeURIComponent(userId)}`, {
    credentials: 'include'
  });
  if (!res.ok) return;
  const body = await res.json();
  for (const k of body?.keys ?? []) {
    await idbPut('peerKeys', {
      devicePubKey: k.devicePubB64,
      userId: k.userId,
      algo: k.algo,
      pubSpkiB64: k.pubSpkiB64,
      kemPubSpkiB64: k.kemPubSpkiB64 ?? null,
      mlkemPubSpkiB64: k.mlkemPubSpkiB64 ?? null,
      revokedAt: k.revokedAt ?? null,
      fetchedAt: Date.now()
    } satisfies CachedPeerKey);
  }
}

/** B4 — the SPKI a fingerprint names, among `actor`'s cached keys. */
async function spkiForFingerprint(actor: string, fp: string): Promise<string | null> {
  const scan = async () => {
    const mine = (await idbAll<CachedPeerKey>('peerKeys')).filter((k) => k.userId === actor);
    return (await findDevice(fp, mine, (k) => k.devicePubKey))?.devicePubKey ?? null;
  };
  const found = await scan();
  if (found) return found;
  const lastMiss = misses.get(fp);
  if (lastMiss && Date.now() - lastMiss < MISS_TTL_MS) return null;
  try {
    await fetchAndCache(actor);
  } catch {
    // offline
  }
  const after = await scan();
  if (!after) misses.set(fp, Date.now());
  return after;
}

export const resolvePeerKey: PubKeyResolver = async (actor, device) => {
  if (!browser) return null;

  // Either form names the device (B4); everything below is keyed by SPKI.
  let devicePubB64 = device;
  if (isDeviceFingerprint(device)) {
    const hitFp = imported.get(device);
    if (hitFp) return hitFp;
    const spki = await spkiForFingerprint(actor, device);
    if (!spki) return null;
    devicePubB64 = spki;
  }

  const hit = imported.get(devicePubB64);
  if (hit) return hit;

  let cached = await idbGet<CachedPeerKey>('peerKeys', devicePubB64);
  if (!cached) {
    // Negative cache so a flood of events from an unknown device doesn't
    // hammer the keys endpoint.
    const lastMiss = misses.get(devicePubB64);
    if (lastMiss && Date.now() - lastMiss < MISS_TTL_MS) return null;
    try {
      await fetchAndCache(actor);
    } catch {
      // offline — fall through to whatever IDB has
    }
    cached = await idbGet<CachedPeerKey>('peerKeys', devicePubB64);
    if (!cached) {
      misses.set(devicePubB64, Date.now());
      return null;
    }
  }

  if (cached.userId !== actor || cached.revokedAt) return null;

  const entry = await importSpki(cached.algo, cached.pubSpkiB64);
  imported.set(devicePubB64, entry);
  if (device !== devicePubB64) imported.set(device, entry);
  return entry;
};

type RegistryKemRow = {
  devicePubB64: string;
  revokedAt: number | null;
  kemPubSpkiB64: string | null;
  mlkemPubSpkiB64?: string | null;
};

/** C2: a device that published an ML-KEM key gets a v2 (hybrid) wrap; else v1. */
function toRecipient(k: RegistryKemRow): EpochRecipient {
  return {
    device: k.devicePubB64,
    kemPubSpkiB64: k.kemPubSpkiB64 as string,
    mlkemPubSpkiB64: typeof k.mlkemPubSpkiB64 === 'string' && k.mlkemPubSpkiB64 ? k.mlkemPubSpkiB64 : null
  };
}

/**
 * Assemble the recipient list for an epoch rotation: every active device of
 * every listed member that has published a KEM key. Devices without one
 * (pre-E2E clients) are returned in `missing` — the caller decides whether
 * to proceed (they'll be locked out of the epoch until they upgrade and a
 * member re-wraps for them).
 */
export async function fetchKemRecipients(userIds: string[]): Promise<{
  recipients: EpochRecipient[];
  missing: Array<{ userId: string; device: string }>;
}> {
  const recipients: EpochRecipient[] = [];
  const missing: Array<{ userId: string; device: string }> = [];
  for (const userId of userIds) {
    const res = await fetch(`/api/consent/keys/${encodeURIComponent(userId)}`, {
      credentials: 'include'
    });
    if (!res.ok) continue;
    const body = await res.json();
    for (const k of body?.keys ?? []) {
      if (k.revokedAt) continue;
      if (typeof k.kemPubSpkiB64 === 'string' && k.kemPubSpkiB64) {
        recipients.push(toRecipient(k));
      } else {
        missing.push({ userId, device: k.devicePubB64 });
      }
    }
  }
  return { recipients, missing };
}

/**
 * T9a healing input: each member's full device history (revoked devices
 * included — a lost phone is the proof its user was in an epoch) and their
 * active KEM-capable devices. Feed to `replica.healEpochGrants`.
 *
 * Pre-S3 this trusts the server's key registry for "which devices are this
 * user's", exactly like fetchKemRecipients does for rotations. Post-S3 the
 * registry answer must be checked against the cert chain / recovery vouches.
 */
export async function fetchHealMembers(
  userIds: string[]
): Promise<Array<{ userId: string; devices: string[]; recipients: EpochRecipient[] }>> {
  const out: Array<{ userId: string; devices: string[]; recipients: EpochRecipient[] }> = [];
  for (const userId of userIds) {
    const res = await fetch(`/api/consent/keys/${encodeURIComponent(userId)}`, { credentials: 'include' });
    if (!res.ok) continue;
    const body = await res.json();
    const keys: RegistryKemRow[] =
      body?.keys ?? [];
    out.push({
      userId,
      devices: keys.map((k) => k.devicePubB64),
      recipients: keys
        .filter((k) => !k.revokedAt && typeof k.kemPubSpkiB64 === 'string' && k.kemPubSpkiB64)
        .map(toRecipient)
    });
  }
  return out;
}
