import { redirect } from '@sveltejs/kit';

/**
 * The shifts ahead are part of `/me/calendar` now.
 *
 * @type {import('./$types').RequestHandler}
 */
export const GET = () => redirect(308, '/me/calendar?show=shifts');
