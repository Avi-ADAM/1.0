import { sendToSer } from '$lib/send/sendToSer.js';
import { backendUnavailable, hasNoAnswer } from '$lib/server/sendReply.js';
import { cycleSignView } from '$lib/recurring/cycleSign';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// Every open monthly cycle of one recurring resource that waits for this member,
// signed together (docs/inprogress/PLAN_CONVERSION_FUNNEL.md C1.2). The moach
// layout already confirmed the viewer is a member of `projectId`; the read runs
// on their own JWT, the same reach as the single-cycle vote (151getMaapForVote).
export const load: PageServerLoad = async ({ params, fetch, locals }) => {
  const uid = String((locals as any)?.uid ?? '');
  const res: any = await sendToSer({ id: params.engineId }, 'cycleMaapsForSign', null, null, false, fetch);
  // A timeout is not a missing resource — a notice link must not say it is gone.
  if (hasNoAnswer(res)) backendUnavailable();

  const view = cycleSignView(res?.data?.mashabetahalich?.data ?? null, uid);
  // Another rikma's resource, by a guessed id, is not this page's to show.
  if (!view || view.projectId !== String(params.projectId)) throw error(404, 'Not found');

  return { view };
};
