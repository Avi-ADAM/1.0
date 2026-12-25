/**
 * Reports, for the people who handle them (docs/inprogress/PLAN_REPORTS.md §6.3). To anyone
 * else the page does not exist. Each page checks again for itself: a layout's load does not run
 * on every navigation.
 */
import { error } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';
import { strapiClient } from '$lib/server/actions/index.js';
import { mayHandleReports } from '$lib/server/report/access';

export const load: LayoutServerLoad = async ({ locals, cookies, fetch }) => {
  if (!(await mayHandleReports(locals.uid ? String(locals.uid) : null, cookies.get('jwt'), fetch, strapiClient))) error(404, 'Not found');
  return {};
};
