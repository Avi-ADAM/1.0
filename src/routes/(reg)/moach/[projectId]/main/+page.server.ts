import { loadMyUpdates, type UpdateRow } from '$lib/server/notices/updates';
import type { TaskItem, DormantSoonItem } from '$lib/digest/work.js';
import type { PageServerLoad } from './$types';

/**
 * The Pulse (moach redesign step 2): what waits for the member in this rikma,
 * and their own open work here. The same lists the hub and the MCP tool
 * `getMyUpdates` read (docs/inprogress/PLAN_SMART_NOTICES.md §6.6), scoped to
 * this rikma, with every sentence already in the reader's language.
 *
 * Returned as a promise, so SvelteKit streams it: the tab paints at once from
 * the layout's base read, and the list fills in when it arrives.
 */
export interface RikmaPulse {
  waiting: UpdateRow[];
  totalWaiting: number;
  tasks: TaskItem[];
  dormantSoon: DormantSoonItem[];
  /** Parts that could not be read: the page says so instead of showing nothing. */
  unavailable: string[];
}

const RIKMA_PARTS = ['rikmaVotes', 'missionApplications', 'tasks', 'work'];

export const load: PageServerLoad = async ({ params, fetch, parent, locals }) => {
  const { uid } = await parent();
  const pulse: Promise<RikmaPulse | null> = loadMyUpdates(String(uid), fetch, {
    door: 'session',
    lang: locals.lang,
    projectId: params.projectId,
    limit: 12
  })
    .then((u) => {
      if (u.unavailable.length) console.warn('[moach pulse] could not read', u.unavailable);
      return {
        waiting: u.waiting,
        totalWaiting: u.totalWaiting,
        tasks: u.work.tasks.items,
        dormantSoon: u.work.missions.dormantSoon,
        // Only what this page shows: a wish or a deal that could not be read is not this rikma's.
        unavailable: u.unavailable.filter((k) => RIKMA_PARTS.includes(k))
      };
    })
    .catch((e) => {
      console.error('[moach pulse] updates failed', e);
      return null;
    });
  return { pulse };
};
