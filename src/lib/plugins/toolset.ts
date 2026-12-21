/**
 * What is on in a rikma, and what a proposal would change — pure.
 */
import { BUILTIN_PLUGINS, builtinPlugin, pluginOfTool, isStorePlugin } from './builtin';
import { CUSTOM_KEY, MAX_CUSTOM_TOOLS, normalizeCustom } from './custom';
import { CATALOG_KEY, normalizeCatalogEntry, sameEntry } from './catalog';
import { isCatalogOp, type CatalogPlugin, type CustomPlugin, type FramedTool, type PluginChange, type PluginInstall, type Toolset } from './types';

/**
 * No row ⇒ the plugin's default, so a rikma that never chose keeps what it had.
 *
 * `catalog` is the shared catalog (listed and suspended plugins). A catalog
 * plugin the rikma added is on only while its row is active AND the catalog
 * still lists it: a suspended one is off everywhere, and one the catalog does
 * not answer for (unreadable, or gone) is off too — its page comes from there.
 */
export function resolveToolset(installs: readonly PluginInstall[], catalog: readonly CatalogPlugin[] = []): Toolset {
  const byKey = new Map(installs.map((i) => [i.key, i]));
  const listed = new Map(catalog.map((c) => [c.key, c]));
  const off = BUILTIN_PLUGINS.filter((p) => {
    const row = byKey.get(p.key);
    return row ? row.status !== 'active' : p.byDefault === 'off';
  }).map((p) => p.key);
  const custom = installs.flatMap((i): FramedTool[] => {
    if (CATALOG_KEY.test(i.key)) {
      const c = listed.get(i.key);
      if (!c) return [];
      const suspended = c.state !== 'active';
      return [
        {
          kind: 'custom',
          key: c.key,
          name: c.name,
          description: c.description,
          page: c.page,
          door: c.door,
          from: 'catalog',
          icon: c.icon,
          suspended,
          on: i.status === 'active' && !suspended
        }
      ];
    }
    const m = normalizeCustom(i.manifest);
    return m && m.key === i.key ? [{ ...m, on: i.status === 'active' }] : [];
  });
  // Only what every member may see crosses to the client: no row id, no registrant.
  const visible = catalog
    .filter((c) => c.state !== 'pending')
    .map(({ kind, key, name, description, page, icon, door, source, state }) => ({ kind, key, name, description, page, icon, door, source, state }));
  return { off, custom, catalog: visible };
}

/**
 * The answer when a rikma's tools could not be read: everything that comes with
 * a rikma is on, and nothing from the store is.
 */
export const unreadToolset = (): Toolset => resolveToolset([]);

export function isPluginOn(set: Toolset, key: string): boolean {
  if (builtinPlugin(key)) return !set.off.includes(key);
  return set.custom.some((c) => c.key === key && c.on);
}

/** Core tools are always on; `x/<key>` is a custom tool. */
export function isToolOn(set: Toolset, tool: string): boolean {
  const key = tool.startsWith('x/') ? tool.slice(2) : pluginOfTool(tool);
  return key === null || isPluginOn(set, key);
}

export const customTool = (set: Toolset, tool: string): FramedTool | null =>
  tool.startsWith('x/') ? (set.custom.find((c) => c.key === tool.slice(2)) ?? null) : null;

/** The catalog plugin of a key, as this rikma sees the catalog. */
export const catalogPlugin = (set: Toolset, key: string): CatalogPlugin | null =>
  set.catalog?.find((c) => c.key === key) ?? null;

const MAX_CHANGES = 30;

/**
 * A proposal's steps as they may be stored; null when one of them is not valid.
 * One step per key — the last one said wins.
 */
export function normalizeChanges(raw: unknown): PluginChange[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_CHANGES) return null;
  const out = new Map<string, PluginChange>();
  for (const r of raw) {
    const key = typeof r?.key === 'string' ? r.key : '';
    if (r?.op === 'add') {
      const manifest = normalizeCustom({ ...(r.manifest ?? {}), key });
      if (!manifest) return null;
      out.set(key, { op: 'add', key, manifest });
    } else if (r?.op === 'on' || r?.op === 'off') {
      if (!builtinPlugin(key) && !CUSTOM_KEY.test(key) && !CATALOG_KEY.test(key)) return null;
      out.set(key, { op: r.op, key });
    } else if (r?.op === 'list') {
      const entry = normalizeCatalogEntry({ ...(r.entry ?? {}), key });
      if (!entry) return null;
      out.set(key, { op: 'list', key, entry });
    } else if (r?.op === 'suspend' || r?.op === 'restore') {
      if (!CATALOG_KEY.test(key)) return null;
      out.set(key, { op: r.op, key });
    } else return null;
  }
  return [...out.values()].sort((a, b) => (a.key < b.key ? -1 : 1));
}

/** Does the proposal touch the catalog (which only the catalog rikma may)? */
export const touchesCatalog = (changes: readonly PluginChange[]): boolean => changes.some(isCatalogOp);

const sameCustom = (a: CustomPlugin, b: CustomPlugin) =>
  a.name === b.name && a.description === b.description && a.page === b.page && a.door === b.door;

/** The steps that still change something in this rikma. */
export function effectiveChanges(set: Toolset, changes: readonly PluginChange[]): PluginChange[] {
  return changes.filter((c) => {
    if (c.op === 'list') {
      const now = catalogPlugin(set, c.key);
      return !now || now.state !== 'active' || !sameEntry(now, c.entry);
    }
    if (c.op === 'suspend') return catalogPlugin(set, c.key)?.state === 'active';
    if (c.op === 'restore') return catalogPlugin(set, c.key)?.state === 'suspended';
    if (c.op === 'add') {
      const now = set.custom.find((x) => x.key === c.key);
      return !now || !now.on || !sameCustom(now, c.manifest);
    }
    if (CATALOG_KEY.test(c.key)) {
      // Added from the catalog: only a plugin the catalog lists may be turned on.
      if (c.op === 'on') return !isPluginOn(set, c.key) && catalogPlugin(set, c.key)?.state === 'active';
      return set.custom.some((x) => x.key === c.key && x.on);
    }
    if (!builtinPlugin(c.key) && !set.custom.some((x) => x.key === c.key)) return false;
    return isPluginOn(set, c.key) !== (c.op === 'on');
  });
}

/** Would the rikma hold more custom tools than it may? */
export function tooManyCustom(set: Toolset, changes: readonly PluginChange[]): boolean {
  const keys = new Set(set.custom.filter((c) => c.on).map((c) => c.key));
  for (const c of changes) {
    if (builtinPlugin(c.key) || isCatalogOp(c)) continue;
    if (c.op === 'off') keys.delete(c.key);
    else keys.add(c.key);
  }
  return keys.size > MAX_CUSTOM_TOOLS;
}

/**
 * A proposal in words, one line a step. `tr` is `$t`; a custom tool's name is
 * the member's own, and `set` names one that is only switched on or off.
 */
export function describeChange(
  tr: (key: string, vars?: Record<string, unknown>) => string,
  change: PluginChange,
  set?: Toolset | null
): string {
  const name =
    change.op === 'add'
      ? change.manifest.name
      : change.op === 'list'
        ? change.entry.name
        : builtinPlugin(change.key)
          ? tr(`moach.layout.${builtinPlugin(change.key)!.tools[0]}`)
          : (set?.custom.find((c) => c.key === change.key)?.name ??
            set?.catalog?.find((c) => c.key === change.key)?.name ??
            change.key);
  // Adding a catalog plugin reads "add from the catalog", not "bring back".
  const fromCatalog = CATALOG_KEY.test(change.key) && !set?.custom.some((c) => c.key === change.key);
  const op = change.op !== 'on' ? change.op : fromCatalog ? 'install' : isStorePlugin(change.key) ? 'fromStore' : 'on';
  const text = tr(`moach.tools.change.${op}`, { name });
  if (change.op === 'add') return `${text} (${new URL(change.manifest.page).hostname})`;
  if (change.op === 'list') return `${text} (${new URL(change.entry.page).hostname})`;
  return text;
}
