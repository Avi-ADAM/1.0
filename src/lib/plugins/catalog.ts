/**
 * The shared plugin catalog — pure (docs/inprogress/PLAN_PLUGINS.md, "The catalog").
 *
 * A developer registers a plugin once, by its page. It is listed only when the
 * catalog rikma (rikma 1) agrees, and from then on any rikma adds it from its
 * tools screen with the same decision as any other tool. The catalog rikma can
 * suspend a plugin that misbehaves: that turns it off in every rikma at once.
 *
 * An entry is checked when it is registered, when it is proposed and when it is
 * applied: a Decision row is JSON somebody once wrote.
 */
import { customPageUrl } from './custom';
import { PLUGIN_DOORS, type CatalogEntry, type CatalogPlugin, type CatalogState, type PluginDoor } from './types';

/** Catalog keys never meet a built-in (`kanban`) or a custom (`c-…`) one. */
export const CATALOG_KEY = /^p-[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/;

const MAX_NAME = 60;
const MAX_DESCRIPTION = 300;
const MAX_URL = 1000;
/** How many registrations one person may have waiting for the catalog rikma at once. */
export const MAX_PENDING_PER_USER = 3;

/** What a developer types as the plugin's short name → its key, or null. */
export function catalogKey(slug: unknown): string | null {
  if (typeof slug !== 'string') return null;
  const s = slug.trim().toLowerCase().replace(/^p-/, '');
  const key = `p-${s}`;
  return CATALOG_KEY.test(key) ? key : null;
}

/** An https address anywhere (a picture, a page about the plugin), or null. */
function httpsUrl(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.trim() || raw.length > MAX_URL) return null;
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:' && !u.username && !u.password ? u.toString() : null;
  } catch {
    return null;
  }
}

const line = (v: unknown, max: number): string =>
  (typeof v === 'string' ? v : '').replace(/\s+/g, ' ').trim().slice(0, max);

/** A catalog entry as it may be stored, or null. The page follows the same rule as a custom tool's. */
export function normalizeCatalogEntry(raw: unknown): CatalogEntry | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const key = typeof r.key === 'string' && CATALOG_KEY.test(r.key) ? r.key : null;
  const name = line(r.name, MAX_NAME);
  const page = customPageUrl(r.page);
  if (!key || !name || !page) return null;
  const door = (PLUGIN_DOORS as readonly unknown[]).includes(r.door) ? (r.door as PluginDoor) : null;
  return {
    kind: 'catalog',
    key,
    name,
    description: line(r.description, MAX_DESCRIPTION),
    page,
    icon: httpsUrl(r.icon),
    door,
    source: httpsUrl(r.source)
  };
}

const STATES: readonly CatalogState[] = ['pending', 'active', 'suspended'];

/** A row of the `plugin` collection → a catalog plugin, or null when it is not a valid one. */
export function catalogFromRow(row: any): (CatalogPlugin & { id: string }) | null {
  const a = row?.attributes ?? {};
  const entry = normalizeCatalogEntry(a);
  if (!row?.id || !entry) return null;
  const state = STATES.includes(a.state) ? (a.state as CatalogState) : 'pending';
  return { ...entry, state, id: String(row.id) };
}

export const sameEntry = (a: CatalogEntry, b: CatalogEntry): boolean =>
  a.name === b.name &&
  a.description === b.description &&
  a.page === b.page &&
  a.icon === b.icon &&
  a.door === b.door &&
  a.source === b.source;
