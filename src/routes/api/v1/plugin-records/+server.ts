/**
 * /api/v1/plugin-records — where a rikma's own tool keeps its data
 * (docs/inprogress/PLAN_PLUGINS.md, plugin-record).
 *
 * Called from the tool's page, in its frame inside the rikma, with the frame
 * token as `Authorization: Bearer <token>`. The token must be ours, unexpired,
 * and made for the very origin the request comes from. Then the member, the
 * rikma and the tool are checked again by the actions themselves.
 *
 *   GET    ?kind=item[&start=0]      → { records: [{ id, data, updatedAt }], total, next }
 *   PUT    { kind, id, data }        → { id, created, updatedAt }
 *   DELETE ?kind=item&id=abc         → { deleted }
 *
 * CORS answers any origin, with no credentials: without a token made for that
 * origin, nothing here answers.
 */
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { actionService } from '$lib/server/actions/index.js';
import type { ActionContext } from '$lib/server/actions/types';
import { readFrameToken, type FrameToken } from '$lib/server/plugins/frameToken';
import { frameKey } from '$lib/server/plugins/frameKey';

const ADMIN_TOKEN = (env.ADMINMONTHER ?? '').replace(/\s+/g, '').replace(/^ADMINMONTHER=/, '');

const cors = (origin: string | null) => ({
  'Access-Control-Allow-Origin': origin || '*',
  'Access-Control-Allow-Methods': 'GET, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '600',
  Vary: 'Origin',
  'Cache-Control': 'no-store'
});

const fail = (status: number, code: string, message: string, origin: string | null) =>
  json({ error: { code, message } }, { status, headers: cors(origin) });

function caller(request: Request): { token: FrameToken | null; origin: string | null } {
  const origin = request.headers.get('origin');
  const key = frameKey();
  const auth = request.headers.get('authorization') ?? '';
  const raw = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!key || !origin || !raw) return { token: null, origin };
  return { token: readFrameToken(raw, key.publicKey, origin), origin };
}

const STATUS: Record<string, number> = { VALIDATION_FAILED: 400, UNAUTHORIZED: 403, NOT_FOUND: 404, UNAVAILABLE: 503 };

async function run(
  actionKey: string,
  token: FrameToken,
  extra: Record<string, unknown>,
  origin: string,
  fetchFn: typeof fetch
): Promise<Response> {
  const context: ActionContext = { userId: token.sub, jwt: ADMIN_TOKEN, lang: 'he', fetch: fetchFn };
  const params = { projectId: token.rikma, pluginKey: token.tool, aud: token.aud, ...extra };
  const res = await actionService.executeAction(actionKey, params, context);
  if (res.success) return json(res.data, { headers: cors(origin) });
  const code = res.error?.code ?? 'ERROR';
  return fail(STATUS[code] ?? 500, code, res.error?.message ?? 'Failed', origin);
}

export const GET: RequestHandler = async ({ request, url, fetch }) => {
  const { token, origin } = caller(request);
  if (!token || !origin) return fail(401, 'UNAUTHORIZED', 'A valid frame token for this origin is required', origin);
  return run('listPluginRecords', token, { kind: url.searchParams.get('kind'), start: Number(url.searchParams.get('start')) || 0 }, origin, fetch);
};

export const PUT: RequestHandler = async ({ request, fetch }) => {
  const { token, origin } = caller(request);
  if (!token || !origin) return fail(401, 'UNAUTHORIZED', 'A valid frame token for this origin is required', origin);
  if (Number(request.headers.get('content-length') ?? 0) > 20 * 1024) return fail(413, 'TOO_LARGE', 'At most 16 KB of data', origin);
  let body: any;
  try {
    body = await request.json();
  } catch {
    return fail(400, 'VALIDATION_FAILED', 'Body must be JSON: { kind, id, data }', origin);
  }
  return run('putPluginRecord', token, { kind: body?.kind, recordId: body?.id, data: body?.data }, origin, fetch);
};

export const DELETE: RequestHandler = async ({ request, url, fetch }) => {
  const { token, origin } = caller(request);
  if (!token || !origin) return fail(401, 'UNAUTHORIZED', 'A valid frame token for this origin is required', origin);
  return run('deletePluginRecord', token, { kind: url.searchParams.get('kind'), recordId: url.searchParams.get('id') }, origin, fetch);
};

export const OPTIONS: RequestHandler = async ({ request }) =>
  new Response(null, { status: 204, headers: cors(request.headers.get('origin')) });
