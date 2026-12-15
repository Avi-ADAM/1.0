/**
 * The moach navigation model, shared by both themes (personal and business).
 *
 * Five doors plus "conversations" replace the six tab groups. Every tool stays
 * the route it was (/moach/<id>/<tool>); only how a member reaches it changes.
 * Tools that belong to no door (settings, connections) are reached through the
 * "all tools" drawer, which lists every tool, with search.
 *
 * Labels are translation keys: `moach.layout.<tool>` for a tool's name,
 * `moach.nav.desc.<tool>` for its one line, `moach.nav.door.<door>` for a door.
 */

export type DoorId = 'pulse' | 'agree' | 'chats' | 'doing' | 'value' | 'people';
export type SectionId = Exclude<DoorId, 'chats'> | 'settings';

export type Door = {
  id: DoorId;
  /** The tools this door opens; empty for 'chats', which opens the conversations list. */
  tools: readonly string[];
};

export const DOORS: readonly Door[] = [
  // The rikma's own state and material: overview, shared library, what agents are handed.
  { id: 'pulse', tools: ['main', 'docs', 'context'] },
  // Everything that waits for consent: open votes, incoming wishes, closed decisions.
  { id: 'agree', tools: ['votes', 'wishes', 'archive'] },
  { id: 'chats', tools: [] },
  { id: 'doing', tools: ['progress', 'acts', 'timers', 'kanban', 'gantt', 'processes', 'shifts', 'chains'] },
  { id: 'value', tools: ['sales', 'split', 'stakes', 'stipend', 'demand'] },
  // Reaching people: what the rikma is looking for, what it holds, its open events, possible customers.
  { id: 'people', tools: ['open', 'resources', 'events', 'prospects'] }
];

/** The drawer's sections, in order. 'settings' has no door. */
export const SECTIONS: readonly { id: SectionId; tools: readonly string[] }[] = [
  ...DOORS.filter((d) => d.id !== 'chats').map((d) => ({ id: d.id as SectionId, tools: d.tools })),
  { id: 'settings', tools: ['code', 'api', 'edit', 'look'] }
];

/** Every tool the drawer lists, each once. */
export const ALL_TOOLS: readonly string[] = SECTIONS.flatMap((s) => s.tools);

/** /moach/<id>/<tool>[/...] → tool. 'splits/<id>' belongs to the split tool; the bare rikma page is 'main'. */
export function toolFromPath(path: string | null | undefined): string {
  const seg = path?.split('/')[3];
  return seg === 'splits' ? 'split' : seg || 'main';
}

/** The door a tool lives behind, or null for a tool reached only through the drawer. */
export function doorOfTool(tool: string): Door | null {
  return DOORS.find((d) => d.tools.includes(tool)) ?? null;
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
export function searchTools(query: string, text: (tool: string) => string): string[] {
  const words = normalizeQuery(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [...ALL_TOOLS];
  return ALL_TOOLS.filter((tool) => {
    const hay = normalizeQuery(`${tool} ${text(tool)}`);
    return words.every((w) => hay.includes(w));
  });
}
