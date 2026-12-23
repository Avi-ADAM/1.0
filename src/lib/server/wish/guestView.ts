/**
 * Which wishes a guest may open (docs/inprogress/PLAN_CONCIERGE.md, "דף המשאלה לאורחים").
 *
 * "Open to the community" used to be promised as "every registered member", so
 * opening the page to the web is not ours to do for a wish published under those
 * words. `Ratson.guestView` is its owner's own yes: the composer sends it with a
 * wish published under the wording that says so, and the owner turns it on or off
 * at any time on /concierge/[id] (`setWishGuestView`). Null, false, or a field we
 * could not read all mean members only.
 *
 * One rule for every place a guest meets a wish — its page, its share card, the
 * public map and the sitemap — or the switch would say "closed" while one of them
 * still showed it.
 *
 * The field is read and written on its own, never inside qid 105 or 220: it exists
 * only once 1.0b is deployed, and a field the backend does not know fails the whole
 * query it is in.
 */

import { sendToSer } from '$lib/send/sendToSer.js';

type Strapi = { execute: (qid: string, vars: any, jwt: string, fetch: any) => Promise<any> };
type Ctx = { jwt: string; fetch: any };

/** A draft is not a wish yet, and a cancelled or expired one is no longer anyone's to answer. */
const SHOWN_STATUSES = new Set(['open', 'matching', 'negotiating', 'fulfilled']);

type WishRow = { guestView?: unknown; access_mode?: unknown; status_ratson?: unknown } | null | undefined;

export function openToGuests(a: WishRow): boolean {
  return a?.guestView === true && a.access_mode === 'free_threshold' && SHOWN_STATUSES.has(String(a.status_ratson));
}

/** May someone without an account open this wish? Any failure is a no. */
export async function guestMayOpenWish(id: string, fetch: typeof globalThis.fetch): Promise<boolean> {
  try {
    const res: any = await sendToSer({ id }, 'wishGuestView', 0, 0, true, fetch);
    return openToGuests(res?.data?.ratson?.data?.attributes);
  } catch (e) {
    console.warn('[wish guestView] could not be read (members only):', e);
    return false;
  }
}

/** The joinable wishes a guest may see on the public map; none when it cannot be read. */
export async function guestOpenWishIds(fetch: typeof globalThis.fetch): Promise<Set<string>> {
  try {
    const res: any = await sendToSer({}, 'guestOpenWishes', 0, 0, true, fetch);
    return new Set((res?.data?.ratsons?.data ?? []).map((r: any) => String(r.id)));
  } catch (e) {
    console.warn('[wish guestView] the open list could not be read (none shown):', e);
    return new Set();
  }
}

/** Write the owner's choice. Throws when it did not happen; the caller has checked the owner. */
export async function writeGuestView(strapi: Strapi, context: Ctx, ratsonId: string, open: boolean): Promise<void> {
  const res = await strapi.execute('setRatsonGuestView', { id: String(ratsonId), open }, context.jwt, context.fetch);
  if (!res || res.errors) {
    throw new Error(`Could not change who may open the wish: ${JSON.stringify(res?.errors ?? 'no answer')}`);
  }
}
