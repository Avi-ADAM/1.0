/**
 * A guest came into a meeting (magik-meetings, on joining and on each load of
 * the meeting page). Record it on the meeting and, the first time, tell the
 * meeting's registered participants.
 *
 * Same two proofs as `/api/guest/message`, for the same reasons:
 *
 *   1. `x-meetings-secret` — the call came from the meetings server.
 *   2. The guest's signed invitation, re-verified here. It names the meeting;
 *      the body cannot point the record at another one.
 *
 * The record (`Pgisha.guests`, see `$lib/server/meetingGuests.ts`) holds a
 * display name and two times — nothing a host could not already see in the
 * chat. Best-effort on the caller's side: a failure here never stops a guest
 * from getting into the meeting.
 */

import { json, error } from '@sveltejs/kit';
import { StrapiClient } from '$lib/server/actions/StrapiClient.js';
import { NotificationOrchestrator } from '$lib/server/notifications/NotificationOrchestrator.js';
import { isMeetingsRequest } from '$lib/server/meetingsProxy.js';
import { verifyInviteToken } from '$lib/server/guestInvite.js';
import { recordGuestVisit } from '$lib/server/meetingGuests.js';
import { env } from '$env/dynamic/private';
import { STRAPI_URL } from '$lib/server/strapiUrl.js';

const STRAPI_ENDPOINT = STRAPI_URL + '/graphql';
const ADMIN_TOKEN = String(env.ADMINMONTHER ?? '')
	.replace(/\s+/g, '')
	.replace(/^ADMINMONTHER=/, '');

/** A session id is a UUID minted by the meetings app; anything else is refused. */
const SID_RE = /^[A-Za-z0-9-]{8,64}$/;

/** @type {StrapiClient | null} */
let strapiClient = null;
/** @type {NotificationOrchestrator | null} */
let orchestrator = null;

function services() {
	if (!strapiClient) {
		strapiClient = new StrapiClient(STRAPI_ENDPOINT, ADMIN_TOKEN);
		orchestrator = new NotificationOrchestrator(strapiClient);
	}
	return {
		strapi: /** @type {StrapiClient} */ (strapiClient),
		notifier: /** @type {NotificationOrchestrator} */ (orchestrator)
	};
}

export async function POST({ request, fetch }) {
	if (!isMeetingsRequest(request)) {
		throw error(401, 'Unauthorized');
	}

	let body;
	try {
		body = await request.json();
	} catch {
		throw error(400, 'Invalid JSON body');
	}

	const verified = verifyInviteToken(body?.inviteToken);
	if (!verified.valid || !verified.payload) {
		throw error(403, 'Invalid or expired guest invitation');
	}
	const meetingId = String(verified.payload.meetingId);

	const sid = typeof body?.sessionId === 'string' ? body.sessionId : '';
	if (!SID_RE.test(sid)) throw error(400, 'sessionId is required');
	const displayName = typeof body?.displayName === 'string' ? body.displayName : '';

	const { strapi, notifier } = services();

	let meeting;
	try {
		const res = await strapi.execute('59GetMeetingDetails', { id: meetingId }, ADMIN_TOKEN, fetch);
		meeting = res?.data?.pgisha?.data;
	} catch (e) {
		console.error('[guest/presence] meeting lookup failed:', e);
		throw error(502, 'Could not read the meeting');
	}
	if (!meeting) throw error(404, 'Meeting not found');

	// Read and write the record on their own, so a Strapi that does not have
	// the field yet costs the host the list and nothing else.
	let stored = null;
	try {
		const res = await strapi.execute('491meetingGuests', { id: meetingId }, ADMIN_TOKEN, fetch);
		stored = res?.data?.pgisha?.data?.attributes?.guests ?? null;
	} catch (e) {
		console.error('[guest/presence] reading the guest list failed:', e);
	}

	const { guests, isNew, guest } = recordGuestVisit(stored, { sid, name: displayName });

	try {
		const saved = await strapi.execute(
			'492setMeetingGuests',
			{ id: meetingId, guests },
			ADMIN_TOKEN,
			fetch
		);
		if (saved?.errors) console.error('[guest/presence] saving the guest list failed:', saved.errors);
	} catch (e) {
		console.error('[guest/presence] saving the guest list failed:', e);
	}

	if (isNew) {
		const participantIds = (meeting.attributes?.pgishausers?.data ?? [])
			.map((/** @type {any} */ p) => p.attributes?.users_permissions_user?.data?.id)
			.filter((/** @type {any} */ id) => id != null)
			.map(String);
		const name = meeting.attributes?.name ?? '';

		try {
			await notifier.notify(
				{
					recipients: { type: 'specificUsers', config: { userIdsParam: 'participants' } },
					templates: {
						title: {
							he: 'כניסת אורח לפגישה',
							en: 'A guest joined your meeting',
							ar: 'انضم ضيف إلى اجتماعك',
							ru: 'Гость присоединился к встрече',
							es: 'Un invitado entró a tu reunión',
							fr: 'Un invité a rejoint votre réunion',
							zh: '有访客加入了你的会议',
							hi: 'एक अतिथि आपकी मीटिंग में शामिल हुए',
							ja: 'ゲストがミーティングに参加しました'
						},
						body: {
							he: `כניסה כאורח לפגישה "${name}": ${guest.name}`,
							en: `${guest.name} joined "${name}" as a guest`,
							ar: `${guest.name} انضم إلى "${name}" كضيف`,
							ru: `${guest.name} присоединился к «${name}» как гость`,
							es: `${guest.name} entró a "${name}" como invitado`,
							fr: `${guest.name} a rejoint « ${name} » en tant qu’invité`,
							zh: `${guest.name} 以访客身份加入了“${name}”`,
							hi: `${guest.name} अतिथि के रूप में "${name}" में शामिल हुए`,
							ja: `${guest.name}さんが、ゲストとして「${name}」に参加しました`
						}
					},
					// Someone is waiting in their meeting; nothing needs an answer.
					intent: 'outcome',
					metadata: {
						priority: 'normal',
						// magik-meetings' meeting page already handles this type.
						type: 'guestJoined',
						url: '/meeting/' + meetingId,
						meetingId,
						guestName: guest.name,
						sessionId: sid,
						joinedAt: guest.joinedAt
					}
				},
				{ participants: participantIds, meetingId },
				{ success: true, data: { guest } },
				// No acting user, as in /api/guest/message.
				{ userId: '', jwt: ADMIN_TOKEN, lang: 'he', fetch }
			);
		} catch (e) {
			console.error('[guest/presence] notification failed:', e);
		}
	}

	return json({ success: true, isNew });
}
