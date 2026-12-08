/**
 * The device read cache — the pure half (PLAN_DISTRIBUTED_EXECUTION, G1).
 *
 * Every read a member's browser makes through /api/send leaves its last good
 * answer on the device. When the server does not answer (the network dropped,
 * the API is down, Strapi is down behind it), the page gets that answer back
 * instead of an error, and the banner says from when it is. It is the first
 * rung of "the data lives with the members too": no peer, no signature, just
 * the member's own device remembering what it was already shown.
 *
 * What this file decides, apart from IndexedDB so it is tested on its own:
 * which qids may be kept, under which key, what counts as an answer worth
 * keeping, and which failures are answered from the cache.
 */

import { READ_QIDS } from './readQids.generated.js';

/** An answer older than this is not served: a month-old screen misleads more than an error. */
export const READ_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

/** Bytes of JSON the cache may hold on a device; least-recently-used goes first. */
export const READ_CACHE_CAP_BYTES = 20 * 1024 * 1024;

/** One answer bigger than this is not kept at all (a full export, a huge list). */
export const READ_CACHE_MAX_ENTRY_BYTES = 2 * 1024 * 1024;

const READ = new Set<string>(READ_QIDS);

/** May this qid's answer be kept on the device? Reads only — see deriveReadQids. */
export function isCacheableQid(queId: unknown): boolean {
  return typeof queId === 'string' && READ.has(queId);
}

/** JSON with sorted object keys, so `{a,b}` and `{b,a}` are one entry. */
export function stableStringify(value: unknown): string {
  if (value === undefined) return 'null';
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return '[' + value.map(stableStringify).join(',') + ']';
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + stableStringify(obj[k])).join(',') + '}';
}

/**
 * The entry's key. The member's id is part of it: `$idL` qids answer "me", so
 * one device shared by two members must never hand one the other's answer.
 */
export function readCacheKey(uid: string, queId: string, arg: unknown): string {
  return `${uid}|${queId}|${stableStringify(arg ?? {})}`;
}

/** A GraphQL answer worth keeping: data, and no errors beside it. */
export function isGoodAnswer(answer: unknown): boolean {
  if (!answer || typeof answer !== 'object') return false;
  const a = answer as Record<string, unknown>;
  if (a.error) return false;
  if (Array.isArray(a.errors) && a.errors.length > 0) return false;
  return a.data !== undefined && a.data !== null;
}

/**
 * Is this failure one the cache answers? The server not being there — a
 * thrown fetch, or a 5xx from the proxy (502/503/504 from nginx, 500 when
 * Strapi is gone). Never a 4xx: a 401 is a session that ended, a 403 an access
 * that was taken away, and showing yesterday's data over either is wrong.
 */
export function servesFromCache(failure: { threw?: boolean; status?: number }): boolean {
  if (failure.threw) return true;
  const s = failure.status ?? 0;
  return s === 0 || (s >= 500 && s <= 599);
}

/** Is an entry saved at `savedAt` still young enough to show? */
export function isFresh(savedAt: number, now: number, ttl = READ_CACHE_TTL_MS): boolean {
  return Number.isFinite(savedAt) && now - savedAt <= ttl && savedAt <= now + 60_000;
}
