import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { sendToSer } from '$lib/send/sendToSer.js';
import { hasNoAnswer, wasRefused } from '$lib/server/sendReply.js';
import { bundleSigner } from '$lib/server/rikmaBundle/signer';
import { buildBundleBody } from '$lib/offline/bundle/rikmaBundle';

/**
 * GET /api/v1/rikma/:projectId/bundle — the signed rikma bundle (G2,
 * docs/inprogress/PLAN_DISTRIBUTED_EXECUTION.md track G).
 *
 * Members only, read with the member's own session: the same three reads the
 * rikma pages make, so Strapi's permissions and the proxy's guards decide
 * exactly as they do for the page. The answer carries the public key too —
 * the device learns which key to trust from the server itself, and from then
 * on accepts a bundle from another member's device only under that key.
 *
 * 404 when no signing key is configured (the feature is off).
 */
export const GET: RequestHandler = async ({ params, locals, fetch }) => {
  const signer = bundleSigner();
  // A distinct answer, so the device stops asking (a missing rikma is a plain 404).
  if (!signer) return json({ off: true }, { status: 404, headers: { 'x-rikma-bundle': 'off' } });
  if (!locals.uid) throw error(401, 'Sign in first');
  const pid = String(params.projectId ?? '');
  if (!/^\d{1,12}$/.test(pid)) throw error(400, 'Bad projectId');

  const base: any = await sendToSer({ pid }, 'getProjectBaseInfoWithAuth', 0, 0, false, fetch);
  if (wasRefused(base)) throw error(403, 'Only members of this rikma receive its bundle');
  if (hasNoAnswer(base)) throw error(503, 'The server did not answer in time');
  const project = base.data.project?.data;
  if (!project) throw error(404, 'Project not found');
  const members: Array<{ id: string | number }> = project.attributes?.user_1s?.data ?? [];
  if (!members.some((u) => String(u.id) === String(locals.uid))) {
    throw error(403, 'Only members of this rikma receive its bundle');
  }

  const [missions, financials]: any[] = await Promise.all([
    sendToSer({ pid }, 'getProjectMissions', 0, 0, false, fetch),
    sendToSer({ pid }, 'getProjectFinancials', 0, 0, false, fetch)
  ]);
  // A part that did not answer would sign an empty list as the truth.
  if (hasNoAnswer(missions) || hasNoAnswer(financials)) throw error(503, 'The server did not answer in time');

  const body = buildBundleBody(
    project.attributes,
    missions.data.project?.data?.attributes,
    financials.data.project?.data?.attributes
  );
  const bundle = signer.sign(pid, body);
  return json({ bundle, keys: signer.keyring }, { headers: { 'cache-control': 'private, no-store' } });
};
