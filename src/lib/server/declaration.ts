/**
 * Keeping, and reading back, who confirmed the personal declaration.
 *
 * Three fields on the user hold it: `declarationVersion` (which wording),
 * `declarationAt` (when) and `declarationLang` (in which language it was read).
 * They live in Strapi (1.0b) and may be deployed after this code, so:
 *
 *   - a write that is refused never costs the person their account: it is
 *     logged with everything needed to fill the field in later;
 *   - a read that is refused is `unknown`, which nobody is asked about. Only a
 *     row that was read and does not hold today's version is `missing`.
 */
import type { Cookies } from '@sveltejs/kit';
import { sendToSer } from '$lib/send/sendToSer.js';
import { DECLARATION_VERSION } from '$lib/declaration/version.js';
import { signupCookieOptions } from '$lib/server/signupCookies.js';
import { log } from '$lib/server/log.js';

export type DeclarationStatus = 'confirmed' | 'missing' | 'unknown';

/** `<version>.<uid>`: nothing more to ask this account in this browser for now. */
export const DECLARATION_COOKIE = 'declaration';
const DAY = 60 * 60 * 24;

/** Writes the confirmation. False when it could not be stored. */
export async function recordDeclaration(
  { uid, lang }: { uid: string; lang: string },
  fetchFn: typeof fetch,
  now = new Date()
): Promise<boolean> {
  const row = { uid, version: DECLARATION_VERSION, at: now.toISOString(), lang };
  const res: any = await sendToSer(row, 'declarationConfirm', 0, 0, true, fetchFn).catch(() => null);
  const stored = !!res?.data?.updateUsersPermissionsUser?.data?.id;
  const line = { uid, declarationVersion: row.version, at: row.at, lang, stored };
  if (stored) log.info('declaration confirmed', line);
  else log.warn('declaration confirmed, not stored', line);
  return stored;
}

/** While the fields are not deployed, one refused read a while is enough. */
const PAUSE_MS = 10 * 60 * 1000;
let pausedUntil = 0;

export async function declarationStatus(uid: string, fetchFn: typeof fetch): Promise<DeclarationStatus> {
  if (Date.now() < pausedUntil) return 'unknown';
  const res: any = await sendToSer({ uid }, 'declarationFor', 0, 0, true, fetchFn).catch(() => null);
  const attributes = res?.data?.usersPermissionsUser?.data?.attributes;
  if (!attributes || !('declarationVersion' in attributes)) {
    pausedUntil = Date.now() + PAUSE_MS;
    return 'unknown';
  }
  return attributes.declarationVersion === DECLARATION_VERSION ? 'confirmed' : 'missing';
}

/** For tests: forget the pause. */
export const resetDeclarationPause = () => {
  pausedUntil = 0;
};

const cookieValue = (uid: string) => `${DECLARATION_VERSION}.${uid}`;

/** `settled`: confirmed and stored. Otherwise they are asked again in a day. */
export function settleDeclaration(cookies: Cookies, url: URL, uid: string, settled: boolean) {
  cookies.set(DECLARATION_COOKIE, cookieValue(uid), {
    ...signupCookieOptions(url),
    httpOnly: true,
    maxAge: settled ? DAY * 365 : DAY
  });
}

/**
 * Whether to stop a signed-in member at `/declaration` on the way in.
 *
 * Asked at most once a day per browser, and only on a definite answer.
 */
export async function needsDeclaration(
  { uid, cookies, url }: { uid: string; cookies: Cookies; url: URL },
  fetchFn: typeof fetch
): Promise<boolean> {
  if (cookies.get(DECLARATION_COOKIE) === cookieValue(uid)) return false;
  const status = await declarationStatus(uid, fetchFn);
  if (status === 'confirmed') settleDeclaration(cookies, url, uid, true);
  return status === 'missing';
}
