import type { RequestHandler } from './$types';
import { verifyApiKeyDetailed, touchLastUsed } from '$lib/server/apiKeys';
import { checkRateLimit, errorResponse } from '$lib/server/apiPublic/http.js';
import { opportunityKeyRefusal, type OpportunityScope } from '$lib/server/opportunities/keyPolicy';
import { BATCH_MAX, ingestOpportunities, listOpportunities } from '$lib/server/opportunities/ingest';
import { strapiExec } from '$lib/server/opportunities/strapi';

/**
 * /api/v1/opportunities — the REST twin of `submitOpportunityTool`
 * (docs/inprogress/PLAN_DISCOVERY_NETWORK.md §6.1): for an agent or automation
 * that speaks HTTP but not MCP (a webhook step, n8n, Make, a scheduled job of
 * an outside AI agent).
 *
 *   POST  { opportunities: [...], agentName? }  or a single opportunity object
 *         → 201 when something new was stored, 200 when all were duplicates
 *   GET   ?limit=20 → the key owner's box, newest first
 *
 * The owner is the key's owner, always — a body never names whose box it is.
 * What lands is private to them, contacts nobody and binds nobody. Rules and
 * limits are the door's own ($lib/server/opportunities/ingest.ts).
 */

const RATE_PER_MINUTE = 30;
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization'
};

function json(status: number, body: unknown, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS, ...extra }
  });
}

async function authenticate(request: Request, scope: OpportunityScope, fetchFn: typeof fetch) {
  const header = request.headers.get('Authorization');
  if (!header) return { deny: errorResponse(401, 'KEY_REQUIRED', 'Send an API key in the Authorization header') };
  const raw = header.startsWith('Bearer ') ? header.slice(7) : header;
  const key = await verifyApiKeyDetailed(raw);
  if (!key) return { deny: errorResponse(401, 'INVALID_KEY', 'Invalid API key') };

  const refusal = opportunityKeyRefusal(key, scope);
  if (refusal) return { deny: errorResponse(refusal.status, refusal.code, refusal.message) };

  const rate = checkRateLimit(`opportunities:${key.keyId}`, RATE_PER_MINUTE);
  if (!rate.allowed) {
    return {
      deny: errorResponse(429, 'RATE_LIMITED', 'Rate limit exceeded for this API key', {
        'Retry-After': String(Math.max(1, Math.ceil((rate.resetAt - Date.now()) / 1000)))
      })
    };
  }
  touchLastUsed(key.keyId, fetchFn);
  return { userId: String(key.user.id), keyId: key.keyId };
}

export const POST: RequestHandler = async ({ request, fetch }) => {
  const auth = await authenticate(request, 'opportunities:write', fetch);
  if ('deny' in auth) return auth.deny;

  let body: any;
  try {
    body = await request.json();
  } catch {
    return errorResponse(400, 'INVALID_JSON', 'The body must be JSON');
  }
  const items = Array.isArray(body?.opportunities) ? body.opportunities : body && typeof body === 'object' ? [body] : [];
  const agentName = typeof body?.agentName === 'string' ? body.agentName : null;

  try {
    const r = await ingestOpportunities(auth.userId, items, { source: 'webhook', agentName }, strapiExec(fetch));
    if (r.ok === false) {
      if (r.code === 'NOT_READY') return errorResponse(503, 'OPPORTUNITIES_NOT_READY', r.message, { 'Retry-After': '3600' });
      return errorResponse(400, r.code === 'TOO_MANY' ? 'TOO_MANY_ITEMS' : 'NO_ITEMS', r.message);
    }
    console.log(
      `[api/v1/opportunities] key=${auth.keyId} user=${auth.userId} created=${r.created} of ${items.length}`
    );
    return json(r.created > 0 ? 201 : 200, {
      data: { created: r.created, remainingToday: r.remainingToday, results: r.results, maxPerRequest: BATCH_MAX }
    });
  } catch (e) {
    console.error('[api/v1/opportunities] POST failed:', e);
    return errorResponse(502, 'BACKEND_ERROR', 'Could not store the opportunities right now');
  }
};

export const GET: RequestHandler = async ({ request, url, fetch }) => {
  const auth = await authenticate(request, 'opportunities:read', fetch);
  if ('deny' in auth) return auth.deny;
  const limit = Number(url.searchParams.get('limit') ?? 20);
  try {
    const r = await listOpportunities(auth.userId, limit, strapiExec(fetch));
    if (r.ok === false) return errorResponse(503, 'OPPORTUNITIES_NOT_READY', r.message, { 'Retry-After': '3600' });
    return json(200, { data: r.rows });
  } catch (e) {
    console.error('[api/v1/opportunities] GET failed:', e);
    return errorResponse(502, 'BACKEND_ERROR', 'Could not read the opportunities right now');
  }
};

export const OPTIONS: RequestHandler = async () => new Response(null, { status: 204, headers: CORS });
