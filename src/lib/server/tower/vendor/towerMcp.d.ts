/**
 * Types for the vendored Ivory Tower bundle (towerMcp.js, built by
 * `npm run tower:sync`). They mirror Ivory-Tower's src/lib/server/mcp/types.ts
 * and db.ts — keep them in step when that changes.
 */

export interface TowerDb {
	query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
	exec(sql: string): Promise<void>;
	transaction<T>(fn: (tx: TowerDb) => Promise<T>): Promise<T>;
	close(): Promise<void>;
}

export interface TowerUser {
	id: string;
	name: string;
}

export interface TowerRikma {
	id: string;
	name: string;
}

export interface RikmaBridge {
	openMission(p: { rikmaId: string; name: string; descripHtml: string }): Promise<{
		externalId: string;
		externalType: string;
		missionId: string | null;
	}>;
	startProcess(p: { rikmaId: string; name: string; description: string }): Promise<{ externalId: string; externalType: string }>;
}

export interface TowerCtx {
	db: TowerDb;
	user: TowerUser;
	myRikmas(): Promise<TowerRikma[]>;
	bridge?: RikmaBridge | null;
	siteUrl: string;
	levUrl?: string;
	locale?: 'he' | 'en' | 'ru';
}

export type JsonSchema =
	| { type: 'string'; description?: string; enum?: readonly string[]; maxLength?: number; minLength?: number }
	| { type: 'integer'; description?: string; minimum?: number; maximum?: number }
	| { type: 'boolean'; description?: string }
	| { type: 'array'; description?: string; items: JsonSchema; minItems?: number; maxItems?: number }
	| {
			type: 'object';
			description?: string;
			properties: Record<string, JsonSchema>;
			required?: readonly string[];
			additionalProperties?: false;
	  };

export type ObjectSchema = Extract<JsonSchema, { type: 'object' }>;
export type TowerTier = 'read' | 'write' | 'prepare';

export interface TowerToolDef {
	name: string;
	title: string;
	tier: TowerTier;
	description: string;
	inputSchema: ObjectSchema;
}

export type TowerResult = { ok: true; data: unknown } | { ok: false; error: string; message: string };

export const TOWER_TOOLS: readonly TowerToolDef[];
export const TOWER_PREFIX: string;
export const TOWER_INSTRUCTIONS: string;
export function towerTool(name: string): TowerToolDef | undefined;
export function runTowerTool(name: string, ctx: TowerCtx, input: unknown): Promise<TowerResult>;
export function towerUserFor(db: TowerDb, lev: { levId: string; name: string }): Promise<TowerUser>;
export function createPostgresDb(connectionString: string): Promise<TowerDb>;
