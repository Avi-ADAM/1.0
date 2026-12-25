// What a member's device keeps of a rikma: the rows LEDGER_QUERY reads, and nothing else
// (docs/inprogress/PLAN_OWN_DATA_LAYER.md §5). Members only.
// 404 is "not from here": switched off (DEVICE_DB=off), or this server has no data
// connection of its own. The page then shows what the server computes, as before.

import { createHash } from 'node:crypto';
import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { parse } from 'graphql';
import { env } from '$env/dynamic/private';
import { LEDGER_QUERY } from '$lib/consent/ledgerRows';
import { postgres } from '$lib/dataLayer/dialect';
import { sliceOf } from '$lib/dataLayer/slice';
import { canRead, oneMoment } from '$lib/server/dataLayer/db';
import { relayDenial } from '$lib/server/relay/access';
import { RateLimiter } from '$lib/server/translation/rateLimit';
import { spaceIdForProject } from '$lib/space/protocol';

const question = parse(LEDGER_QUERY);
const reports = new RateLimiter();

async function memberOnly(projectId: string | undefined, uid: App.Locals['uid'], fetch: typeof globalThis.fetch): Promise<string> {
  if (!projectId || !/^\d{1,12}$/.test(projectId)) throw error(400, 'bad projectId');
  const denied = await relayDenial(spaceIdForProject(projectId), uid, fetch);
  if (denied) throw error(denied.status, denied.message);
  return projectId;
}

export const GET: RequestHandler = async ({ params, locals, request, fetch }) => {
  if (env.DEVICE_DB === 'off' || !canRead()) throw error(404, 'no copies from here');
  const id = await memberOnly(params.projectId, locals.uid, fetch);
  const at = Date.now();
  const slice = await oneMoment((run) => sliceOf(run, postgres, question, { id }));
  const tag = createHash('sha256').update(JSON.stringify(slice)).digest('base64url').slice(0, 22);
  const headers = { ETag: `"${tag}"`, 'Cache-Control': 'private, no-store' };
  if (request.headers.get('if-none-match') === `"${tag}"`) return new Response(null, { status: 304, headers });
  return json({ tag, at, slice }, { headers });
};

/** The device compared itself with the server ($lib/dataLayer/compare): where they part, never the values. */
export const POST: RequestHandler = async ({ params, locals, request, fetch }) => {
  const id = await memberOnly(params.projectId, locals.uid, fetch);
  if (!reports.take(`u:${locals.uid}`, 30, 60_000).ok) throw error(429, 'Too many reports');
  const { is, at, how } = await request.json().catch(() => ({}));
  if (!['same', 'order', 'different'].includes(is)) throw error(400, 'Malformed report');
  const place = (v: unknown) => (typeof v === 'string' && /^[\w.[\]:/ -]{0,120}$/.test(v) ? v : '');
  console.log(`[device-copy] rikma ${id}: ${[is, place(at), place(how)].filter(Boolean).join(' ')}`);
  return json({ ok: true });
};
