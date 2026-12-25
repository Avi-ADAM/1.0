import { redirect } from '@sveltejs/kit';

/**
 * The timers' calendar is part of `/me/calendar` now; bookmarks and installed
 * apps still ask for it here.
 *
 * @type {import('./$types').RequestHandler}
 */
export const GET = () => redirect(308, '/me/calendar');
