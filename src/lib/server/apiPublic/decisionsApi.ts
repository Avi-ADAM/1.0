/**
 * /api/v1/r/{rikma}/decisions — the rikma decides, somebody else's code asks
 * (docs/HOWTO_CONNECT_SITE.md).
 *
 *   POST /decisions               { externalId, title, text?, link?, fields?, again? } → 201 | 200
 *   GET  /decisions               → { decisions, total, next }
 *   GET  /decisions/{externalId}  → where the vote stands, or what was decided
 *
 * Two callers, and each sees only what it asked itself:
 *   - a site's server, with an API key of the rikma (`decisions:create`,
 *     `decisions:read`). Never from a page: whoever reads a key there could put
 *     questions to the rikma in the site's name;
 *   - a tool of the rikma, from its frame, with its frame token.
 *
 * Asking signs for nobody. The members approve, talk, or propose other values.
 */
import { actionService } from '$lib/server/actions/index.js';
import { touchLastUsed } from '$lib/server/apiKeys';
import { DECISIONS_CREATE_SCOPE, DECISIONS_READ_SCOPE } from '$lib/decision/scopes';
import { EXTERNAL_ID, type QuestionSource } from '$lib/decision/question';
import { findQuestion, listQuestions, questionView, rikmaOf } from '$lib/server/decision/question';
import { frameKey } from '$lib/server/plugins/frameKey';
import { pageOrigin, readFrameToken } from '$lib/server/plugins/frameToken';
import { readToolset } from '$lib/server/plugins/installs';
import { customTool } from '$lib/plugins/toolset';
import { checkRateLimit } from './http.js';
import { strapiRun } from './catalog.js';
import { actionContext, assertPathTenant, authenticateWrite } from './writeApi.js';

export interface DecisionsArgs {
  request: Request;
  fetch?: typeof fetch;
  projectId: string;
}

const MAX_BODY = 64 * 1024;

const cors = (origin: string | null) => ({
  'Access-Control-Allow-Origin': origin || '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '600',
  Vary: 'Origin',
  'Cache-Control': 'no-store'
});

/** A tool's page asks from another origin; without a token made for it, nothing answers. */
export const decisionsPreflight = (request: Request): Response =>
  new Response(null, { status: 204, headers: cors(request.headers.get('Origin')) });

type Reply = { status: number; body: unknown };
const refuse = (status: number, code: string, message: string, details: Record<string, unknown> = {}): Reply => ({
  status,
  body: { error: { code, message, details } }
});

interface Asker {
  source: Pick<QuestionSource, 'kind' | 'key'>;
  /** Whose name the action runs under. */
  userId: string;
  params: Record<string, string>;
  keyId: string | null;
}

const isReply = (x: Asker | Reply): x is Reply => 'status' in x;

async function whoAsks(args: DecisionsArgs, scope: string): Promise<Asker | Reply> {
  const { request, projectId } = args;
  const origin = request.headers.get('Origin');
  const raw = (request.headers.get('Authorization') ?? '').replace(/^Bearer /, '').trim();

  // A frame token is a JWT: three parts. An API key has no dots.
  if (raw.split('.').length === 3) {
    const key = frameKey();
    const token = key && origin ? readFrameToken(raw, key.publicKey, origin) : null;
    if (!token) return refuse(401, 'UNAUTHORIZED', 'A valid frame token for this origin is required');
    if (token.rikma !== projectId) return refuse(403, 'RIKMA_MISMATCH', 'This token is for another rikma');
    if (!checkRateLimit(`decisions:frame:${token.sub}:${token.tool}`, 60).allowed) return refuse(429, 'RATE_LIMITED', 'Rate limit exceeded');
    return {
      source: { kind: 'tool', key: token.tool },
      userId: token.sub,
      params: { pluginKey: token.tool, aud: token.aud },
      keyId: null
    };
  }

  const auth = await authenticateWrite(request, { scope, bucket: scope, rateLimit: 'json' });
  if ('response' in auth) return refuse(429, 'RATE_LIMITED', 'Rate limit exceeded');
  const { key } = auth;
  if (origin) return refuse(403, 'SERVER_ONLY', 'Ask from your server, never from a page: a key in a page is readable by anyone');
  if (assertPathTenant(key, projectId)) return refuse(403, 'RIKMA_MISMATCH', `This API key belongs to rikma ${key.project!.id}`);
  return { source: { kind: 'site', key: 'site' }, userId: String(key.user.id), params: { askedBy: key.name ?? '' }, keyId: String(key.keyId) };
}

/** One door for every method: who asks, then the answer, then the headers. */
async function answer(args: DecisionsArgs, scope: string, work: (who: Asker) => Promise<Reply>): Promise<Response> {
  let reply: Reply;
  try {
    const who = await whoAsks(args, scope);
    if (isReply(who)) reply = who;
    else {
      if (who.keyId) touchLastUsed(who.keyId, args.fetch);
      reply = await work(who);
    }
  } catch (e: any) {
    // `authenticateWrite` refuses by throwing SvelteKit's HttpError.
    if (typeof e?.status === 'number' && e?.body?.message) {
      reply = refuse(e.status, e.status === 401 ? 'UNAUTHORIZED' : e.status === 403 ? 'FORBIDDEN' : 'REFUSED', e.body.message);
    } else {
      console.error('[DecisionsAPI]', e?.message ?? e);
      reply = refuse(502, 'UPSTREAM_ERROR', 'The rikma’s decisions could not be read. Try again');
    }
  }
  return new Response(JSON.stringify(reply.body), {
    status: reply.status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(args.request.headers.get('Origin')) }
  });
}

const STATUS: Record<string, number> = { VALIDATION_FAILED: 400, UNAUTHORIZED: 403, NOT_FOUND: 404, UNAVAILABLE: 503 };

export const handleDecisionPost = (args: DecisionsArgs): Promise<Response> =>
  answer(args, DECISIONS_CREATE_SCOPE, async (who) => {
    const text = await args.request.text();
    if (text.length > MAX_BODY) return refuse(413, 'TOO_LARGE', 'At most 64 KB');
    let body: any;
    try {
      body = JSON.parse(text);
    } catch {
      return refuse(400, 'VALIDATION_FAILED', 'The body must be JSON');
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return refuse(400, 'VALIDATION_FAILED', 'Expected a JSON object');
    const { externalId, again, ...question } = body;
    const res = await actionService.executeAction(
      'askRikma',
      { projectId: args.projectId, externalId: String(externalId ?? ''), question, again: again === true, ...who.params },
      actionContext(who.userId, args.fetch)
    );
    if (!res.success) {
      const code = res.error?.code ?? 'ERROR';
      return refuse(STATUS[code] ?? 502, code, res.error?.message ?? 'Failed', (res.error?.details as Record<string, unknown>) ?? {});
    }
    return { status: res.data.created ? 201 : 200, body: res.data };
  });

/** What the asker may read: its own questions, while it still belongs to the rikma. */
async function reading(args: DecisionsArgs, who: Asker) {
  const run = strapiRun(args.fetch);
  const [rikma, set] = await Promise.all([
    rikmaOf(run, args.projectId),
    who.source.kind === 'tool' ? readToolset(run, args.projectId, { fresh: true }) : null
  ]);
  if (!rikma) return null;
  if (set) {
    const tool = customTool(set, `x/${who.source.key}`);
    if (!tool?.on || pageOrigin(tool.page) !== who.params.aud || !rikma.memberIds.includes(who.userId)) return null;
  }
  return { run, memberIds: rikma.memberIds };
}

export const handleDecisionList = (args: DecisionsArgs): Promise<Response> =>
  answer(args, DECISIONS_READ_SCOPE, async (who) => {
    const may = await reading(args, who);
    if (!may) return refuse(403, 'UNAUTHORIZED', 'Not a tool or a site of this rikma');
    const start = Math.max(0, Math.floor(Number(new URL(args.request.url).searchParams.get('start')) || 0));
    const { rows, total, next } = await listQuestions(may.run, args.projectId, who.source, start);
    return { status: 200, body: { decisions: rows.map((r) => questionView(r, may.memberIds, args.projectId)), total, next } };
  });

export const handleDecisionGet = (args: DecisionsArgs & { externalId: string }): Promise<Response> =>
  answer(args, DECISIONS_READ_SCOPE, async (who) => {
    const may = await reading(args, who);
    if (!may) return refuse(403, 'UNAUTHORIZED', 'Not a tool or a site of this rikma');
    const row = EXTERNAL_ID.test(args.externalId) ? await findQuestion(may.run, args.projectId, who.source, args.externalId) : null;
    if (!row) return refuse(404, 'NOT_FOUND', 'Nothing was asked under this externalId');
    return { status: 200, body: { decision: questionView(row, may.memberIds, args.projectId) } };
  });
