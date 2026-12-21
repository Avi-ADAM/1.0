import { describe, expect, it } from 'vitest';
import { ALL_TOOLS, DOORS, SECTIONS, doorOfTool, doorTarget, navOf, searchTools, toolFromPath } from './nav';

// Every tool the six old groups reached, plus the header's edit and look.
const PREVIOUSLY_REACHABLE = [
  'main', 'docs', 'context',
  'progress', 'acts', 'kanban', 'gantt', 'timers', 'shifts',
  'processes', 'chains', 'api', 'code',
  'sales', 'split', 'stipend', 'stakes',
  'wishes', 'open', 'resources', 'demand', 'events',
  'votes', 'archive',
  'edit', 'look'
];

describe('moach nav model', () => {
  it('keeps every tool reachable, each exactly once', () => {
    expect(new Set(ALL_TOOLS).size).toBe(ALL_TOOLS.length);
    for (const tool of PREVIOUSLY_REACHABLE) expect(ALL_TOOLS).toContain(tool);
  });

  it('has five doors plus conversations, and a drawer-only settings section', () => {
    expect(DOORS.map((d) => d.id)).toEqual(['pulse', 'agree', 'chats', 'doing', 'value', 'people']);
    expect(DOORS.find((d) => d.id === 'chats')?.tools).toEqual([]);
    expect(SECTIONS.at(-1)?.id).toBe('settings');
  });

  it('reads the tool from the path', () => {
    expect(toolFromPath('/moach/12')).toBe('main');
    expect(toolFromPath('/moach/12/timers')).toBe('timers');
    expect(toolFromPath('/moach/12/splits/9')).toBe('split');
    expect(toolFromPath(undefined)).toBe('main');
  });

  it('finds the door of a tool, none for settings', () => {
    expect(doorOfTool('votes')?.id).toBe('agree');
    expect(doorOfTool('timers')?.id).toBe('doing');
    expect(doorOfTool(toolFromPath('/moach/12/prospects/p1'))?.id).toBe('people');
    expect(doorOfTool('code')).toBeNull();
  });

  it('returns to the remembered tool behind a door, else the first', () => {
    const doing = DOORS.find((d) => d.id === 'doing')!;
    expect(doorTarget(doing)).toBe('progress');
    expect(doorTarget(doing, { doing: 'kanban' })).toBe('kanban');
    expect(doorTarget(doing, { doing: 'sales' })).toBe('progress');
    expect(doorTarget(DOORS.find((d) => d.id === 'chats')!)).toBeNull();
  });

  it('searches names and lines, every word, ignoring case and niqqud', () => {
    const text: Record<string, string> = { timers: 'טיימרים השעון שלי', kanban: 'Kanban board', sales: 'מכירות' };
    const f = (tool: string) => text[tool] ?? '';
    expect(searchTools('', f)).toEqual([...ALL_TOOLS]);
    expect(searchTools('השָּׁעוֹן', f)).toEqual(['timers']);
    expect(searchTools('KANBAN board', f)).toEqual(['kanban']);
    expect(searchTools('kanban zzz', f)).toEqual([]);
  });

  it('is the same navigation for a rikma that put nothing away', () => {
    const nav = navOf({ off: [], custom: [], catalog: [] });
    expect(nav.doors).toEqual(DOORS);
    expect(nav.sections).toEqual(SECTIONS);
  });

  it('leaves out what the rikma put away and adds its own tools', () => {
    const own = (key: string, door: any, on = true) =>
      ({ kind: 'custom' as const, key, name: key, description: '', page: 'https://a.example/', door, on });
    const nav = navOf({ off: ['kanban', 'code'], custom: [own('c-aaaaaa', 'doing'), own('c-bbbbbb', null), own('c-cccccc', 'doing', false)], catalog: [] });
    const doing = nav.doors.find((d) => d.id === 'doing')!;
    expect(doing.tools).not.toContain('kanban');
    expect(doing.tools.at(-1)).toBe('x/c-aaaaaa');
    expect(doorTarget(doing, { doing: 'kanban' })).toBe('progress');
    expect(nav.sections.find((s) => s.id === 'custom')?.tools).toEqual(['x/c-bbbbbb']);
    expect(nav.sections.at(-1)).toEqual({ id: 'settings', tools: ['tools', 'api', 'edit', 'look'] });
    expect(doorOfTool(toolFromPath('/moach/12/x/c-aaaaaa'), nav.doors)?.id).toBe('doing');
  });
});
