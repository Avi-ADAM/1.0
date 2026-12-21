// The public key a rikma's own tool checks its frame token with (PLAN_PLUGINS).
// Public and unauthenticated by design: a plugin reads it before it trusts anything.
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { frameJwks } from '$lib/server/plugins/frameToken';
import { frameKey } from '$lib/server/plugins/frameKey';

const HEADERS = {
  'Cache-Control': 'public, max-age=3600',
  'Access-Control-Allow-Origin': '*'
};

export const GET: RequestHandler = async () => json(frameJwks(frameKey()), { headers: HEADERS });

export const OPTIONS: RequestHandler = async () =>
  new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
