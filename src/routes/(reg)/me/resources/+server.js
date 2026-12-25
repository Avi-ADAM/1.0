import { redirect } from '@sveltejs/kit';

/**
 * The resources' calendar is part of `/me/calendar` now. `?sp=<id>`, one
 * resource alone, goes with whoever still comes here.
 *
 * @type {import('./$types').RequestHandler}
 */
export const GET = ({ url }) => {
  const sp = url.searchParams.get('sp');
  return redirect(308, `/me/calendar?show=resources${sp ? `&sp=${encodeURIComponent(sp)}` : ''}`);
};
