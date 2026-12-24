/**
 * The device read cache — the storage half (PLAN_DISTRIBUTED_EXECUTION, G1).
 * Policy (what, under which key, when) is in ./readCachePolicy.
 *
 * Its own IndexedDB database, `freemates-readcache`, apart from the keystore:
 * clearing it can never touch a signing key or the consent chain.
 *
 * One owner at a time. The first write by a different member wipes the whole
 * cache before it stores anything, and a read by anyone but the owner misses —
 * so a shared device never serves one member's screen to another, even if the
 * sign-out that should have cleared it never ran.
 *
 * Every call swallows its own failures (private mode, quota, a blocked
 * upgrade): the cache is an extra, and a page must never fail because of it.
 */

import { writable } from 'svelte/store';
import { planEviction } from '$lib/p2p/cachePolicy';
import {
  READ_CACHE_CAP_BYTES,
  READ_CACHE_MAX_ENTRY_BYTES,
  isCacheableQid,
  isFresh,
  isGoodAnswer,
  readCacheKey,
  stableStringify
} from './readCachePolicy';

export type ReadCacheRow = {
  key: string;
  uid: string;
  queId: string;
  data: unknown;
  savedAt: number;
  lastUsed: number;
  size: number;
};

/** What the cache needs from storage — IndexedDB in the browser, a Map in tests. */
export interface ReadCacheBackend {
  get(key: string): Promise<ReadCacheRow | undefined>;
  put(row: ReadCacheRow): Promise<void>;
  all(): Promise<ReadCacheRow[]>;
  remove(keys: string[]): Promise<void>;
  clear(): Promise<void>;
  getOwner(): Promise<string | null>;
  setOwner(uid: string): Promise<void>;
}

/** What asking the server again gave: no answer, what is already shown, or something else. */
export type AskedAgain = 'down' | 'same' | 'new';

type Copy = { savedAt: number; askAgain: () => Promise<AskedAgain> };

/** Every saved answer now on screen because the server did not answer, by read. */
const copies = new Map<string, Copy>();
let failures = 0;

/**
 * Is any part of the screen a saved copy, from when (the oldest one), and how
 * many times in a row the server did not answer — the banner reads it. Null
 * once the server has answered each of those reads.
 */
export const servedFromCache = writable<{ savedAt: number; failures: number } | null>(null);

function publish(): void {
  if (copies.size === 0) failures = 0;
  servedFromCache.set(
    copies.size === 0
      ? null
      : { savedAt: Math.min(...[...copies.values()].map((c) => c.savedAt)), failures }
  );
}

/** One read, whatever the order of its arguments. */
export function copyKey(queId: string, arg: unknown): string {
  return `${queId}|${stableStringify(arg ?? {})}`;
}

/** The screen was given a saved copy of `key`. Many at once are one failure, not many. */
export function showingCopy(key: string, copy: Copy): void {
  copies.set(key, copy);
  failures = Math.max(failures, 1);
  publish();
}

/** The server answered `key`: its copy is no longer what the screen shows. */
export function serverAnswered(key: string): void {
  if (copies.delete(key)) publish();
}

/** Ask for everything shown from a copy again. Returns the reads whose answer is a new one. */
export async function askCopiesAgain(): Promise<string[]> {
  const asked = [...copies];
  const results = await Promise.all(asked.map(([, c]) => c.askAgain().catch(() => 'down' as const)));
  asked.forEach(([key, c], i) => {
    if (results[i] !== 'down' && copies.get(key) === c) copies.delete(key);
  });
  if (results.includes('down')) failures += 1;
  publish();
  return asked.filter((_, i) => results[i] === 'new').map(([key]) => key);
}

function forgetCopies(): void {
  copies.clear();
  publish();
}

/** Run a sweep (TTL + byte cap) once every this many writes. */
const SWEEP_EVERY = 20;
let writesSinceSweep = SWEEP_EVERY; // sweep on the first write of a session

let backend: ReadCacheBackend | null = null;

export function __setReadCacheBackendForTests(b: ReadCacheBackend | null): void {
  backend = b;
  writesSinceSweep = SWEEP_EVERY;
  forgetCopies();
}

/** The signed-in member as the browser sees them (the non-HttpOnly `id` cookie). */
export function currentUid(): string | null {
  if (typeof document === 'undefined') return null;
  const raw = document.cookie
    .split('; ')
    .find((r) => r.startsWith('id='))
    ?.split('=')[1];
  if (!raw) return null;
  const uid = decodeURIComponent(raw).trim();
  return uid && uid !== 'undefined' && uid !== 'null' ? uid : null;
}

function getBackend(): ReadCacheBackend | null {
  if (backend) return backend;
  if (typeof indexedDB === 'undefined') return null;
  backend = idbBackend();
  return backend;
}

/** Keep `answer` as the last good result of this read. Fire-and-forget. */
export async function rememberRead(queId: string, arg: unknown, answer: unknown): Promise<void> {
  try {
    if (!isCacheableQid(queId) || !isGoodAnswer(answer)) return;
    const uid = currentUid();
    const b = getBackend();
    if (!uid || !b) return;
    const json = JSON.stringify(answer);
    if (json.length > READ_CACHE_MAX_ENTRY_BYTES) return;

    const owner = await b.getOwner();
    if (owner !== uid) {
      await b.clear();
      await b.setOwner(uid);
    }
    const now = Date.now();
    await b.put({
      key: readCacheKey(uid, queId, arg),
      uid,
      queId,
      data: JSON.parse(json),
      savedAt: now,
      lastUsed: now,
      size: json.length
    });
    writesSinceSweep += 1;
    if (writesSinceSweep >= SWEEP_EVERY) {
      writesSinceSweep = 0;
      await sweep(b, now);
    }
  } catch (err) {
    console.warn('[readCache] remember failed', err);
  }
}

/** The last good answer of this read for the signed-in member, if young enough. */
export async function recallRead(
  queId: string,
  arg: unknown
): Promise<{ data: unknown; savedAt: number } | null> {
  try {
    if (!isCacheableQid(queId)) return null;
    const uid = currentUid();
    const b = getBackend();
    if (!uid || !b) return null;
    if ((await b.getOwner()) !== uid) return null;
    const row = await b.get(readCacheKey(uid, queId, arg));
    if (!row || row.uid !== uid) return null;
    const now = Date.now();
    if (!isFresh(row.savedAt, now)) return null;
    b.put({ ...row, lastUsed: now }).catch(() => {});
    return { data: row.data, savedAt: row.savedAt };
  } catch (err) {
    console.warn('[readCache] recall failed', err);
    return null;
  }
}

/** Forget everything — sign-out calls this before it leaves the page. */
export async function clearReadCache(): Promise<void> {
  forgetCopies();
  try {
    const b = getBackend();
    if (b) await b.clear();
  } catch (err) {
    console.warn('[readCache] clear failed', err);
  }
}

/** Drop what is too old, then least-recently-used until the cache fits its cap. */
async function sweep(b: ReadCacheBackend, now: number): Promise<void> {
  const rows = await b.all();
  const expired = rows.filter((r) => !isFresh(r.savedAt, now)).map((r) => r.key);
  const live = rows.filter((r) => isFresh(r.savedAt, now));
  const plan = planEviction(
    live.map((r) => ({ hash: r.key, size: r.size, lastUsed: r.lastUsed })),
    READ_CACHE_CAP_BYTES,
    0
  );
  const evict = plan.fits ? plan.evict : [];
  const drop = [...expired, ...evict];
  if (drop.length) await b.remove(drop);
}

// ── IndexedDB ───────────────────────────────────────────────────────────────

const DB_NAME = 'freemates-readcache';
const DB_VERSION = 1;

function idbBackend(): ReadCacheBackend {
  let dbp: Promise<IDBDatabase> | null = null;
  const open = () => {
    if (dbp) return dbp;
    dbp = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('entries')) db.createObjectStore('entries', { keyPath: 'key' });
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'k' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbp = null;
        reject(req.error);
      };
    });
    return dbp;
  };
  const run = async <T>(
    store: 'entries' | 'meta',
    mode: IDBTransactionMode,
    fn: (s: IDBObjectStore) => IDBRequest<T> | void
  ): Promise<T | undefined> => {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const req = fn(tx.objectStore(store));
      let result: T | undefined;
      if (req) req.onsuccess = () => (result = req.result);
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  };
  return {
    get: (key) => run<ReadCacheRow>('entries', 'readonly', (s) => s.get(key)),
    put: async (row) => {
      await run('entries', 'readwrite', (s) => {
        s.put(row);
      });
    },
    all: async () => (await run<ReadCacheRow[]>('entries', 'readonly', (s) => s.getAll())) ?? [],
    remove: async (keys) => {
      await run('entries', 'readwrite', (s) => {
        for (const k of keys) s.delete(k);
      });
    },
    clear: async () => {
      await run('entries', 'readwrite', (s) => {
        s.clear();
      });
      await run('meta', 'readwrite', (s) => {
        s.clear();
      });
    },
    getOwner: async () => {
      const row = await run<{ k: string; uid: string }>('meta', 'readonly', (s) => s.get('owner'));
      return row?.uid ?? null;
    },
    setOwner: async (uid) => {
      await run('meta', 'readwrite', (s) => {
        s.put({ k: 'owner', uid });
      });
    }
  };
}
