// Who may read or push a space on the relay. The relay used to ask only that
// *a* `jwt` cookie was present, and plaintext events are readable by whoever
// pulls them — so any made-up cookie read any rikma's signed log. The rule is
// now the one every rikma room uses: the verified user (`locals.uid`, from the
// signed token) must be a member of the rikma the space belongs to.
//
// Event signatures stay what they were — proof of who wrote an event. They
// never said anything about who may read one.

import { isRikmaMember } from '$lib/server/p2p/membership.js';

type FetchLike = (input: any, init?: any) => Promise<Response>;
type Lookup = (fetch: FetchLike, projectId: string, uid: string) => Promise<boolean>;

const SPACE_OF_RIKMA = /^(?:project|vault):(\d{1,12})$/;

/** The rikma a space belongs to; null for a space no rikma owns. */
export function rikmaOfSpace(spaceId: string): string | null {
  return SPACE_OF_RIKMA.exec(spaceId)?.[1] ?? null;
}

/**
 * How long a "yes" is reused. Replicas poll, and each poll must not be a
 * Strapi query; a member who leaves loses the relay within this window.
 * A "no" is never kept, so someone who just joined is not locked out.
 */
export const MEMBER_TTL_MS = 60_000;
const MAX_CACHED = 5000;
const yesUntil = new Map<string, number>();

/** Test hook. */
export function _resetRelayAccess() {
  yesUntil.clear();
}

export type RelayDenial = { status: 401 | 403 | 503; message: string };

/** Null when the caller may use the space, else how to refuse. */
export async function relayDenial(
  spaceId: string,
  uid: string | number | false | null | undefined,
  fetch: FetchLike,
  lookup: Lookup = isRikmaMember,
  now = Date.now()
): Promise<RelayDenial | null> {
  if (!uid) return { status: 401, message: 'Unauthorized' };
  const projectId = rikmaOfSpace(spaceId);
  // No client opens any other kind of space; one that appears later has to
  // say here who its members are before the relay will carry it.
  if (!projectId) return { status: 403, message: 'not_a_rikma_space' };

  const key = `${projectId}|${uid}`;
  const until = yesUntil.get(key);
  if (until !== undefined && until > now) return null;
  yesUntil.delete(key);

  let member: boolean;
  try {
    member = await lookup(fetch, projectId, String(uid));
  } catch (e) {
    console.error('[relay] membership lookup failed', spaceId, (e as Error)?.message);
    return { status: 503, message: 'membership_unavailable' };
  }
  if (!member) return { status: 403, message: 'members_only' };

  if (yesUntil.size >= MAX_CACHED) yesUntil.delete(yesUntil.keys().next().value as string);
  yesUntil.set(key, now + MEMBER_TTL_MS);
  return null;
}
