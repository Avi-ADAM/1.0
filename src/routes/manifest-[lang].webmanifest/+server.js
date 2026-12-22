import { error } from '@sveltejs/kit';
import { isLocale } from '$lib/i18n/locales.js';
import { buildManifest } from '$lib/server/pwa/manifest';

/** The installed app's manifest in one language. Content: `$lib/pwa/registry.js`. */
export function GET({ params }) {
  if (!isLocale(params.lang)) error(404, 'Not found');
  return new Response(JSON.stringify(buildManifest(params.lang)), {
    headers: {
      'Content-Type': 'application/manifest+json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600'
    }
  });
}
