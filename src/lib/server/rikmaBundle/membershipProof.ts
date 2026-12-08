/**
 * A rikma bundle as proof of membership (G3) — for the one moment Strapi
 * cannot be asked: the P2P room ticket while it is down. The bundle must be
 * signed by this server's own key, be for this rikma, be at most
 * `BUNDLE_TICKET_MAX_AGE_MS` old, and list the signed-in member. A member
 * removed from the rikma loses this way in within that window — the same kind
 * of grace the room ticket itself already has (an hour).
 */

import { BUNDLE_TICKET_MAX_AGE_MS, verifyRikmaBundle, type BundleKeyring } from '$lib/offline/bundle/rikmaBundle';

export async function memberByBundle(
  bundle: unknown,
  keyring: BundleKeyring,
  projectId: string,
  uid: string,
  now = Date.now()
): Promise<boolean> {
  const v = await verifyRikmaBundle(bundle, keyring, { projectId, now });
  if (v.ok !== true) return false;
  if (now - v.bundle.issuedAt > BUNDLE_TICKET_MAX_AGE_MS) return false;
  return v.bundle.body.members.some((m) => String(m.id) === String(uid));
}
