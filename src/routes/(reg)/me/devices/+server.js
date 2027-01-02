import { redirect } from '@sveltejs/kit';

/**
 * The member's devices are on the one page for security and devices now.
 *
 * @type {import('./$types').RequestHandler}
 */
export const GET = ({ url }) => redirect(308, `/me/settings/security${url.search}#devices`);
