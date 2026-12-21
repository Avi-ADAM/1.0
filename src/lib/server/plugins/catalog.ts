/**
 * The shared plugin catalog, read and changed (docs/inprogress/PLAN_PLUGINS.md,
 * "The catalog").
 *
 * Reading is cached like a rikma's tools. When the catalog cannot be read, the
 * answer is null and every catalog plugin reads as off: its page comes from
 * here, and a suspension must not be skipped because the backend was slow.
 * Changing has one path, `applyCatalogChanges`, called only for a `plugin`
 * Decision of the catalog rikma — by the last signature or by silence.
 */
import { env } from '$env/dynamic/private';
import { catalogFromRow } from '$lib/plugins/catalog';
import type { CatalogPlugin, PluginChange } from '$lib/plugins/types';

export type Run = (qid: string, vars: Record<string, unknown>) => Promise<any>;
export type CatalogRow = CatalogPlugin & { id: string };

/** The rikma that decides what the catalog lists. Rikma 1 unless the server says otherwise. */
export function catalogRikma(): string {
  const v = String(env.PLUGIN_CATALOG_RIKMA ?? '').trim();
  return /^\d+$/.test(v) ? v : '1';
}

export const isCatalogRikma = (projectId: unknown): boolean => String(projectId) === catalogRikma();

const TTL_MS = 60_000;
const FAILED_TTL_MS = 15_000;
let cache: { rows: CatalogRow[] | null; until: number } | null = null;

export function clearCatalogCache(): void {
  cache = null;
}

/** Every catalog row (pending ones too). Throws when the backend refuses — the write path must know. */
export async function readCatalogRows(run: Run): Promise<CatalogRow[]> {
  const res = await run('pluginCatalogList', {});
  const rows = res?.data?.plugins?.data;
  if (!Array.isArray(rows)) throw new Error('plugin catalog unreadable');
  return rows.map(catalogFromRow).filter((r: CatalogRow | null): r is CatalogRow => !!r);
}

/** The catalog, or null when it cannot be read. Never throws. */
export async function readCatalog(run: Run, opts: { fresh?: boolean } = {}): Promise<CatalogRow[] | null> {
  if (!opts.fresh && cache && cache.until > Date.now()) return cache.rows;
  try {
    const rows = await readCatalogRows(run);
    cache = { rows, until: Date.now() + TTL_MS };
  } catch (e) {
    console.warn('[plugins] catalog unreadable — catalog plugins stay off:', (e as Error)?.message);
    cache = { rows: null, until: Date.now() + FAILED_TTL_MS };
  }
  return cache.rows;
}

/**
 * The catalog steps of an approved Decision of the catalog rikma, written.
 * `list` creates or updates the row and makes it active; `suspend` and
 * `restore` move a listed row. A step on a row that is not there is skipped
 * (and said in the log): the decision stands, the catalog just has nothing to change.
 */
export async function applyCatalogChanges(
  run: Run,
  changes: readonly PluginChange[],
  by: { decisionId?: string | null } = {},
  now = new Date()
): Promise<PluginChange[]> {
  const steps = changes.filter((c) => c.op === 'list' || c.op === 'suspend' || c.op === 'restore');
  if (!steps.length) return [];
  const rows = await readCatalogRows(run);
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const done: PluginChange[] = [];
  try {
    for (const c of steps) {
      const row = byKey.get(c.key);
      const stamp = {
        stateChangedAt: now.toISOString(),
        ...(by.decisionId ? { decision: String(by.decisionId) } : {})
      };
      if (c.op === 'list') {
        const { kind: _kind, ...entry } = c.entry;
        const data = { ...entry, state: 'active', ...stamp };
        if (row) await run('pluginCatalogUpdate', { id: row.id, data });
        else await run('pluginCatalogCreate', { data });
        done.push(c);
        continue;
      }
      const from = c.op === 'suspend' ? 'active' : 'suspended';
      if (!row || row.state !== from) {
        console.warn('[plugins] catalog step skipped — nothing to change:', { key: c.key, op: c.op, state: row?.state ?? null });
        continue;
      }
      await run('pluginCatalogUpdate', { id: row.id, data: { state: c.op === 'suspend' ? 'suspended' : 'active', ...stamp } });
      done.push(c);
    }
  } finally {
    clearCatalogCache();
  }
  return done;
}
