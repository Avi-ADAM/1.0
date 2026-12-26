/**
 * Keeping, and reading back, who added the worldwide agreement to their
 * declaration ($lib/declaration/worldwide.js), and who already signed it on
 * agreement.1lev1.com.
 *
 * Joined here: three fields on the user, `worldwideVersion`, `worldwideAt`,
 * `worldwideLang`. Signed there: a `chezin` row tied to the account, read as it
 * is and never copied, so what is kept is what they really signed.
 *
 * The fields live in Strapi (1.0b) and may be deployed after this code. Until
 * then the checkbox is not shown at all: a choice that cannot be kept is not
 * offered. It appears by itself within a minute of the fields being there.
 * `WORLDWIDE_AGREEMENT=off` takes it away.
 */
import { env } from '$env/dynamic/private';
import type { Cookies } from '@sveltejs/kit';
import { sendToSer } from '$lib/send/sendToSer.js';
import { WORLDWIDE_VERSION } from '$lib/declaration/worldwide.js';
import { signupCookieOptions } from '$lib/server/signupCookies.js';
import { log } from '$lib/server/log.js';

/**
 * What the scroll shows about it: `signed` (theirs already, `here` when it was
 * added to the declaration and not on the agreement site), `offer` (the empty
 * checkbox), or null (nothing).
 */
export type Worldwide = { state: 'signed'; at: string | null; here: boolean } | { state: 'offer' } | null;

const ask = async (vars: object, qid: string, fetchFn: typeof fetch): Promise<any> => {
  try {
    return await sendToSer(vars, qid, 0, 0, true, fetchFn);
  } catch {
    return null;
  }
};

const off = () => env.WORLDWIDE_AGREEMENT === 'off';

/** Once the fields were read they stay; while they are refused, one read a minute. */
const PAUSE_MS = 60 * 1000;
let ready = false;
let pausedUntil = 0;

/** Whether a choice can be kept, for a visitor who has no account to read yet. */
export async function canKeepWorldwide(fetchFn: typeof fetch): Promise<boolean> {
  if (off()) return false;
  if (ready) return true;
  if (Date.now() < pausedUntil) return false;
  const res = await ask({}, 'worldwideReady', fetchFn);
  ready = Array.isArray(res?.data?.usersPermissionsUsers?.data) && !res.errors?.length;
  if (!ready) pausedUntil = Date.now() + PAUSE_MS;
  return ready;
}

/** For tests: forget what was learned about the fields. */
export const resetWorldwideReady = () => {
  ready = false;
  pausedUntil = 0;
};

/** Writes the choice. False when it could not be stored. */
export async function recordWorldwide(
  { uid, lang }: { uid: string; lang: string },
  fetchFn: typeof fetch,
  now = new Date()
): Promise<boolean> {
  const row = { uid, version: WORLDWIDE_VERSION, at: now.toISOString(), lang };
  const res = await ask(row, 'worldwideJoin', fetchFn);
  const stored = !!res?.data?.updateUsersPermissionsUser?.data?.id;
  const line = { uid, worldwideVersion: row.version, at: row.at, lang, stored };
  if (stored) log.info('worldwide agreement joined', line);
  else log.warn('worldwide agreement joined, not stored', line);
  return stored;
}

/** What a member sees when the declaration is shown to them (`/declaration`). */
export async function worldwideOf(uid: string, fetchFn: typeof fetch): Promise<Worldwide> {
  const [there, here] = await Promise.all([
    ask({ uid }, 'worldwideSignature', fetchFn),
    off() ? null : ask({ uid }, 'worldwideFor', fetchFn)
  ]);
  const signature = there?.data?.usersPermissionsUser?.data?.attributes?.chezin?.data?.attributes;
  if (signature?.fullAgreement === true) return { state: 'signed', at: signature.createdAt ?? null, here: false };
  const own = here?.data?.usersPermissionsUser?.data?.attributes;
  if (own?.worldwideVersion) return { state: 'signed', at: own.worldwideAt ?? null, here: true };
  return own && 'worldwideVersion' in own ? { state: 'offer' } : null;
}

/**
 * What the mail screen says about it, after the account opened:
 *   both     signed on the agreement site, and tied to this account
 *   saved    joined here, and kept
 *   failed   joined here, and could not be kept
 *   skipped  was asked and did not join: not asked again
 *   none     was not asked
 */
export const WORLDWIDE_COOKIE = 'worldwide';
const OUTCOMES = ['both', 'saved', 'failed', 'skipped', 'none'] as const;
export type WorldwideOutcome = (typeof OUTCOMES)[number];

export function setWorldwideOutcome(cookies: Cookies, url: URL, outcome: WorldwideOutcome) {
  cookies.set(WORLDWIDE_COOKIE, outcome, { ...signupCookieOptions(url), httpOnly: true, maxAge: 60 * 60 * 24 });
}

export function worldwideOutcomeOf(cookies: Pick<Cookies, 'get'>): WorldwideOutcome {
  const value = cookies.get(WORLDWIDE_COOKIE) as WorldwideOutcome;
  return OUTCOMES.includes(value) ? value : 'none';
}
