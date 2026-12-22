/**
 * Ivory Tower (מגדל השן) served from this MCP — docs/inprogress/PLAN_MCP_GATEWAY.md §4.
 *
 * The tools and every rule of the map live in the Ivory-Tower repo; this file
 * only supplies what they need from here, as `TowerCtx`:
 *   - db:      the site's own Postgres (TOWER_DATABASE_URL). Never migrated
 *              from here — only Ivory Tower's deployment runs its schema.
 *   - user:    the 1lev1 member the API key belongs to, as Ivory Tower's
 *              `app_user` (created on first use, as signing in on the site does).
 *   - rikmas:  the member's rikmas, read here directly.
 *   - bridge:  carrying a branch into a rikma runs `createMission` /
 *              `createProcess` through actionService as the member — the same
 *              actions, rules and consent the site reaches over /api/action.
 */
import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { env } from '$env/dynamic/private';
import { STRAPI_URL } from '$lib/server/strapiUrl.js';
import { towerBase } from '$lib/server/ivoryTower';
import { getMcpContext } from '$lib/server/mcpContext';
import { consume } from '$lib/server/mcp/rateLimit';
import { audit } from '$lib/server/mcp/audit';
import { mcpAnnotations } from '$lib/server/mcp/toolManifest';
import {
	TOWER_TOOLS,
	TOWER_PREFIX,
	createPostgresDb,
	runTowerTool,
	towerUserFor,
	type JsonSchema,
	type RikmaBridge,
	type TowerCtx,
	type TowerDb,
	type TowerRikma,
	type TowerToolDef
} from './vendor/towerMcp.js';

export { TOWER_INSTRUCTIONS } from './vendor/towerMcp.js';

/** The site the tools link back to — the same setting the moach library tab reads. */
export function towerSiteUrl(): string {
	return towerBase(env.IVORY_TOWER_URL);
}

const LEV_SITE = 'https://1lev1.com';

// ── which keys reach Ivory Tower ─────────────────────────────────────────

/**
 * Whether an API key may use Ivory Tower. A key that names its areas
 * (`scopes.surfaces`) must name `tower`. Until tower-only keys exist (G1), an
 * unscoped key — the one every MCP connection mints, which already acts as the
 * whole member — reaches it too. A key narrowed to some rikmas or some
 * operations does not: it was minted for less than "everything I can do".
 */
export function keyReachesTower(rawScopes: unknown): boolean {
	if (rawScopes == null) return true;
	if (Array.isArray(rawScopes)) return rawScopes.length === 0;
	if (typeof rawScopes !== 'object') return false;
	const s = rawScopes as Record<string, unknown>;
	if (Array.isArray(s.surfaces)) return s.surfaces.map(String).includes('tower');
	const listed = (v: unknown) => Array.isArray(v) && v.length > 0;
	return !listed(s.projects) && !listed(s.ops);
}

// ── the database ─────────────────────────────────────────────────────────

let shared: Promise<TowerDb> | null = null;

/** Configured = Ivory Tower's tools can run on this instance. */
export function towerConfigured(): boolean {
	return !!env.TOWER_DATABASE_URL;
}

function towerDb(): Promise<TowerDb> {
	shared ??= createPostgresDb(env.TOWER_DATABASE_URL!);
	shared.catch(() => (shared = null));
	return shared;
}

// ── the member, as Strapi knows them ─────────────────────────────────────

const MEMBER_TTL_MS = 5 * 60_000;
const memberCache = new Map<string, { at: number; name: string; rikmas: TowerRikma[] }>();

/** Name and rikmas in one read, with the service token (the key already proved who this is). */
async function member(userId: string, fetchFn: typeof fetch): Promise<{ name: string; rikmas: TowerRikma[] }> {
	const hit = memberCache.get(userId);
	if (hit && Date.now() - hit.at < MEMBER_TTL_MS) return hit;
	const res = await fetchFn(`${STRAPI_URL}/graphql`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.STRAPI_API_NEW ?? ''}` },
		body: JSON.stringify({
			query: `query TowerMember($id: ID!) { usersPermissionsUser(id: $id) { data { id attributes {
				username
				projects_1s(pagination: { limit: 500 }) { data { id attributes { projectName } } }
			} } } }`,
			variables: { id: userId }
		})
	});
	if (!res.ok) throw new Error(`member lookup ${res.status}`);
	const body = await res.json();
	const attrs = body?.data?.usersPermissionsUser?.data?.attributes;
	if (!attrs) throw new Error('member lookup: no user');
	const value = {
		at: Date.now(),
		name: String(attrs.username ?? '').slice(0, 80),
		rikmas: (attrs.projects_1s?.data ?? []).map((p: { id: string | number; attributes?: { projectName?: string } }) => ({
			id: String(p.id),
			name: p.attributes?.projectName || `#${p.id}`
		}))
	};
	if (memberCache.size > 5000) memberCache.clear();
	memberCache.set(userId, value);
	return value;
}

/** Test seam. */
export function _clearTowerMemberCache(): void {
	memberCache.clear();
}

// ── the bridge into a rikma ──────────────────────────────────────────────

function bridgeFor(userId: string, lang: string, fetchFn: typeof fetch): RikmaBridge {
	const run = async (actionKey: string, params: Record<string, unknown>) => {
		const [{ actionService }, { adminToken }] = await Promise.all([
			import('$lib/server/actions/index.js'),
			import('$lib/server/adminToken')
		]);
		const r = await actionService.executeAction(actionKey, params, { userId, jwt: adminToken(), lang, fetch: fetchFn });
		// Ivory Tower reads any refusal as "the rikma did not accept the request".
		if (!r.success) throw Object.assign(new Error('levRefused'), { towerCode: 'levRefused' });
		return (r.data ?? {}) as Record<string, unknown>;
	};
	return {
		async openMission(p) {
			const d = await run('createMission', { projectId: p.rikmaId, missionName: p.name, descrip: p.descripHtml });
			if (d.createdEntityId == null) throw Object.assign(new Error('levRefused'), { towerCode: 'levRefused' });
			return {
				externalId: String(d.createdEntityId),
				externalType: String(d.createdEntityType ?? 'mission'),
				missionId: d.missionId != null ? String(d.missionId) : null
			};
		},
		async startProcess(p) {
			const d = await run('createProcess', { projectId: p.rikmaId, name: p.name, description: p.description });
			if (d.processId == null) throw Object.assign(new Error('levRefused'), { towerCode: 'levRefused' });
			return { externalId: String(d.processId), externalType: 'process' };
		}
	};
}

// ── JSON Schema → zod, for the MCP listing ───────────────────────────────

export function toZod(s: JsonSchema): z.ZodTypeAny {
	let out: z.ZodTypeAny;
	switch (s.type) {
		case 'string': {
			if (s.enum) out = z.enum(s.enum as [string, ...string[]]);
			else {
				let str = z.string();
				if (s.minLength !== undefined) str = str.min(s.minLength);
				if (s.maxLength !== undefined) str = str.max(s.maxLength);
				out = str;
			}
			break;
		}
		case 'integer': {
			let n = z.number().int();
			if (s.minimum !== undefined) n = n.min(s.minimum);
			if (s.maximum !== undefined) n = n.max(s.maximum);
			out = n;
			break;
		}
		case 'boolean':
			out = z.boolean();
			break;
		case 'array': {
			let a = z.array(toZod(s.items));
			if (s.minItems !== undefined) a = a.min(s.minItems);
			if (s.maxItems !== undefined) a = a.max(s.maxItems);
			out = a;
			break;
		}
		case 'object': {
			const req = new Set(s.required ?? []);
			const shape: Record<string, z.ZodTypeAny> = {};
			for (const [k, v] of Object.entries(s.properties)) shape[k] = req.has(k) ? toZod(v) : toZod(v).nullish();
			out = z.object(shape).strict();
			break;
		}
	}
	return s.description ? out.describe(s.description) : out;
}

/** Drop the nulls a client sends for "not given", at any depth. */
export function dropNulls(v: unknown): unknown {
	if (Array.isArray(v)) return v.map(dropNulls);
	if (v && typeof v === 'object') {
		return Object.fromEntries(Object.entries(v).filter(([, x]) => x !== null && x !== undefined).map(([k, x]) => [k, dropNulls(x)]));
	}
	return v;
}

// ── the tools as this MCP serves them ────────────────────────────────────

function towerLocale(lang: string | undefined): TowerCtx['locale'] {
	return lang === 'he' || lang === 'ru' ? lang : 'en';
}

const NOT_CONFIGURED = {
	ok: false,
	error: 'towerUnavailable',
	message: 'Ivory Tower is not connected on this server yet.'
} as const;

async function callTower(def: TowerToolDef, name: string, input: unknown) {
	const mcp = getMcpContext();
	if (!mcp?.userId) return { ok: false, error: 'signIn', message: 'Sign in to 1lev1 first.' };
	const started = Date.now();
	const bucket = def.tier === 'read' ? 'read' : 'write';
	const limit = consume(mcp.keyId ?? `user:${mcp.userId}`, bucket);
	const done = (outcome: string) =>
		(def.tier !== 'read' || outcome !== 'ok') &&
		audit({ keyId: mcp.keyId, userId: mcp.userId, tool: name, tier: def.tier, outcome, ms: Date.now() - started });
	if (!limit.ok) {
		done('rateLimited');
		return { ok: false, error: 'rateLimited', message: `Too many calls. Try again in ${limit.retryAfterSeconds}s.` };
	}
	if (!towerConfigured()) {
		done('notConfigured');
		return NOT_CONFIGURED;
	}
	const fetchFn = mcp.fetchInstance ?? fetch;
	try {
		const db = await towerDb();
		const who = await member(mcp.userId, fetchFn);
		const user = await towerUserFor(db, { levId: mcp.userId, name: who.name });
		const ctx: TowerCtx = {
			db,
			user,
			myRikmas: async () => (await member(mcp.userId, fetchFn)).rikmas,
			bridge: bridgeFor(mcp.userId, mcp.lang ?? 'en', fetchFn),
			siteUrl: towerSiteUrl(),
			levUrl: LEV_SITE,
			locale: towerLocale(mcp.lang)
		};
		const result = await runTowerTool(def.name, ctx, dropNulls(input));
		done('error' in result ? `refused:${result.error}` : 'ok');
		return result;
	} catch (e) {
		const code = (e as { towerCode?: string })?.towerCode;
		if (code) {
			done(`refused:${code}`);
			return { ok: false, error: code, message: 'The rikma did not accept the request.' };
		}
		console.error(`[MCP tower] ${name} failed:`, e);
		done('error');
		return { ok: false, error: 'towerUnavailable', message: 'Ivory Tower could not be reached. Try again in a moment.' };
	}
}

/**
 * Ivory Tower's tools as Mastra tools. `prefix` is for a server that serves
 * several sites (`tower_getNode`); /api/mcp/tower serves them bare.
 */
export function towerMcpTools(opts: { prefix?: boolean } = {}): Record<string, ReturnType<typeof createTool>> {
	const out: Record<string, ReturnType<typeof createTool>> = {};
	for (const def of TOWER_TOOLS) {
		const name = opts.prefix ? TOWER_PREFIX + def.name : def.name;
		out[name] = createTool({
			id: name,
			description: def.description,
			inputSchema: toZod(def.inputSchema) as z.ZodObject<any>,
			mcp: { annotations: { ...mcpAnnotations({ tier: def.tier === 'write' ? 'selfWrite' : def.tier, title: def.title }) } },
			execute: async (input: unknown) => callTower(def, name, input)
		});
	}
	return out;
}
