import { redirect } from '@sveltejs/kit';

/**
 * The page is `/myCalander`. The installed app's shortcut has pointed at the
 * correctly spelled address since the first manifest, and a phone keeps the
 * manifest it installed with — so fixing the file alone leaves those on a 404.
 *
 * @type {import('./$types').RequestHandler}
 */
export const GET = ({ url }) => redirect(308, `/myCalander${url.search}`);
