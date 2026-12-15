import { error } from '@sveltejs/kit';
import { growthScope } from '$lib/server/growth/config';
import { growthRepository } from '$lib/server/growth/repo';
import { phoneKey } from '$lib/growth/dedupe';
import type { PageServerLoad } from './$types';

/** One possible customer, behind the layout's check and read from this rikma's list alone. */
export const load: PageServerLoad = async ({ params, parent }) => {
  const { access } = await parent();
  if (access !== 'ok') return { prospect: null, phoneDigits: null };
  const rikmaId = growthScope(params.projectId);
  const repo = rikmaId === null ? null : growthRepository(rikmaId);
  const prospect = repo ? await repo.get(params.prospectId) : null;
  if (!prospect) error(404, 'GROWTH_NOT_FOUND');
  return { prospect, phoneDigits: phoneKey(prospect.phone) };
};
