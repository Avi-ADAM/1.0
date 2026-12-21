import { describe, expect, it } from 'vitest';
import { catalogKey, catalogFromRow, normalizeCatalogEntry } from './catalog';
import { describeChange, effectiveChanges, isToolOn, normalizeChanges, resolveToolset, tooManyCustom, touchesCatalog } from './toolset';
import type { CatalogPlugin, PluginInstall } from './types';

/**
 * The shared plugin catalog (PLAN_PLUGINS, "The catalog"): a listed plugin is
 * added like any tool, a suspended one is off everywhere, and the catalog's own
 * steps are kept apart from a rikma's.
 */

const KEY = 'p-promo-tracker';
const entry = {
  kind: 'catalog' as const,
  key: KEY,
  name: 'מעקב פרסום',
  description: 'סרטונים ופוסטים',
  page: 'https://promo.example.com/',
  icon: null,
  door: null,
  source: null
};
const listed: CatalogPlugin = { ...entry, state: 'active' };
const row = (key: string, status: 'active' | 'removed'): PluginInstall => ({ id: '1', key, status, manifest: null });

describe('catalog keys and entries', () => {
  it('makes a key from a short name, and refuses what could meet another key', () => {
    expect(catalogKey('promo-tracker')).toBe(KEY);
    expect(catalogKey('P-Promo-Tracker')).toBe(KEY);
    for (const bad of ['', 'ab', '-abc', 'abc-', 'a b c', 'kanban!', 'x'.repeat(31), null, 7]) {
      expect(catalogKey(bad), String(bad)).toBeNull();
    }
  });

  it('accepts only a page outside this site, and https pictures', () => {
    expect(normalizeCatalogEntry(entry)).toEqual(entry);
    expect(normalizeCatalogEntry({ ...entry, page: 'https://1lev1.com/x' })).toBeNull();
    expect(normalizeCatalogEntry({ ...entry, key: 'c-abcdef1234' })).toBeNull();
    expect(normalizeCatalogEntry({ ...entry, icon: 'http://x.example/i.png' })?.icon).toBeNull();
    expect(normalizeCatalogEntry({ ...entry, icon: 'https://x.example/i.png' })?.icon).toBe('https://x.example/i.png');
  });

  it('reads a row, and a row with no valid page is no plugin', () => {
    expect(catalogFromRow({ id: 5, attributes: { ...entry, state: 'suspended' } })).toEqual({ ...entry, state: 'suspended', id: '5' });
    expect(catalogFromRow({ id: 5, attributes: { ...entry, page: 'javascript:alert(1)' } })).toBeNull();
  });
});

describe('a catalog plugin in a rikma', () => {
  it('is on only while the rikma added it and the catalog lists it', () => {
    expect(isToolOn(resolveToolset([row(KEY, 'active')], [listed]), `x/${KEY}`)).toBe(true);
    expect(isToolOn(resolveToolset([row(KEY, 'removed')], [listed]), `x/${KEY}`)).toBe(false);
    const suspended = resolveToolset([row(KEY, 'active')], [{ ...listed, state: 'suspended' }]);
    expect(isToolOn(suspended, `x/${KEY}`)).toBe(false);
    expect(suspended.custom[0]).toMatchObject({ key: KEY, from: 'catalog', suspended: true, on: false });
    // The catalog does not answer for it: its page is unknown, so it is not shown.
    expect(resolveToolset([row(KEY, 'active')], []).custom).toEqual([]);
  });

  it('never shows a pending plugin, nor who registered one', () => {
    const set = resolveToolset([], [{ ...listed, state: 'pending' }, { ...listed, key: 'p-other', id: '9', registeredBy: '4' } as any]);
    expect(set.catalog.map((c) => c.key)).toEqual(['p-other']);
    expect(set.catalog[0]).not.toHaveProperty('id');
    expect(set.catalog[0]).not.toHaveProperty('registeredBy');
  });

  it('adds a listed plugin with an "on" step, and not a suspended one', () => {
    const steps = normalizeChanges([{ op: 'on', key: KEY }])!;
    expect(effectiveChanges(resolveToolset([], [listed]), steps)).toEqual(steps);
    expect(effectiveChanges(resolveToolset([], [{ ...listed, state: 'suspended' }]), steps)).toEqual([]);
    expect(effectiveChanges(resolveToolset([row(KEY, 'active')], [listed]), steps)).toEqual([]);
    expect(effectiveChanges(resolveToolset([row(KEY, 'active')], [listed]), [{ op: 'off', key: KEY }])).toHaveLength(1);
  });

  it('describes adding from the catalog by the plugin’s name', () => {
    const tr = (k: string, v?: Record<string, unknown>) => `${k}:${v?.name}`;
    expect(describeChange(tr, { op: 'on', key: KEY }, resolveToolset([], [listed]))).toBe(`moach.tools.change.install:${entry.name}`);
    expect(describeChange(tr, { op: 'on', key: KEY }, resolveToolset([row(KEY, 'removed')], [listed]))).toBe(
      `moach.tools.change.on:${entry.name}`
    );
  });
});

describe('the catalog rikma’s steps', () => {
  it('lists, suspends and restores only when it changes something', () => {
    const list = normalizeChanges([{ op: 'list', key: KEY, entry }])!;
    expect(list).toEqual([{ op: 'list', key: KEY, entry }]);
    expect(touchesCatalog(list)).toBe(true);
    expect(touchesCatalog(normalizeChanges([{ op: 'on', key: KEY }])!)).toBe(false);
    expect(effectiveChanges(resolveToolset([], []), list)).toHaveLength(1);
    expect(effectiveChanges(resolveToolset([], [listed]), list)).toEqual([]);
    expect(effectiveChanges(resolveToolset([], [listed]), [{ op: 'list', key: KEY, entry: { ...entry, name: 'חדש' } }])).toHaveLength(1);
    expect(effectiveChanges(resolveToolset([], [listed]), [{ op: 'suspend', key: KEY }])).toHaveLength(1);
    expect(effectiveChanges(resolveToolset([], [listed]), [{ op: 'restore', key: KEY }])).toEqual([]);
    expect(effectiveChanges(resolveToolset([], [{ ...listed, state: 'suspended' }]), [{ op: 'restore', key: KEY }])).toHaveLength(1);
  });

  it('refuses a catalog step that is not valid', () => {
    expect(normalizeChanges([{ op: 'list', key: KEY, entry: { ...entry, page: 'http://x.example' } }])).toBeNull();
    expect(normalizeChanges([{ op: 'suspend', key: 'kanban' }])).toBeNull();
    expect(normalizeChanges([{ op: 'on', key: 'p-' }])).toBeNull();
  });

  it('does not count catalog steps as tools of the rikma', () => {
    expect(tooManyCustom(resolveToolset([], []), [{ op: 'list', key: KEY, entry }])).toBe(false);
  });
});
