/**
 * Limits for the assistant's public doors — prepareSignup and the agent signup
 * screen (docs/done/PLAN_AI_SIGNUP_CONCIERGE.md §5.6, §13.5). Anyone can call them,
 * so each address gets a few tries an hour and the whole platform a daily
 * ceiling; neither ever calls a model, so this bounds rows, not spend.
 *
 * In-process, like the other limiters here: one API container today.
 */

import { RateLimiter, callerKey } from '$lib/server/translation/rateLimit';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const perAddress = new RateLimiter();
const platform = new RateLimiter({ maxKeys: 10 });

export const PREPARE_PER_HOUR = 5;
export const PREPARE_PER_DAY = 300;
export const SIGN_PER_HOUR = 10;

/** One prepared signup (a pending row). */
export function takePrepare(ip: string): { ok: boolean; retryAfterSeconds?: number } {
  const a = perAddress.take(`prepare:${callerKey(undefined, ip)}`, PREPARE_PER_HOUR, HOUR);
  if (!a.ok) return { ok: false, retryAfterSeconds: Math.ceil(a.retryAfterMs / 1000) };
  const d = platform.take('prepare:all', PREPARE_PER_DAY, DAY);
  if (!d.ok) return { ok: false, retryAfterSeconds: Math.ceil(d.retryAfterMs / 1000) };
  return { ok: true };
}

/** A signed-in member's agent preparing signups for others (§5.7): keyed on the account, not the address. */
export const PREPARE_FOR_PER_HOUR = 20;

export function takePrepareFor(userId: string): { ok: boolean; retryAfterSeconds?: number } {
  const a = perAddress.take(`prepareFor:${userId}`, PREPARE_FOR_PER_HOUR, HOUR);
  if (!a.ok) return { ok: false, retryAfterSeconds: Math.ceil(a.retryAfterMs / 1000) };
  const d = platform.take('prepare:all', PREPARE_PER_DAY, DAY);
  if (!d.ok) return { ok: false, retryAfterSeconds: Math.ceil(d.retryAfterMs / 1000) };
  return { ok: true };
}

/**
 * One living wish opened (docs/inprogress/PLAN_LIVING_WISH.md): a row, no model call. A member is
 * counted by account; without one, by address and under a daily ceiling.
 */
export const PLAN_PER_HOUR = 10;
export const GUEST_PLANS_PER_DAY = 300;

export function takePlanStart(userId: string | null | undefined, ip: string): { ok: boolean; retryAfterSeconds?: number } {
  const a = perAddress.take(`plan:${callerKey(userId || undefined, ip)}`, PLAN_PER_HOUR, HOUR);
  if (!a.ok) return { ok: false, retryAfterSeconds: Math.ceil(a.retryAfterMs / 1000) };
  if (userId) return { ok: true };
  const d = platform.take('plan:guests', GUEST_PLANS_PER_DAY, DAY);
  return d.ok ? { ok: true } : { ok: false, retryAfterSeconds: Math.ceil(d.retryAfterMs / 1000) };
}

/** One signature from the agent screen (a chezin row). */
export function takeSign(ip: string): { ok: boolean; retryAfterSeconds?: number } {
  const a = perAddress.take(`sign:${callerKey(undefined, ip)}`, SIGN_PER_HOUR, HOUR);
  return a.ok ? { ok: true } : { ok: false, retryAfterSeconds: Math.ceil(a.retryAfterMs / 1000) };
}

/*
 * A guest drafting their business on /join/supplier (docs/inprogress/PLAN_SUPPLIER_GROWTH.md SG1).
 * Unlike the doors above, this one spends two model calls, so the platform ceiling
 * bounds money, not rows: a few drafts an hour per address, a hard daily cap overall.
 */
export const GUEST_ANALYZE_PER_HOUR = 3;
export const GUEST_ANALYZE_PER_DAY = 100;

export function takeGuestAnalyze(ip: string): { ok: boolean; retryAfterSeconds?: number } {
  const a = perAddress.take(`guestAnalyze:${callerKey(undefined, ip)}`, GUEST_ANALYZE_PER_HOUR, HOUR);
  if (!a.ok) return { ok: false, retryAfterSeconds: Math.ceil(a.retryAfterMs / 1000) };
  const d = platform.take('guestAnalyze:all', GUEST_ANALYZE_PER_DAY, DAY);
  if (!d.ok) return { ok: false, retryAfterSeconds: Math.ceil(d.retryAfterMs / 1000) };
  return { ok: true };
}

/*
 * Lev's live breakdown of a wish while it is written (/api/concierge-extract).
 * Every pause in typing is a model run, so the per-visitor allowance has to fit
 * a person composing slowly; the daily ceiling on guests is what bounds spend.
 * Over it the composer still works - the wish is just not broken down live.
 */
export const EXTRACT_PER_MINUTE = { guest: 8, member: 20 };
export const EXTRACT_PER_HOUR = { guest: 60, member: 200 };
export const GUEST_EXTRACT_PER_DAY = 1500;

export function takeExtract(userId: string | undefined, ip: string): { ok: boolean; retryAfterSeconds?: number } {
  const who = userId ? 'member' : 'guest';
  const key = callerKey(userId, ip);
  const steps: [RateLimiter, string, number, number][] = [
    [perAddress, `extractMin:${key}`, EXTRACT_PER_MINUTE[who], 60_000],
    [perAddress, `extractHour:${key}`, EXTRACT_PER_HOUR[who], HOUR]
  ];
  if (!userId) steps.push([platform, 'extract:guests', GUEST_EXTRACT_PER_DAY, DAY]);
  for (const [limiter, k, limit, window] of steps) {
    const v = limiter.take(k, limit, window);
    if (!v.ok) return { ok: false, retryAfterSeconds: Math.ceil(v.retryAfterMs / 1000) };
  }
  return { ok: true };
}
