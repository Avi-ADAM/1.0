/**
 * What the store page knows about a member: their rikmas, and where each store
 * plugin stands in every one of them.
 */
import { STORE_PLUGINS } from '$lib/plugins/builtin';
import { normalizeChanges } from '$lib/plugins/toolset';
import type { Run } from './installs';

export interface StoreRikma {
  id: string;
  name: string;
  /** Alone in it: adding takes effect at once, with nobody to ask. */
  solo: boolean;
  /** Store plugins that are on here. */
  on: string[];
  /** Store plugins a standing proposal is about, and which proposal. */
  onTable: Record<string, string>;
}

/** Null when it cannot be read: the store is still shown, only without "add". */
export async function readStoreRikmas(run: Run, userId: string): Promise<StoreRikma[] | null> {
  const res = await run('pluginStoreOfUser', { uid: String(userId) }).catch(() => null);
  const rikmas = res?.data?.usersPermissionsUser?.data?.attributes?.projects_1s?.data;
  const rows = res?.data?.pluginInstalls?.data;
  if (!Array.isArray(rikmas) || !Array.isArray(rows)) return null;
  const inStore = new Set(STORE_PLUGINS.map((p) => p.key));

  const on = new Map<string, Set<string>>();
  for (const r of rows) {
    const { pluginKey: key, state, project } = r?.attributes ?? {};
    const pid = project?.data?.id;
    if (!pid || state !== 'active' || !inStore.has(key)) continue;
    on.set(String(pid), (on.get(String(pid)) ?? new Set()).add(key));
  }
  const table = new Map<string, Record<string, string>>();
  for (const d of res?.data?.decisions?.data ?? []) {
    const keys = (normalizeChanges(d?.attributes?.pluginChange) ?? []).map((c) => c.key).filter((k) => inStore.has(k));
    for (const p of d?.attributes?.projects?.data ?? []) {
      const known = table.get(String(p.id)) ?? {};
      for (const k of keys) known[k] = String(d.id);
      table.set(String(p.id), known);
    }
  }
  return rikmas.map((p: any) => ({
    id: String(p.id),
    name: String(p.attributes?.projectName ?? ''),
    solo: (p.attributes?.user_1s?.data ?? []).length <= 1,
    on: [...(on.get(String(p.id)) ?? [])],
    onTable: table.get(String(p.id)) ?? {}
  }));
}
