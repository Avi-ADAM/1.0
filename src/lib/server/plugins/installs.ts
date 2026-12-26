/**
 * What tools a rikma has, read and changed (docs/inprogress/PLAN_PLUGINS.md).
 *
 * Reading never takes a tool away by accident: a backend that does not have the
 * collection yet, or does not answer, reads as "nothing was put away, nothing
 * was added" — the rikma as it always was. Changing is strict, and has one path: `applyChanges`,
 * called by the last signature, by silence and by a rikma of one alike.
 */
import { resolveToolset, effectiveChanges, normalizeChanges, tooManyCustom, touchesCatalog, unreadToolset } from '$lib/plugins/toolset';
import { STORE_PLUGINS } from '$lib/plugins/builtin';
import { normalizeCustom } from '$lib/plugins/custom';
import { CATALOG_KEY } from '$lib/plugins/catalog';
import { isCatalogOp, type PluginChange, type PluginInstall, type Toolset } from '$lib/plugins/types';
import { applyCatalogChanges, isCatalogRikma, readCatalog, readCatalogRows } from './catalog';

/** Runs a qid as the service account. */
export type Run = (qid: string, vars: Record<string, unknown>) => Promise<any>;

/** Each web process keeps its own copy, so a change reaches the others within this. */
const TTL_MS = 60_000;
/** After a refusal: ask again soon, without asking on every call. */
const FAILED_TTL_MS = 15_000;
const MAX_ENTRIES = 2000;

const cache = new Map<string, { set: Toolset; until: number }>();

function remember(key: string, set: Toolset, ttl: number): Toolset {
  if (cache.size >= MAX_ENTRIES) cache.clear();
  cache.set(key, { set, until: Date.now() + ttl });
  return set;
}

export function clearToolsetCache(projectId?: string): void {
  if (projectId) cache.delete(String(projectId));
  else cache.clear();
}

function toInstall(row: any): PluginInstall | null {
  const a = row?.attributes ?? {};
  if (!row?.id || !a.pluginKey) return null;
  return {
    id: String(row.id),
    key: String(a.pluginKey),
    status: a.state === 'removed' ? 'removed' : 'active',
    manifest: a.manifest ? normalizeCustom({ ...a.manifest, key: a.pluginKey }) : null
  };
}

/** The install rows. Throws when the backend refuses — the write path must know. */
export async function readInstalls(run: Run, projectId: string): Promise<PluginInstall[]> {
  const res = await run('pluginInstallsOfProject', { pid: String(projectId) });
  const rows = res?.data?.pluginInstalls?.data;
  if (!Array.isArray(rows)) throw new Error('plugin installs unreadable');
  return rows.map(toInstall).filter((i: PluginInstall | null): i is PluginInstall => !!i);
}

/** What is on in a rikma. Never throws. `fresh` skips the cache (a page the member just changed). */
export async function readToolset(run: Run, projectId: string, opts: { fresh?: boolean } = {}): Promise<Toolset> {
  const key = String(projectId);
  const hit = cache.get(key);
  if (!opts.fresh && hit && hit.until > Date.now()) return hit.set;
  try {
    const [installs, catalog] = await Promise.all([readInstalls(run, key), readCatalog(run)]);
    return remember(key, resolveToolset(installs, catalog ?? []), TTL_MS);
  } catch (e) {
    console.warn('[plugins] toolset unreadable — the rikma as it came:', { projectId: key, error: (e as Error)?.message });
    return remember(key, unreadToolset(), FAILED_TTL_MS);
  }
}

/**
 * Write the steps that still change something. One row a plugin: the row is
 * updated, never deleted, so a tool that comes back comes back as it was.
 */
export async function applyChanges(
  run: Run,
  projectId: string,
  raw: unknown,
  by: { userId?: string | null; decisionId?: string | null } = {},
  now = new Date()
): Promise<PluginChange[]> {
  const changes = normalizeChanges(raw);
  if (!changes) throw new Error(`rikma ${projectId}: not a valid plugin change`);
  if (touchesCatalog(changes) && !isCatalogRikma(projectId)) {
    throw new Error(`rikma ${projectId}: only the catalog rikma changes the catalog`);
  }
  const installs = await readInstalls(run, projectId);
  // The catalog is read (strictly) only when a step is about it: whether a
  // plugin may be added, or what the catalog rikma changes.
  const catalog = changes.some((c) => CATALOG_KEY.test(c.key)) ? await readCatalogRows(run) : [];
  const set = resolveToolset(installs, catalog);
  const todo = effectiveChanges(set, changes);
  if (tooManyCustom(set, todo)) throw new Error(`rikma ${projectId}: too many custom tools`);
  const rowOf = new Map(installs.map((i) => [i.key, i]));
  const done: PluginChange[] = [];
  try {
    const catalogSteps = todo.filter(isCatalogOp);
    if (catalogSteps.length) {
      done.push(...(await applyCatalogChanges(run, catalogSteps, { decisionId: by.decisionId }, now)));
      // A suspension reaches every rikma: no rikma keeps an old answer.
      clearToolsetCache();
    }
    for (const c of todo) {
      if (isCatalogOp(c)) continue;
      const data: Record<string, unknown> = {
        state: c.op === 'off' ? 'removed' : 'active',
        changedAt: now.toISOString(),
        ...(c.op === 'add' ? { manifest: c.manifest } : {}),
        ...(by.decisionId ? { decision: String(by.decisionId) } : {}),
        ...(by.userId ? { installedBy: String(by.userId) } : {})
      };
      const row = rowOf.get(c.key);
      if (row) await run('pluginInstallUpdate', { id: row.id, data });
      else await run('pluginInstallCreate', { data: { ...data, project: String(projectId), pluginKey: c.key } });
      done.push(c);
    }
  } finally {
    clearToolsetCache(projectId);
  }
  return done;
}

/** The approved `plugin` Decision → the rikma's tools. Both consent paths call this. */
export async function applyPluginDecision(run: Run, decisionId: string, projectId: string): Promise<PluginChange[]> {
  const res = await run('pluginDecisionRead', { id: String(decisionId) });
  const a = res?.data?.decision?.data?.attributes;
  if (a?.kind !== 'plugin') throw new Error(`decision ${decisionId} is not a plugin change`);
  if (!(a.projects?.data ?? []).some((p: any) => String(p.id) === String(projectId))) {
    throw new Error(`decision ${decisionId} is not of rikma ${projectId}`);
  }
  return applyChanges(run, projectId, a.pluginChange, { decisionId });
}

/**
 * The member's rikmas that put one built-in tool away, in one read — for a
 * screen that holds cards from several rikmas at once (the lev). Never throws:
 * unread is "nobody put it away", and the server still guards the actions.
 */
export async function rikmasWithout(run: Run, userId: string, plugin: string): Promise<string[]> {
  try {
    const rows = (await run('pluginChoicesOfUser', { uid: String(userId) }))?.data?.pluginInstalls?.data ?? [];
    return rows
      .filter((r: any) => r?.attributes?.pluginKey === plugin && r.attributes.state === 'removed' && r.attributes.project?.data?.id)
      .map((r: any) => String(r.attributes.project.data.id));
  } catch (e) {
    console.warn('[plugins] put-away tools unreadable — nothing is hidden:', { plugin, error: (e as Error)?.message });
    return [];
  }
}

// ── The MCP tool list of one member ──────────────────────────────────────────

const offCache = new Map<string, { off: Set<string>; until: number }>();

const STORE_KEYS = STORE_PLUGINS.map((p) => p.key);

/**
 * Plugins that are off in every rikma in question: the key's own rikmas when it
 * is limited to some, else all the member's. A plugin that comes with a rikma is
 * off where somebody put it away; a store plugin is off until one of the rikmas
 * added it. Never throws: when it cannot be read nothing that came with the
 * rikma is hidden, and nothing from the store is shown.
 */
export async function pluginsOffEverywhere(run: Run, userId: string, keyProjects?: string[]): Promise<Set<string>> {
  if (keyProjects?.length) {
    const sets = await Promise.all(keyProjects.map((p) => readToolset(run, String(p))));
    return new Set(sets[0].off.filter((k) => sets.every((s) => s.off.includes(k))));
  }
  const hit = offCache.get(userId);
  if (hit && hit.until > Date.now()) return hit.off;
  let off = new Set<string>(STORE_KEYS);
  let ttl = TTL_MS;
  try {
    const data = (await run('pluginChoicesOfUser', { uid: String(userId) }))?.data;
    const mine = (data?.usersPermissionsUser?.data?.attributes?.projects_1s?.data ?? []).map((p: any) => String(p.id));
    const where = new Map<string, Set<string>>();
    const added = new Set<string>();
    for (const row of data?.pluginInstalls?.data ?? []) {
      const key = row?.attributes?.pluginKey;
      const pid = row?.attributes?.project?.data?.id;
      if (!key || !pid) continue;
      if (row.attributes.state === 'active') {
        added.add(key);
        continue;
      }
      if (!where.has(key)) where.set(key, new Set());
      where.get(key)!.add(String(pid));
    }
    const away = mine.length ? [...where].filter(([, pids]) => mine.every((p: string) => pids.has(p))).map(([k]) => k) : [];
    off = new Set([...away.filter((k) => !STORE_KEYS.includes(k)), ...STORE_KEYS.filter((k) => !added.has(k))]);
  } catch (e) {
    console.warn('[plugins] chosen tools unreadable — the store stays hidden:', (e as Error)?.message);
    ttl = FAILED_TTL_MS;
  }
  if (offCache.size >= MAX_ENTRIES) offCache.clear();
  offCache.set(userId, { off, until: Date.now() + ttl });
  return off;
}
