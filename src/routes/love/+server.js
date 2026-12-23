import { redirect } from '@sveltejs/kit';
import { loveMapUrl } from '$lib/i18n/loveMap.js';

/** The map moved to the agreement site; links already out there keep working. */
export function GET({ url, locals }) {
  const query = new URLSearchParams(url.searchParams);
  query.delete('lang');
  redirect(301, loveMapUrl(locals.lang) + (query.size ? `?${query}` : ''), { external: true });
}
