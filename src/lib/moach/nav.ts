/**
 * The moach navigation model, shared by both themes (personal and business).
 *
 * Five doors plus "conversations" replace the six tab groups. A plugin the rikma
 * added stands behind the door that suits it, like any other tool; "plugins" is
 * the door of those that named none. Every tool stays
 * the route it was (/moach/<id>/<tool>); only how a member reaches it changes.
 * Tools that belong to no door (settings, connections) are reached through the
 * "all tools" drawer, which lists every tool, with search.
 *
 * Labels are translation keys: `moach.layout.<tool>` for a tool's name,
 * `moach.nav.desc.<tool>` for its one line, `moach.nav.door.<door>` for a door.
 */

import { STORE_PLUGINS } from '$lib/plugins/builtin';
import { isToolOn } from '$lib/plugins/toolset';
import type { PluginDoor, Toolset } from '$lib/plugins/types';

export type DoorId = 'pulse' | 'agree' | 'chats' | 'doing' | 'value' | 'people' | 'plugins';
export type SectionId = Exclude<DoorId, 'chats'> | 'settings';
export type Section = { id: SectionId; tools: readonly string[] };

export type Door = {
  id: DoorId;
  /** The tools this door opens; empty for 'chats', which opens the conversations list. */
  tools: readonly string[];
};

/** What comes with every rikma, by door. */
const OWN_DOORS: readonly Door[] = [
  // The rikma's own state and material: overview, shared library, what agents are handed.
  { id: 'pulse', tools: ['main', 'docs', 'context'] },
  // Everything that waits for consent: open votes, incoming wishes, closed decisions.
  { id: 'agree', tools: ['votes', 'wishes', 'archive'] },
  { id: 'chats', tools: [] },
  { id: 'doing', tools: ['progress', 'acts', 'timers', 'kanban', 'gantt', 'processes', 'shifts', 'chains'] },
  { id: 'value', tools: ['sales', 'split', 'ledger', 'stakes', 'stipend', 'demand'] },
  // Reaching people: what the rikma is looking for, what it holds, possible customers.
  { id: 'people', tools: ['open', 'resources', 'prospects'] },
  // What the rikma added and no other door suits.
  { id: 'plugins', tools: [] }
];

/** The store plugins that stand behind this door; `null`: those that named none. */
const fromStore = (door: PluginDoor | null) => STORE_PLUGINS.filter((p) => (p.store?.door ?? null) === door).flatMap((p) => p.tools);

export const DOORS: readonly Door[] = OWN_DOORS.map((d) =>
  d.id === 'chats' ? d : { ...d, tools: [...d.tools, ...fromStore(d.id === 'plugins' ? null : d.id)] }
);

/** The drawer's sections, in order. 'settings' has no door. */
export const SECTIONS: readonly Section[] = [
  ...DOORS.filter((d) => d.id !== 'chats').map((d) => ({ id: d.id as SectionId, tools: d.tools })),
  { id: 'settings', tools: ['tools', 'code', 'api', 'edit', 'look'] }
];

/** Every tool the drawer lists, each once. */
export const ALL_TOOLS: readonly string[] = SECTIONS.flatMap((s) => s.tools);

/**
 * The navigation as this rikma has it (PLAN_PLUGINS): without the tools it put
 * away, with its own tools (`x/<key>`) behind the door they asked for. Every
 * door keeps at least one core tool, except 'plugins', which is there only while
 * there is something behind it.
 */
export function navOf(set: Toolset): { doors: Door[]; sections: Section[] } {
  const own = (door: string | null) => set.custom.filter((c) => c.on && c.door === door).map((c) => `x/${c.key}`);
  const here = (tools: readonly string[]) => tools.filter((tool) => isToolOn(set, tool));
  const doors = DOORS.map((d) => ({
    ...d,
    tools: d.id === 'chats' ? d.tools : [...here(d.tools), ...own(d.id === 'plugins' ? null : d.id)]
  })).filter((d) => d.id !== 'plugins' || d.tools.length);
  const sections: Section[] = [
    ...doors.filter((d) => d.id !== 'chats').map((d) => ({ id: d.id as SectionId, tools: d.tools })),
    ...SECTIONS.filter((s) => s.id === 'settings').map((s) => ({ ...s, tools: here(s.tools) }))
  ];
  return { doors, sections };
}

/** What the rikma chose to add and has on, whichever door it stands behind. */
export const addedTools = (set: Toolset): string[] => [
  ...STORE_PLUGINS.flatMap((p) => p.tools).filter((tool) => isToolOn(set, tool)),
  ...set.custom.filter((c) => c.on).map((c) => `x/${c.key}`)
];

/** /moach/<id>/<tool>[/...] → tool. 'splits/<id>' belongs to the split tool; `x/<key>` is a tool of the rikma's own; the bare rikma page is 'main'. */
export function toolFromPath(path: string | null | undefined): string {
  const [seg, key] = path?.split('/').slice(3) ?? [];
  if (seg === 'x' && key) return `x/${key}`;
  return seg === 'splits' ? 'split' : seg || 'main';
}

/** The door a tool lives behind, or null for a tool reached only through the drawer. */
export function doorOfTool(tool: string, doors: readonly Door[] = DOORS): Door | null {
  return doors.find((d) => d.tools.includes(tool)) ?? null;
}

/**
 * Where a door leads: the tool last visited behind it, else its first tool.
 * Returns null for 'chats', which is not a route.
 */
export function doorTarget(door: Door, remembered: Record<string, string> = {}): string | null {
  if (!door.tools.length) return null;
  const last = remembered[door.id];
  return last && door.tools.includes(last) ? last : door.tools[0];
}

/** Lower-cased, without Hebrew/Arabic diacritics, so a search matches however it is typed. */
export function normalizeQuery(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();
}

/**
 * The tools whose name or line contains every word of the query, in drawer
 * order. `text(tool)` returns what the member reads for that tool (its label
 * and its line, already translated).
 */
export function searchTools(
  query: string,
  text: (tool: string) => string,
  tools: readonly string[] = ALL_TOOLS
): string[] {
  const words = normalizeQuery(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [...tools];
  return tools.filter((tool) => {
    const hay = normalizeQuery(`${tool} ${text(tool)}`);
    return words.every((w) => hay.includes(w));
  });
}
