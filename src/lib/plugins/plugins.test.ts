import { describe, expect, it } from 'vitest';
import { ALL_TOOLS } from '$lib/moach/nav';
import { BUILTIN_PLUGINS, CORE_TOOLS, pluginOfTool } from './builtin';
import { customPageUrl, newCustomKey, normalizeCustom } from './custom';
import { describeChange, effectiveChanges, isToolOn, normalizeChanges, resolveToolset, tooManyCustom } from './toolset';
import type { PluginInstall } from './types';

const KEY = 'c-abc1234567';
const manifest = { kind: 'custom' as const, key: KEY, name: 'גיליון', description: '', page: 'https://sheets.example.com/a', door: null };
const row = (key: string, status: 'active' | 'removed', m: any = null): PluginInstall => ({ id: '1', key, status, manifest: m });

describe('built-in plugins', () => {
  it('every moach tool is core or belongs to exactly one plugin', () => {
    const inPlugins = BUILTIN_PLUGINS.flatMap((p) => p.tools);
    const all = [...CORE_TOOLS, ...inPlugins];
    expect(new Set(all).size).toBe(all.length);
    expect([...all].sort()).toEqual([...ALL_TOOLS].sort());
  });

  it('nothing is taken from a rikma that never chose', () => {
    const set = resolveToolset([]);
    expect(set).toEqual({ off: [], custom: [], catalog: [] });
    for (const tool of ALL_TOOLS) expect(isToolOn(set, tool)).toBe(true);
  });
});

describe('resolveToolset', () => {
  it('a removed plugin is off and an active row brings it back', () => {
    expect(isToolOn(resolveToolset([row('kanban', 'removed')]), 'kanban')).toBe(false);
    expect(isToolOn(resolveToolset([row('kanban', 'active')]), 'kanban')).toBe(true);
  });

  it('core stays on whatever the rows say', () => {
    const set = resolveToolset([row('votes', 'removed'), row('tools', 'removed')]);
    expect(isToolOn(set, 'votes')).toBe(true);
    expect(isToolOn(set, 'tools')).toBe(true);
    expect(pluginOfTool('votes')).toBeNull();
  });

  it('shows a custom tool only while it is on, and drops a broken manifest', () => {
    expect(isToolOn(resolveToolset([row(KEY, 'active', manifest)]), `x/${KEY}`)).toBe(true);
    expect(isToolOn(resolveToolset([row(KEY, 'removed', manifest)]), `x/${KEY}`)).toBe(false);
    expect(resolveToolset([row(KEY, 'active', { ...manifest, page: 'javascript:alert(1)' })]).custom).toEqual([]);
    expect(isToolOn(resolveToolset([]), 'x/c-nosuchtool')).toBe(false);
  });
});

describe('custom tools', () => {
  it('accepts only an https page outside this site', () => {
    expect(customPageUrl('https://example.com/x?y=1')).toBe('https://example.com/x?y=1');
    for (const bad of [
      'http://example.com', 'javascript:alert(1)', 'data:text/html,x', 'https://localhost/x', 'https://u:p@example.com',
      'https://1lev1.com/lev', 'https://www.1lev1.com', 'https://WWW.1LEV1.COM./', 'nope', '', null, 7
    ]) expect(customPageUrl(bad), String(bad)).toBeNull();
    expect(customPageUrl('https://not1lev1.com/')).toBe('https://not1lev1.com/');
  });

  it('makes a key its own check accepts', () => {
    expect(normalizeCustom({ ...manifest, key: newCustomKey() })).not.toBeNull();
    expect(normalizeCustom({ ...manifest, key: 'kanban' })).toBeNull();
    expect(normalizeCustom({ ...manifest, name: '  ' })).toBeNull();
    expect(normalizeCustom({ ...manifest, door: 'chats' })?.door).toBeNull();
  });
});

describe('changes', () => {
  it('refuses core, unknown plugins and unknown steps', () => {
    expect(normalizeChanges([{ op: 'off', key: 'votes' }])).toBeNull();
    expect(normalizeChanges([{ op: 'drop', key: 'kanban' }])).toBeNull();
    expect(normalizeChanges([{ op: 'add', key: 'kanban', manifest }])).toBeNull();
    expect(normalizeChanges('x')).toBeNull();
    expect(normalizeChanges([])).toEqual([]);
  });

  it('keeps one step per key, in a stable order', () => {
    expect(normalizeChanges([{ op: 'off', key: 'shifts' }, { op: 'off', key: 'code' }, { op: 'on', key: 'shifts' }])).toEqual([
      { op: 'off', key: 'code' },
      { op: 'on', key: 'shifts' }
    ]);
  });

  it('drops steps that change nothing', () => {
    const set = resolveToolset([row('code', 'removed'), row(KEY, 'active', manifest)]);
    const changes = normalizeChanges([
      { op: 'off', key: 'code' },
      { op: 'off', key: 'gantt' },
      { op: 'on', key: 'kanban' },
      { op: 'on', key: 'c-unknown000' },
      { op: 'add', key: KEY, manifest }
    ])!;
    expect(effectiveChanges(set, changes)).toEqual([{ op: 'off', key: 'gantt' }]);
    const renamed = normalizeChanges([{ op: 'add', key: KEY, manifest: { ...manifest, name: 'אחר' } }])!;
    expect(effectiveChanges(set, renamed)).toHaveLength(1);
  });

  it('caps the custom tools that are on', () => {
    const rows = Array.from({ length: 20 }, (_, i) => {
      const key = `c-tool${String(i).padStart(4, '0')}`;
      return row(key, 'active', { ...manifest, key });
    });
    const set = resolveToolset(rows);
    const add = { op: 'add' as const, key: KEY, manifest };
    expect(tooManyCustom(set, [add])).toBe(true);
    expect(tooManyCustom(set, [add, { op: 'off', key: 'c-tool0000' }])).toBe(false);
  });

  it('says where a new custom tool comes from', () => {
    const tr = (k: string, v?: any) => `${k}:${v?.name ?? ''}`;
    expect(describeChange(tr, { op: 'add', key: KEY, manifest })).toContain('sheets.example.com');
    expect(describeChange(tr, { op: 'off', key: 'kanban' })).toBe('moach.tools.change.off:moach.layout.kanban:');
  });
});
