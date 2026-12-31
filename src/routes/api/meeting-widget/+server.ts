/**
 * The meeting widget — the availability switch and the meetings the Chrome
 * extension (`extensions/chrome-timer`) shows beside the timer.
 *
 * GET  → { availability, meetings, newUrl } for the signed-in member.
 * POST { action: 'on' | 'off' | 'extend', durationMinutes? } → the same state after the click.
 *
 * Authenticated exactly like `/api/timer-widget`: the member's own session
 * cookie, JSON only, no admin token. The member is always the one in the
 * session; the body names nobody. The switch itself is the site's own
 * `toggleOnline`, so the other participants hear about it as they do from a
 * click on the site.
 */
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { sendToSer } from '$lib/send/sendToSer.js';
import { RateLimiter } from '$lib/server/translation/rateLimit';
import { meetingWidgetState, myMeetingRows, planMeetingAction, type MeetingWidgetAction, type ToggleParams } from '$lib/meetings/widget';

const NO_STORE = { 'cache-control': 'no-store' };
const ACTIONS: readonly MeetingWidgetAction[] = ['on', 'off', 'extend'];

/**
 * Every switch tells the other participants, and the call this route makes is
 * the server's own, which `/api/action` does not count. So it is counted here.
 */
const CLICKS_PER_MINUTE = 20;
const clicks = new RateLimiter();

const refuse = (status: number, error: string, message: string) => json({ error, message }, { status, headers: NO_STORE });
const unauthorized = () => refuse(401, 'signedOut', 'Sign in to 1lev1 in this browser.');

async function loadRows(uid: string, fetch: typeof globalThis.fetch) {
  const res: any = await sendToSer({ id: uid }, '23myUserMeeting', 0, 0, false, fetch);
  if (!res?.data?.pgishausers) throw new Error('read failed');
  return myMeetingRows(res);
}

async function toggle(params: ToggleParams, fetch: typeof globalThis.fetch) {
  const res = await fetch('/api/action', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ actionKey: 'toggleOnline', params })
  });
  const out = await res.json().catch(() => null);
  if (!res.ok || !out?.success) throw new Error(`toggleOnline failed (${res.status})`);
}

export const GET: RequestHandler = async ({ locals, fetch }) => {
  const uid = locals.uid ? String(locals.uid) : '';
  if (!uid) return unauthorized();
  try {
    return json(meetingWidgetState(await loadRows(uid, fetch), uid, locals.lang), { headers: NO_STORE });
  } catch (e) {
    console.error('[meeting-widget] GET', e);
    return refuse(502, 'unavailable', 'Could not read your meetings right now.');
  }
};

export const POST: RequestHandler = async ({ locals, fetch, request }) => {
  const uid = locals.uid ? String(locals.uid) : '';
  if (!uid) return unauthorized();
  if (!(request.headers.get('content-type') ?? '').toLowerCase().includes('application/json')) {
    return refuse(415, 'badRequest', 'Send JSON.');
  }
  const body: any = await request.json().catch(() => null);
  const action = body?.action as MeetingWidgetAction;
  if (!ACTIONS.includes(action)) return refuse(400, 'badRequest', 'action must be on, off or extend.');
  const minutes = body.durationMinutes;
  if (minutes !== undefined && !(typeof minutes === 'number' && Number.isFinite(minutes) && minutes > 0)) {
    return refuse(400, 'badRequest', 'durationMinutes must be a positive number.');
  }
  if (!clicks.take(uid, CLICKS_PER_MINUTE, 60_000).ok) return refuse(429, 'tooMany', 'Too many changes in a minute. Wait a little.');

  try {
    const rows = await loadRows(uid, fetch);
    if (action === 'on' && rows.length === 0) return refuse(409, 'noMeetings', 'You are in no meeting yet.');
    for (const params of planMeetingAction(rows, action, minutes)) await toggle(params, fetch);
    return json(meetingWidgetState(await loadRows(uid, fetch), uid, locals.lang), { headers: NO_STORE });
  } catch (e) {
    console.error('[meeting-widget] POST', e);
    return refuse(502, 'unavailable', 'Your availability did not change. Try again.');
  }
};
