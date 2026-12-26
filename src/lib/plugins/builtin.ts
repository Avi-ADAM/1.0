/**
 * The built-in tools, sorted into core and plugins (PLAN_PLUGINS §1).
 *
 * Core is what a rikma is not a rikma without, and it cannot be put away. Every
 * other tool is a plugin. `plugins.test.ts` fails when a moach tool is in
 * neither list, or a manifest names an MCP tool or an action that does not exist.
 *
 * A plugin with `store` is one a rikma adds from /plugins; how to write one is
 * docs/HOWTO_ADD_PLUGIN.md.
 */
import type { BuiltinPlugin } from './types';

export const CORE_TOOLS: readonly string[] = [
  'main', 'docs', 'context',
  'votes', 'wishes', 'archive',
  'progress', 'acts', 'timers',
  // Many MCP tools and the create screen lean on processes.
  'processes',
  // The shop's front lives inside "sales"; whether it becomes a plugin is an
  // open question (PLAN_PLUGINS §7, question 4).
  'sales', 'split', 'ledger', 'stakes',
  // The rikma's side of the concierge: the wishes it could answer.
  'demand',
  'open', 'resources',
  // Switching this page off would not switch off the keys it made.
  'api',
  'edit', 'look',
  // The screen that puts the others away.
  'tools'
];

export const BUILTIN_PLUGINS: readonly BuiltinPlugin[] = [
  { kind: 'builtin', key: 'kanban', tools: ['kanban'], byDefault: 'on' },
  { kind: 'builtin', key: 'gantt', tools: ['gantt'], byDefault: 'on' },
  { kind: 'builtin', key: 'chains', tools: ['chains'], byDefault: 'on' },
  { kind: 'builtin', key: 'shifts', tools: ['shifts'], byDefault: 'on' },
  {
    kind: 'builtin',
    key: 'stipend',
    tools: ['stipend'],
    // Publishing the need of an approved program is part of that program, so it is not here.
    startActions: ['proposeStipendProgram', 'proposeStipendPledge'],
    byDefault: 'on'
  },
  {
    kind: 'builtin',
    key: 'prospects',
    tools: ['prospects'],
    mcpTools: [
      'listRikmaProspectsTool',
      'getRikmaProspectTool',
      'addRikmaProspectsTool',
      'updateRikmaProspectTool',
      'submitProspectResearchTool',
      'submitProspectMessageTool',
      'logProspectActivityTool'
    ],
    startActions: ['growthImportProspects'],
    byDefault: 'on'
  },
  { kind: 'builtin', key: 'code', tools: ['code'], startActions: ['syncProjectRepos'], byDefault: 'on' },

  // ── The store: added by a rikma that wants it, off for everyone else ──
  {
    kind: 'builtin',
    key: 'events',
    tools: ['events'],
    // Its pages, sign-ups and reminders never ask: an event that is out keeps running.
    startActions: ['proposeEvent'],
    byDefault: 'off',
    store: { shelf: 'reach', author: '1lev1', glyph: 'calendar', door: 'people', adds: ['page', 'signup', 'reminders', 'room', 'leads', 'decisions'] }
  },
  {
    kind: 'builtin',
    key: 'promo',
    tools: ['promo'],
    mcpTools: [
      'getPromoOverviewTool',
      'listPromoItemsTool',
      'getPromoItemTool',
      'savePromoItemTool',
      'proposePromoItemTool',
      'savePromoPublicationsTool',
      'logPromoStatsTool',
      'refreshPromoYoutubeTool'
    ],
    // Its records go through `saveHostedRecords`, which checks the plugin itself.
    startActions: ['refreshPromoYoutube'],
    byDefault: 'off',
    store: { shelf: 'reach', author: '1lev1', glyph: 'broadcast', door: 'people', adds: ['board', 'decisions', 'publications', 'growth', 'agents'] }
  }
];

/** What the store offers, and what comes with every rikma. */
export const STORE_PLUGINS: readonly BuiltinPlugin[] = BUILTIN_PLUGINS.filter((p) => p.store);
export const INCLUDED_PLUGINS: readonly BuiltinPlugin[] = BUILTIN_PLUGINS.filter((p) => !p.store);
export const isStorePlugin = (key: string): boolean => STORE_PLUGINS.some((p) => p.key === key);

const BY_KEY = new Map(BUILTIN_PLUGINS.map((p) => [p.key, p]));
const index = (pick: (p: BuiltinPlugin) => readonly string[] | undefined) =>
  new Map(BUILTIN_PLUGINS.flatMap((p) => (pick(p) ?? []).map((id) => [id, p.key] as const)));

const BY_TOOL = index((p) => p.tools);
const BY_MCP_TOOL = index((p) => p.mcpTools);
const BY_ACTION = index((p) => p.startActions);

export const builtinPlugin = (key: string): BuiltinPlugin | null => BY_KEY.get(key) ?? null;
/** The plugin a moach tool / MCP tool / action belongs to; null = core. */
export const pluginOfTool = (tool: string): string | null => BY_TOOL.get(tool) ?? null;
export const pluginOfMcpTool = (name: string): string | null => BY_MCP_TOOL.get(name) ?? null;
export const pluginOfAction = (key: string): string | null => BY_ACTION.get(key) ?? null;
