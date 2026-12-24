import { redirect } from '@sveltejs/kit';

/** The address a share card prints; the page itself is where one opens a plan. */
export const load = () => redirect(307, '/plan/new');
