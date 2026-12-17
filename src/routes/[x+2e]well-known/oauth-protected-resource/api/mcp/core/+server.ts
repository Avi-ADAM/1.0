// RFC 9728 §3.1 — the protected-resource document of the core MCP door,
// /api/mcp/core (toolProfiles.ts). Its `resource` is that door; sign-in is
// 1lev1's, the same authorization server as /api/mcp.
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { protectedResourceMetadata } from '$lib/server/oauth/metadata.js';

export const GET: RequestHandler = async ({ url }) =>
	json(protectedResourceMetadata(url, '/api/mcp/core'), {
		headers: { 'Cache-Control': 'public, max-age=3600', 'Access-Control-Allow-Origin': '*' }
	});

export { OPTIONS } from '../../../+server';
