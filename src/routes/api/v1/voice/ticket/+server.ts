import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { isRikmaMember, hidesPresence } from '$lib/server/p2p/membership.js';
import { mintTicket, p2pTicketSecret } from '$lib/server/p2p/ticket.js';
import { voiceIceServers } from '$lib/server/p2p/turn.js';

/**
 * POST /api/v1/voice/ticket — a seat in the rikma's kitchen, where members
 * talk (docs/inprogress/PLAN_RIKMA_VOICE.md).
 *
 * Body `{ projectId }`. The presence ticket's check and claim, asked for again
 * each time someone sits down: a page left open for days would otherwise let a
 * member who has since left the rikma listen in. With it come the ICE servers,
 * which may carry expiring relay credentials, so they are handed out only here.
 *
 * A member who switched presence off gets `{ hidden: true }` and no ticket:
 * everyone in the kitchen is seen, and they chose not to be.
 *
 * 404 when no ticket secret is configured — the page shows nothing.
 * JSON only: this reads the session cookie, and a cross-site form can send
 * `text/plain` without a preflight.
 */
export const POST: RequestHandler = async ({ request, locals, fetch }) => {
  const secret = p2pTicketSecret();
  if (!secret) throw error(404, 'Voice is not configured');
  if (!locals.uid) throw error(401, 'Sign in first');

  const type = request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase();
  if (type !== 'application/json') throw error(415, 'Expected application/json');

  const body = await request.json().catch(() => null);
  const projectId = String(body?.projectId ?? '');
  if (!/^\d{1,12}$/.test(projectId)) throw error(400, 'Missing projectId');

  const uid = String(locals.uid);
  let member = false;
  try {
    member = await isRikmaMember(fetch, projectId, uid);
  } catch (e) {
    console.error('[voice/ticket] membership lookup failed', e);
    throw error(502, 'Could not verify membership');
  }
  if (!member) throw error(403, 'Only members of this rikma can talk here');

  const headers = { 'cache-control': 'no-store' };
  if (await hidesPresence(fetch, uid)) return json({ hidden: true }, { headers });

  const { ticket, expiresAt } = mintTicket(uid, projectId, secret);
  return json({ hidden: false, ticket, expiresAt, iceServers: await voiceIceServers() }, { headers });
};
