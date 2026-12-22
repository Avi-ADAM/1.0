/**
 * Ivory Tower's own MCP door: https://api.1lev1.com/api/mcp/tower
 * (docs/inprogress/PLAN_MCP_GATEWAY.md). For someone who works only in Ivory Tower:
 * they sign in with their 1lev1 account and see Ivory Tower's tools alone.
 *
 * Runs on the VPS like /api/mcp (no serverless time limit). A static route, so
 * it wins over /api/mcp/[apiKey] — "tower" is never read as a key.
 */
import { MCPServer } from '@mastra/mcp';
import { routeLegacyEnvelope } from '$lib/server/mcp/legacyEnvelope';
import { error } from '@sveltejs/kit';
import { toReqRes, toFetchResponse } from 'fetch-to-node';
import type { RequestHandler } from './$types';
import { checkApiKey } from '$lib/server/mcp/keyDiagnosis';
import { oauthChallenge } from '$lib/server/oauth/challenge.js';
import { setMcpContext } from '$lib/server/mcpContext';
import { fetchUserLang, resolveMcpLang } from '$lib/server/mcp/lang';
import { keyReachesTower, towerMcpTools, TOWER_INSTRUCTIONS } from '$lib/server/tower/towerMcp';

const PATH = '/api/mcp/tower';

/** Built once: the tools read the caller from the per-request context. */
const TOOLS = towerMcpTools();

function forbidden(message: string): Response {
	return new Response(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32003, message } }), {
		status: 403,
		headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
	});
}

async function handle(request: Request, url: URL, svelteFetch: typeof fetch): Promise<Response> {
	const auth = request.headers.get('Authorization');
	const raw = auth ? (auth.startsWith('Bearer ') ? auth.slice(7) : auth) : null;
	const { user, verdict, keyId, keyName } = await checkApiKey(raw);

	// Nothing here works without an account, so there is no public listing: no
	// key, or a dead one, is the 401 that starts (or refreshes) sign-in.
	if (!user) {
		console.log(`[MCP tower] ${verdict} key at ${url.pathname} (${request.method}) → sign-in`);
		return oauthChallenge(url, { force: true, resourcePath: PATH })!;
	}
	if (!keyReachesTower((user as { scopes?: unknown }).scopes)) {
		return forbidden('This 1lev1 key was minted for a narrower purpose and does not reach Ivory Tower. Connect again to get a key for it.');
	}

	const userId = String(user.id);
	setMcpContext({
		userId,
		fetchInstance: svelteFetch,
		keyId,
		lang: resolveMcpLang({
			storedLang: await fetchUserLang(userId),
			acceptLanguage: request.headers.get('accept-language'),
			keyName
		})
	});

	let server: MCPServer;
	try {
		server = new MCPServer({
			id: 'ivory-tower-mcp',
			name: 'Ivory Tower',
			version: '1.0.0',
			description: 'Ivory Tower (מגדל השן): a branching argument map for open inquiry, a sister site of 1lev1.',
			instructions: TOWER_INSTRUCTIONS,
			// Same as /api/mcp: answer every request statelessly, which is what the
			// 2025-protocol clients (claude.ai, Claude Desktop, Claude Code) need.
			legacy: 'stateless',
			tools: TOOLS
		});
	} catch (e: any) {
		console.error('[MCP tower] init error:', e);
		throw error(500, `MCP Server Initialization Error: ${e.message}`);
	}

	// Same as /api/mcp ($lib/server/mcp/legacyEnvelope).
	const { req, res } = toReqRes(await routeLegacyEnvelope(request));
	try {
		await server.startHTTP({ url, httpPath: PATH, req: req as any, res: res as any });
	} catch (e: any) {
		console.error('[MCP tower] startHTTP error:', e);
		throw error(500, `MCP Server startHTTP Error: ${e.message}`);
	}

	// Relay an SSE body, drain anything else — the same reason as /api/mcp: a
	// late close from fetch-to-node on a body the runtime already closed takes
	// the process down.
	const out = await toFetchResponse(res);
	if (out.headers.get('content-type')?.includes('text/event-stream') && out.body) {
		const source = out.body.getReader();
		const relay = new ReadableStream<Uint8Array>({
			async pull(controller) {
				const { done, value } = await source.read();
				if (done) controller.close();
				else controller.enqueue(value);
			}
		});
		return new Response(relay, { status: out.status, statusText: out.statusText, headers: out.headers });
	}
	return new Response(await out.arrayBuffer(), { status: out.status, statusText: out.statusText, headers: out.headers });
}

export const GET: RequestHandler = ({ request, url, fetch }) => handle(request, url, fetch);
export const POST: RequestHandler = ({ request, url, fetch }) => handle(request, url, fetch);

export const OPTIONS: RequestHandler = async () =>
	new Response(null, {
		status: 204,
		headers: {
			'Access-Control-Allow-Origin': '*',
			'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
			'Access-Control-Allow-Headers': 'Content-Type, Authorization, Mcp-Session-Id, Mcp-Protocol-Version'
		}
	});
