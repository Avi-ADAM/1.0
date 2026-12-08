/**
 * Who came into a meeting through a guest link (magik-meetings).
 *
 * A guest has no account and no participant row, so nothing upstream knew they
 * were there: the host could not see who had opened the link, and whatever the
 * page showed was gone on the next reload. `Pgisha.guests` is the record — a
 * small JSON list, one entry per guest session, written only by
 * `/api/guest/presence` after it verified the guest's signed invitation.
 *
 * Only what the host needs: the name the guest typed, when they first came in,
 * when they were last seen. Never the invited address — the token does not
 * carry it any more (`guestInvite.ts`, v2).
 */

export interface MeetingGuest {
  /** The guest's session id (a random UUID minted when they joined). */
  sid: string;
  name: string;
  joinedAt: string;
  lastSeenAt: string;
}

/** Enough for any real meeting; past it the oldest drop off. */
export const MAX_GUESTS = 50;
const MAX_NAME = 50;

/** Read a stored `guests` value defensively — it is JSON anyone with admin could edit. */
export function parseGuests(value: unknown): MeetingGuest[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((g) => g && typeof g.sid === 'string' && typeof g.name === 'string')
    .map((g) => ({
      sid: g.sid,
      name: g.name,
      joinedAt: String(g.joinedAt ?? ''),
      lastSeenAt: String(g.lastSeenAt ?? g.joinedAt ?? '')
    }));
}

/**
 * Note one visit. A session seen before only moves its `lastSeenAt` (and takes
 * a corrected name); a new one is appended. `isNew` is what decides whether the
 * meeting is told — a guest reloading the page is not news.
 */
export function recordGuestVisit(
  stored: unknown,
  visit: { sid: string; name: string },
  now: Date = new Date()
): { guests: MeetingGuest[]; isNew: boolean; guest: MeetingGuest } {
  const at = now.toISOString();
  const name = visit.name.trim().slice(0, MAX_NAME) || 'Guest';
  const guests = parseGuests(stored);
  const i = guests.findIndex((g) => g.sid === visit.sid);

  if (i >= 0) {
    const guest = { ...guests[i], name, lastSeenAt: at };
    guests[i] = guest;
    return { guests, isNew: false, guest };
  }

  const guest = { sid: visit.sid, name, joinedAt: at, lastSeenAt: at };
  return { guests: [...guests, guest].slice(-MAX_GUESTS), isNew: true, guest };
}
