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
}

/** A rikma's own tool. Kept whole on its install row: there is no shared registry yet. */
export interface CustomPlugin {
  kind: 'custom';
  key: string;
  /** Written by a member, shown as written (no translation key). */
  name: string;
  description: string;
  /** https page, shown in a sandboxed frame at /moach/<id>/x/<key>. */
  page: string;
  /** Where in the moach it stands; null = only in "all tools". */
  door: PluginDoor | null;
}

/** One step of a proposal. A proposal carries several, and is answered as one. */
export type PluginChange =
  | { op: 'on'; key: string }
  | { op: 'off'; key: string }
  /** A new custom tool, or new terms for an existing one (same key). */
  | { op: 'add'; key: string; manifest: CustomPlugin };

/** What a rikma's install rows say. */
export interface PluginInstall {
  id: string;
  key: string;
  status: 'active' | 'removed';
  manifest: CustomPlugin | null;
}

/** The answer every gate and screen asks for. Plain data: it crosses to the client. */
export interface Toolset {
  /** Built-in plugins that are off here. */
  off: string[];
  /** The rikma's own tools, on and off. */
  custom: (CustomPlugin & { on: boolean })[];
}

export const EMPTY_TOOLSET: Toolset = { off: [], custom: [] };
