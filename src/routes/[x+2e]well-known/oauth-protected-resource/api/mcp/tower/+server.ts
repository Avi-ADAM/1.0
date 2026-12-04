// RFC 9728 §3.1 — the protected-resource document of Ivory Tower's MCP door,
// /api/mcp/tower (PLAN_MCP_GATEWAY). Its `resource` is that door, so a client
// that pasted it finds the exact URL it is talking to; sign-in is 1lev1's, the
// same authorization server as /api/mcp.
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { protectedResourceMetadata } from '$lib/server/oauth/metadata.js';

export const GET: RequestHandler = async ({ url }) =>
	json(protectedResourceMetadata(url, '/api/mcp/tower'), {
		headers: { 'Cache-Control': 'public, max-age=3600', 'Access-Control-Allow-Origin': '*' }
	});

export { OPTIONS } from '../../../+server';
