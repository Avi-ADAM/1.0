import { json } from '@sveltejs/kit';
import { sendToSer } from '$lib/send/sendToSer.js';

/**
 * GET /api/value-notice — has the caller already said "I understood, don't
 * show this again" on the value-is-not-a-wage notice (ValueNotice.svelte)?
 *
 * The identity is the signed session's (`locals.uid`), never a value from the
 * client. A guest, or a read that fails (the `valueNoticeSeen` field not yet
 * deployed, a slow backend), answers `seen: false` — the safe side is to keep
 * explaining what the amounts mean.
 */
export async function GET({ locals, fetch }) {
	const uid = locals.uid;
	if (!uid) return json({ seen: false, loggedIn: false });
	try {
		const res = await sendToSer({ uid: String(uid) }, 'valueNoticeSeenFor', 0, 0, true, fetch);
		const attrs = res?.data?.usersPermissionsUser?.data?.attributes;
		return json({ seen: attrs?.valueNoticeSeen === true, loggedIn: true });
	} catch {
		return json({ seen: false, loggedIn: true });
	}
}
