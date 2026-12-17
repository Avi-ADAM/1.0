/** The own-key store bound to the site's service account, for routes and loaders. */
import { strapiClient } from '$lib/server/actions/index.js';
import { adminToken } from '$lib/server/adminToken';
import { json } from '@sveltejs/kit';
import { translatorFor } from '$lib/translations';
import type { OwnKeyAccess } from './access';
import { ownKeysEnabled } from './crypto';
import { loadOwnKey, ownKeyStatus, type OwnKeyStatus, type Run } from './store';

/** No role is granted the `ai-key` collection, so it is always the service token. */
export const ownKeyRun: Run = (qid, vars) => strapiClient.execute(qid, vars, adminToken());

/** The signed-in member's key for this turn; undefined = none. Throws `OwnKeyError` when it cannot tell. */
export const ownKeyOf = (userId: string): Promise<OwnKeyAccess | undefined> => loadOwnKey(ownKeyRun, userId);

/** For a page or the chat's label. `known: false` = the store did not answer. */
export async function ownKeyView(
  userId: string | null | undefined
): Promise<{ enabled: boolean; known: boolean; key: OwnKeyStatus | null }> {
  if (!userId || !ownKeysEnabled()) return { enabled: false, known: true, key: null };
  try {
    return { enabled: true, known: true, key: await ownKeyStatus(ownKeyRun, userId) };
  } catch {
    return { enabled: true, known: false, key: null };
  }
}

/**
 * The older chat endpoints (`/api/bot`, `/api/mastra`, `/api/mastra-v2`) run on
 * the platform's models only. No screen calls them, but they still answer, so a
 * member who has a key — or may have one — is turned away instead. Null = go on.
 */
export async function refuseOwnKeyMember(userId: string | null | undefined, lang: string): Promise<Response | null> {
  if (!userId || !ownKeysEnabled()) return null;
  const { known, key } = await ownKeyView(userId);
  if (known && !key) return null;
  return json({ error: (await translatorFor(lang))('bot.ownKey.legacyDoor') }, { status: 409 });
}
