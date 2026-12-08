/**
 * The device's rikma bundles (G2) — and the keys it trusts them under.
 *
 * Its own IndexedDB database, `freemates-bundles`: one row per rikma, the
 * keyring the server handed over, and the owner. Like the G1 read cache it
 * has one owner at a time — a write by another member wipes everything first,
 * and a read by anyone but the owner finds nothing — and sign-out clears it.
 *
 * Only verified bundles are ever stored, and a stored bundle is replaced only
 * by a newer verified one, so a peer can never roll a device back to an older
 * picture of the rikma. Every call swallows its own failures.
 */

import { currentUid } from '../readCache';
import { newerBundle, verifyRikmaBundle, type BundleKeyring, type RikmaBundle } from './rikmaBundle';

export interface BundleKv {
  get(key: string): Promise<unknown>;
  put(key: string, value: unknown): Promise<void>;
  clear(): Promise<void>;
}

const OWNER = 'owner';
const KEYS = 'keys';
const rowKey = (pid: string) => `b:${pid}`;

let kv: BundleKv | null = null;

export function __setBundleKvForTests(b: BundleKv | null): void {
  kv = b;
}

export function memoryBundleKv(): BundleKv {
  const m = new Map<string, unknown>();
  return {
    get: async (k) => structuredClone(m.get(k)),
    put: async (k, v) => void m.set(k, structuredClone(v)),
    clear: async () => m.clear()
  };
}

function getKv(): BundleKv | null {
  if (kv) return kv;
  if (typeof indexedDB === 'undefined') return null;
  kv = idbKv();
  return kv;
}

/** The store, owned by the signed-in member — or null (no member, no storage). */
async function owned(uid = currentUid()): Promise<BundleKv | null> {
  const b = getKv();
  if (!uid || !b) return null;
  if ((await b.get(OWNER)) !== uid) {
    await b.clear();
    await b.put(OWNER, uid);
  }
  return b;
}

async function readable(uid = currentUid()): Promise<BundleKv | null> {
  const b = getKv();
  if (!uid || !b) return null;
  return (await b.get(OWNER)) === uid ? b : null;
}

/** Keys this device was given by the server. */
export async function loadKeyring(): Promise<BundleKeyring> {
  try {
    const b = await readable();
    const k = (await b?.get(KEYS)) as BundleKeyring | undefined;
    return k && typeof k === 'object' ? k : {};
  } catch {
    return {};
  }
}

/** Add keys the server announced (never from a peer). Old kids stay trusted for old bundles. */
export async function rememberKeys(keys: unknown): Promise<void> {
  try {
    if (!keys || typeof keys !== 'object') return;
    const b = await owned();
    if (!b) return;
    const ring = { ...(((await b.get(KEYS)) as BundleKeyring) ?? {}) };
    for (const [kid, pub] of Object.entries(keys as Record<string, unknown>)) {
      if (/^[A-Za-z0-9_-]{8,64}$/.test(kid) && typeof pub === 'string' && /^[A-Za-z0-9_-]{43}$/.test(pub)) ring[kid] = pub;
    }
    await b.put(KEYS, ring);
  } catch {
    /* an extra */
  }
}

/** The bundle this device holds for a rikma — already verified when it was stored. */
export async function loadBundle(projectId: string): Promise<RikmaBundle | null> {
  try {
    const b = await readable();
    const row = (await b?.get(rowKey(String(projectId)))) as RikmaBundle | undefined;
    return row && row.projectId === String(projectId) ? row : null;
  } catch {
    return null;
  }
}

/**
 * Verify and keep a bundle, if it is newer than the one held. Returns what the
 * device holds afterwards, and whether this one was taken.
 */
export async function offerBundle(
  projectId: string,
  candidate: unknown
): Promise<{ held: RikmaBundle | null; taken: boolean; reason?: string }> {
  try {
    const ring = await loadKeyring();
    const verdict = await verifyRikmaBundle(candidate, ring, { projectId: String(projectId) });
    const held = await loadBundle(projectId);
    if (verdict.ok !== true) return { held, taken: false, reason: 'reason' in verdict ? verdict.reason : 'invalid' };
    const next = newerBundle(held, verdict.bundle);
    if (next === held) return { held, taken: false, reason: 'not-newer' };
    const b = await owned();
    if (!b) return { held, taken: false, reason: 'no-storage' };
    await b.put(rowKey(String(projectId)), next);
    return { held: next, taken: true };
  } catch {
    return { held: null, taken: false, reason: 'storage' };
  }
}

/** Sign-out: forget every bundle and key. */
export async function clearBundles(): Promise<void> {
  try {
    await getKv()?.clear();
  } catch {
    /* nothing to do */
  }
}

function idbKv(): BundleKv {
  const DB = 'freemates-bundles';
  const STORE = 'kv';
  let dbp: Promise<IDBDatabase> | null = null;
  const db = () =>
    (dbp ??= new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbp = null;
        reject(req.error);
      };
    }));
  const run = async <T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
    const d = await db();
    return new Promise((resolve, reject) => {
      const tx = d.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  };
  return {
    get: (k) => run('readonly', (s) => s.get(k)),
    put: async (k, v) => void (await run('readwrite', (s) => s.put(v, k))),
    clear: async () => void (await run('readwrite', (s) => s.clear()))
  };
}
