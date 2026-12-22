/**
 * What a member who is asked about a tool is told about it — pure.
 *
 * A proposal's step says only `{ op, key }`. Whoever votes on it needs to know
 * what the thing is, so each step is resolved to the words that already describe
 * it: a store plugin's page, the moach's own menu, or what its author wrote.
 */
import { builtinPlugin } from './builtin';
import type { PluginChange, StoreListing, Toolset } from './types';

/** A store plugin's public page. */
export const storePath = (key: string): string => `/plugins/${key}`;
/** A catalog plugin has no page of its own: its place on the store's front. */
export const outsidePath = (key: string): string => `/plugins#${key}`;

export type PluginAbout =
  /** Its words are `store.p.<key>.*`. */
  | { from: 'store'; key: string; tool: string; listing: StoreListing; href: string }
  /** Comes with every rikma. Its words are `moach.nav.desc.<tool>`. */
  | { from: 'included'; tool: string }
  /** Runs on somebody else's address; described by whoever added it. */
  | {
      from: 'outside';
      description: string;
      page: string;
      icon: string | null;
      source: string | null;
      /** Where it stands in the store, when the catalog lists it. */
      href: string | null;
    };

/** Null when nothing is known about it (a tool that is gone from the rikma). */
export function aboutChange(change: PluginChange, set?: Toolset | null): PluginAbout | null {
  const builtin = builtinPlugin(change.key);
  if (builtin) {
    const tool = builtin.tools[0];
    return builtin.store
      ? { from: 'store', key: builtin.key, tool, listing: builtin.store, href: storePath(builtin.key) }
      : { from: 'included', tool };
  }
  const listed = set?.catalog?.find((c) => c.key === change.key) ?? null;
  const href = listed?.state === 'active' ? outsidePath(listed.key) : null;
  // The terms being voted on, not the ones that hold today.
  if (change.op === 'list') {
    const { description, page, icon, source } = change.entry;
    return { from: 'outside', description, page, icon, source, href };
  }
  if (change.op === 'add') {
    const { description, page } = change.manifest;
    return { from: 'outside', description, page, icon: null, source: null, href: null };
  }
  if (listed) {
    const { description, page, icon, source } = listed;
    return { from: 'outside', description, page, icon, source, href };
  }
  const own = set?.custom.find((c) => c.key === change.key);
  return own ? { from: 'outside', description: own.description, page: own.page, icon: own.icon ?? null, source: null, href: null } : null;
}
