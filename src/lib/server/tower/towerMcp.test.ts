import { describe, expect, it } from 'vitest';
import { dropNulls, keyReachesTower, toZod, towerMcpTools } from './towerMcp';
import { TOWER_TOOLS, towerTool } from './vendor/towerMcp.js';
import { protectedResourceMetadata } from '$lib/server/oauth/metadata.js';
import { oauthChallenge } from '$lib/server/oauth/challenge.js';

describe('which keys reach Ivory Tower', () => {
	it('an unscoped key — what every MCP connection mints — does', () => {
		expect(keyReachesTower(null)).toBe(true);
		expect(keyReachesTower(undefined)).toBe(true);
		expect(keyReachesTower([])).toBe(true);
		expect(keyReachesTower({})).toBe(true);
	});

	it('a key narrowed to some rikmas or operations does not', () => {
		expect(keyReachesTower(['89'])).toBe(false);
		expect(keyReachesTower({ projects: ['89'] })).toBe(false);
		expect(keyReachesTower({ ops: ['sales:report'] })).toBe(false);
		expect(keyReachesTower('weird')).toBe(false);
	});

	it('a key that names its areas must name tower', () => {
		expect(keyReachesTower({ surfaces: ['tower'] })).toBe(true);
		expect(keyReachesTower({ surfaces: ['lev'] })).toBe(false);
		expect(keyReachesTower({ surfaces: [] })).toBe(false);
	});
});

describe('the tools as served', () => {
	it('lists every Ivory Tower tool, bare or with the gateway prefix', () => {
		const bare = towerMcpTools();
		expect(Object.keys(bare).sort()).toEqual(TOWER_TOOLS.map((t) => t.name).sort());
		expect(Object.keys(towerMcpTools({ prefix: true }))).toContain('tower_getNode');
	});

	it('annotations follow the tier', () => {
		const t = towerMcpTools() as Record<string, any>;
		expect(t.getNode.mcp.annotations).toMatchObject({ readOnlyHint: true, openWorldHint: false });
		expect(t.addNode.mcp.annotations).toMatchObject({ readOnlyHint: false, destructiveHint: false });
	});

	it('the zod schema accepts what the tool accepts and refuses the rest', () => {
		const schema = toZod(towerTool('addNode')!.inputSchema);
		expect(schema.safeParse({ space: 's', kind: 'argument', title: 't', respondsTo: { node: 'n', rel: 'opposes', passage: null } }).success).toBe(true);
		expect(schema.safeParse({ space: 's', kind: 'verdict', title: 't' }).success).toBe(false);
		expect(schema.safeParse({ space: 's', kind: 'question', title: 't', extra: 1 }).success).toBe(false);
		expect(schema.safeParse({ space: 's', kind: 'question' }).success).toBe(false);
		const synth = toZod(towerTool('synthesize')!.inputSchema);
		expect(synth.safeParse({ space: 's', positions: ['a'], title: 't' }).success).toBe(false);
	});

	it('drops the nulls a client sends for "not given", at any depth', () => {
		expect(dropNulls({ a: 1, b: null, c: { d: null, e: 'x' }, f: [{ g: null }] })).toEqual({ a: 1, c: { e: 'x' }, f: [{}] });
	});
});

describe('discovery for /api/mcp/tower', () => {
	const url = new URL('https://api.1lev1.com/api/mcp/tower');

	it('names the door itself as the resource', () => {
		expect(protectedResourceMetadata(url, '/api/mcp/tower').resource).toBe('https://api.1lev1.com/api/mcp/tower');
		expect(protectedResourceMetadata(url).resource).toBe('https://api.1lev1.com/api/mcp');
	});

	it('the 401 points at the path-suffixed document', () => {
		const r = oauthChallenge(url, { force: true, resourcePath: '/api/mcp/tower' })!;
		expect(r.status).toBe(401);
		expect(r.headers.get('WWW-Authenticate')).toContain(
			'resource_metadata="https://api.1lev1.com/.well-known/oauth-protected-resource/api/mcp/tower"'
		);
	});
});
