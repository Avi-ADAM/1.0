/**
 * The timer widget — what the Chrome extension (`extensions/chrome-timer`)
 * reads and clicks.
 *
 * GET  → { running, missions } for the signed-in member.
 * POST { action: 'start' | 'stop', missionId?, switch? } → the same state after the click.
 *
 * Authenticated by the member's own session cookie (`jwt`, `.1lev1.com`), which
 * the extension sends because it holds host permission for 1lev1.com — the
 * same session the site's own timer button uses, so there is no key to copy
 * and nothing a signed-out browser can do. Start and stop go through the
 * site's own `startTimer` / `stopTimer` with that cookie, as a click on the
 * site does: no admin token, no `via` (the member pressed it themself, so
 * there is no device to ask for a co-signature).
 *
 * POST requires `application/json`. A page on another site cannot send that
 * with the member's cookie without a CORS preflight, which this route never
 * answers; the `lax` cookie is not sent on such a cross-site POST either.
 */
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { sendToSer } from '$lib/send/sendToSer.js';
import { startTimer, stopTimer } from '$lib/func/timers.js';
import { missionRowsOf, planWidgetAction, widgetState, type WidgetAction } from '$lib/timers/widget';

const NO_STORE = { 'cache-control': 'no-store' };

async function loadRows(uid: string, fetch: typeof globalThis.fetch) {
  const res: any = await sendToSer({ id: uid }, '8getMissionsOnProgress', 0, 0, false, fetch);
  if (res?.errors?.length && !res?.data) throw new Error('read failed');
  return missionRowsOf(res);
}

function unauthorized() {
  return json({ error: 'signedOut', message: 'Sign in to 1lev1 in this browser.' }, { status: 401, headers: NO_STORE });
}

export const GET: RequestHandler = async ({ locals, fetch }) => {
  const uid = locals.uid ? String(locals.uid) : '';
  if (!uid) return unauthorized();
  try {
    const rows = await loadRows(uid, fetch);
    return json({ ...widgetState(rows), serverTime: new Date().toISOString() }, { headers: NO_STORE });
  } catch (e) {
    console.error('[timer-widget] GET', e);
    return json({ error: 'unavailable', message: 'Could not read your timers right now.' }, { status: 502, headers: NO_STORE });
  }
};

export const POST: RequestHandler = async ({ locals, fetch, request }) => {
  const uid = locals.uid ? String(locals.uid) : '';
  if (!uid) return unauthorized();
  if (!(request.headers.get('content-type') ?? '').toLowerCase().includes('application/json')) {
    return json({ error: 'badRequest', message: 'Send JSON.' }, { status: 415, headers: NO_STORE });
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'badRequest', message: 'Send JSON.' }, { status: 400, headers: NO_STORE });
  }
  const action = body?.action as WidgetAction;
  if (action !== 'start' && action !== 'stop') {
    return json({ error: 'badRequest', message: 'action must be start or stop.' }, { status: 400, headers: NO_STORE });
  }
  const missionId = body?.missionId != null ? String(body.missionId) : undefined;
  if (action === 'start' && !missionId) {
    return json({ error: 'badRequest', message: 'missionId is required to start.' }, { status: 400, headers: NO_STORE });
  }

  try {
    const rows = await loadRows(uid, fetch);
    const plan = planWidgetAction(rows, action, missionId, body?.switch === true);
    if (plan.kind === 'refuse') {
      return json({ error: plan.code, message: plan.message }, { status: plan.status, headers: NO_STORE });
    }

    const stop = async (row: any) => {
      const done = await stopTimer(row.attributes.activeTimer.data, fetch, false, String(row.attributes.project?.data?.id ?? ''), uid);
      if (!done) throw new Error('stop failed');
    };

    if (plan.kind === 'stop') await stop(plan.row);
    if (plan.kind === 'start') {
      if (plan.stopFirst) await stop(plan.stopFirst);
      const a = plan.row.attributes;
      const projectId = a.project?.data?.id;
      if (!projectId) {
        return json({ error: 'noProject', message: 'This mission has no rikma.' }, { status: 409, headers: NO_STORE });
      }
      const started = await startTimer(a.activeTimer, plan.row.id, uid, projectId, fetch, a.activeTimer?.data?.id || 0, false);
      if (!started) throw new Error('start failed');
    }

    const after = await loadRows(uid, fetch);
    return json(
      { ...widgetState(after), serverTime: new Date().toISOString() },
      { headers: NO_STORE }
    );
  } catch (e) {
    console.error('[timer-widget] POST', e);
    return json({ error: 'unavailable', message: 'The timer did not change. Try again.' }, { status: 502, headers: NO_STORE });
  }
};
