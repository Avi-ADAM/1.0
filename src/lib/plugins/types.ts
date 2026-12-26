/**
 * A rikma's tools as plugins (docs/inprogress/PLAN_PLUGINS.md).
 *
 * A plugin is a manifest: what it adds to a rikma. A `builtin` one points at
 * code that is already in this repo; a `custom` one is the rikma's own tool —
 * a page on somebody else's server, shown inside the rikma.
 */

/** The doors of the moach a tool may stand behind ($lib/moach/nav). */
export const PLUGIN_DOORS = ['pulse', 'agree', 'doing', 'value', 'people'] as const;
export type PluginDoor = (typeof PLUGIN_DOORS)[number];

export interface BuiltinPlugin {
  kind: 'builtin';
  /** Stable id, stored on the install row. Its words are `moach.plugins.<key>.*`. */
  key: string;
  /** Moach tools ($lib/moach/nav) that show only while the plugin is on. */
  tools: readonly string[];
  /** MCP tools (toolManifest keys) that answer only while the plugin is on. */
  mcpTools?: readonly string[];
  /**
   * Actions that START something new with the plugin. Only those are refused
   * while it is off: whatever is already running (a stipend being paid, a shift
   * somebody took, a registration) is a commitment, and putting a tool away
   * never strands one. So an action that answers, closes or pays is not listed.
   * Each takes a `projectId`: that is how the gate knows whose tool it is.
   */
  startActions?: readonly string[];
  /**
   * What a rikma with no row of its own has. Today every tool is on by default;
   * turning one into opt-in is this one word, after the rikmas that use it got
   * an install row.
   */
  byDefault: 'on' | 'off';
  /**
   * A store plugin: it does not come with a rikma, a rikma adds it from
   * /plugins. Always `byDefault: 'off'`. Its words are `store.p.<key>.*`.
   */
  store?: StoreListing;
}

/** The shelves of the store, in the order they stand. */
export const STORE_SHELVES = ['reach', 'work', 'money', 'knowledge'] as const;
export type StoreShelf = (typeof STORE_SHELVES)[number];

/**
 * How a store plugin is shown. Its code is in this repo and runs on this
 * server: whoever wrote it needs no server, no domain and no key of their own.
 * It got here through a reviewed pull request, which is what 1lev1 approves.
 */
export interface StoreListing {
  shelf: StoreShelf;
  /** Who wrote it, as shown. */
  author: string;
  /** Picks the drawing in the plugin's medallion ($lib/components/plugins/PluginGem). */
  glyph: 'broadcast' | 'calendar' | 'puzzle';
  /**
   * The door it stands behind once a rikma added it, next to the tools that were
   * always there. Left out when none fits: then it stands behind "plugins".
   */
  door?: PluginDoor;
  /** Keys of `store.p.<key>.adds.*`: what a rikma gets, one line each. */
  adds: readonly string[];
}

/** A rikma's own tool. Kept whole on its install row. */
export interface CustomPlugin {
  kind: 'custom';
  key: string;
  /** Written by a member, shown as written (no translation key). */
  name: string;
  description: string;
  /** https page, shown in a sandboxed frame at /moach/<id>/x/<key>. */
  page: string;
  /** Where in the moach it stands; null = behind the "plugins" door. */
  door: PluginDoor | null;
}

/**
 * A plugin of the shared catalog (the `plugin` collection of 1.0b). Anyone may
 * register one; it is listed only by a decision of the catalog rikma, and that
 * rikma can suspend it, which turns it off in every rikma that added it.
 * A rikma adds a listed plugin with an `on` step on its key — the same decision
 * as any other tool.
 */
export interface CatalogEntry {
  kind: 'catalog';
  /** `p-<slug>`, chosen once at registration. Never meets a built-in or custom key. */
  key: string;
  name: string;
  description: string;
  /** https page outside this site, shown in the same sandboxed frame as a custom tool. */
  page: string;
  /** https picture, or null. */
  icon: string | null;
  door: PluginDoor | null;
  /** Where to read about it or its code (https), or null. */
  source: string | null;
}

export type CatalogState = 'pending' | 'active' | 'suspended';

/** A catalog row as the server reads it. */
export type CatalogPlugin = CatalogEntry & { state: CatalogState };

/** One step of a proposal. A proposal carries several, and is answered as one. */
export type PluginChange =
  | { op: 'on'; key: string }
  | { op: 'off'; key: string }
  /** A new custom tool, or new terms for an existing one (same key). */
  | { op: 'add'; key: string; manifest: CustomPlugin }
  // ── The catalog: steps only the catalog rikma may propose ──
  /** List a registered plugin (or new terms for a listed one). */
  | { op: 'list'; key: string; entry: CatalogEntry }
  /** Turn a listed plugin off in every rikma, until it is restored. */
  | { op: 'suspend'; key: string }
  | { op: 'restore'; key: string };

export const CATALOG_OPS = ['list', 'suspend', 'restore'] as const;
export const isCatalogOp = (c: PluginChange): boolean => (CATALOG_OPS as readonly string[]).includes(c.op);

/** What a rikma's install rows say. */
export interface PluginInstall {
  id: string;
  key: string;
  status: 'active' | 'removed';
  manifest: CustomPlugin | null;
}

/**
 * A tool shown in a frame: the rikma's own, or a catalog plugin it added
 * (`from: 'catalog'`, with `suspended` when the catalog rikma turned it off).
 */
export type FramedTool = CustomPlugin & {
  on: boolean;
  from?: 'catalog';
  icon?: string | null;
  suspended?: boolean;
};

/** The answer every gate and screen asks for. Plain data: it crosses to the client. */
export interface Toolset {
  /** Built-in plugins that are off here. */
  off: string[];
  /** The tools in a frame — the rikma's own and the catalog plugins it added — on and off. */
  custom: FramedTool[];
  /** The catalog as every rikma sees it: listed and suspended plugins (never pending ones). */
  catalog: CatalogPlugin[];
}
