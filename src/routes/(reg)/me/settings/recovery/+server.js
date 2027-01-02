import { redirect } from '@sveltejs/kit';

/**
 * Guardians and recovery are on the one page for security and devices now. Mails already sent lead here.
 *
 * @type {import('./$types').RequestHandler}
 */
export const GET = ({ url }) => redirect(308, `/me/settings/security${url.search}#recovery`);
