/**
 * Signer count per country for the /love map on agreement.1lev1.com (the
 * "1-1" sister site).
 *
 * That page used to POST to Strapi's /graphql directly with VITE_URL,
 * unauthenticated, which Strapi no longer answers. This route runs the query
 * (305loveCountryAgreement) as the service, and returns only counts — not the
 * signers' ids. This site's own /love now only forwards there.
 */
import { json } from '@sveltejs/kit';
import { sendViaProxy } from '$lib/server/sendViaProxy.js';

const corsHeaders = {
  'Access-Control-Allow-Origin': 'https://agreement.1lev1.com',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  Vary: 'Origin'
};

export async function GET({ fetch }) {
  let data;
  try {
    data = await sendViaProxy(fetch, '305loveCountryAgreement', {}, { isSer: true });
  } catch (e) {
    console.error('[api/love-map] country agreement query failed:', e);
    return json({ countries: [] }, { status: 502, headers: corsHeaders });
  }

  const countries = (data?.cuntries?.data ?? []).map((c) => ({
    id: Number(c.id),
    name: c.attributes?.name ?? '',
    agrees: c.attributes?.free_people?.data?.length ?? 0
  }));

  return json(
    { countries },
    { headers: { ...corsHeaders, 'cache-control': 'public, max-age=60' } }
  );
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}
