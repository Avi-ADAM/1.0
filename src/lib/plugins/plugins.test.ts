import { describe, expect, it } from 'vitest';
import { ALL_TOOLS } from '$lib/moach/nav';
import { BUILTIN_PLUGINS, CORE_TOOLS, INCLUDED_PLUGINS, STORE_PLUGINS, pluginOfTool } from './builtin';
import { customPageUrl, newCustomKey, normalizeCustom } from './custom';
import { describeChange, effectiveChanges, isToolOn, normalizeChanges, resolveToolset, tooManyCustom, unreadToolset } from './toolset';
import type { PluginInstall } from './types';
import { CODES } from '$lib/i18n/locales.js';

const WORDS = import.meta.glob('/src/lib/translations/*/store.json', { eager: true, import: 'default' }) as Record<string, any>;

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

  it('nothing is taken from a rikma that never chose, and nothing from the store is given to it', () => {
    const set = resolveToolset([]);
    const inStore = STORE_PLUGINS.flatMap((p) => p.tools);
    expect(set).toEqual({ off: STORE_PLUGINS.map((p) => p.key), custom: [], catalog: [] });
    expect(unreadToolset()).toEqual(set);
    for (const tool of ALL_TOOLS) expect(isToolOn(set, tool), tool).toBe(!inStore.includes(tool));
  });

  it('a plugin is off by default exactly when it comes from the store', () => {
    for (const p of STORE_PLUGINS) expect(p.byDefault, p.key).toBe('off');
    for (const p of INCLUDED_PLUGINS) expect(p.byDefault, p.key).toBe('on');
  });

  it('a store plugin has every word its page, its share card and its vote need, in every language', () => {
    for (const lang of CODES) {
      for (const { key, store } of STORE_PLUGINS) {
        const p = WORDS[`/src/lib/translations/${lang}/store.json`]?.p?.[key] ?? {};
        const words = [p.title, p.tagline, p.about, p.meta?.title, p.meta?.description, ...store!.adds.flatMap((a) => [p.adds?.[a]?.title, p.adds?.[a]?.text])];
        expect(words.every((w) => typeof w === 'string' && w.trim()), `${lang}/${key}`).toBe(true);
      }
    }
  });

  it('a rikma adds a store plugin and puts it away with the same two steps as any other', () => {
    expect(effectiveChanges(resolveToolset([]), [{ op: 'on', key: 'promo' }])).toHaveLength(1);
    expect(effectiveChanges(resolveToolset([]), [{ op: 'off', key: 'promo' }])).toEqual([]);
    const added = resolveToolset([row('promo', 'active')]);
    expect(isToolOn(added, 'promo')).toBe(true);
    expect(effectiveChanges(added, [{ op: 'off', key: 'promo' }])).toHaveLength(1);
    expect(isToolOn(resolveToolset([row('promo', 'removed')]), 'promo')).toBe(false);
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
    // A store plugin was never in the rikma: "add from the store", not "bring back".
    expect(describeChange(tr, { op: 'on', key: 'promo' })).toMatch(/^moach\.tools\.change\.fromStore:/);
  });
});
