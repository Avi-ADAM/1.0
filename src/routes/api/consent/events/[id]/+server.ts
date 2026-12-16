import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { consentStore } from '$lib/server/consent/store';

export const GET: RequestHandler = async ({ params, locals }) => {
  if (!locals.uid) throw error(401, 'Unauthorized');
  const ev = await consentStore.getEvent(params.id!);
  // Only the signer reads an event back (see ../+server.ts); the same answer as
  // a missing one, so an id cannot be probed.
  if (!ev || ev.actor !== String(locals.uid)) throw error(404, 'not found');
  return json({ ok: true, event: ev });
};
