import { redirect } from '@sveltejs/kit';

/**
 * The timers' calendar became `/me/calendar`. The installed app's shortcut has
 * pointed here since the first manifest, and a phone keeps the manifest it
 * installed with, so the address has to go on answering.
 *
 * @type {import('./$types').RequestHandler}
 */
export const GET = () => redirect(308, '/me/calendar');
