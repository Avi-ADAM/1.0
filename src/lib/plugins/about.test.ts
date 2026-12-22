import { describe, expect, it } from 'vitest';
import { aboutChange } from './about';
import { resolveToolset } from './toolset';
import type { CatalogPlugin, CustomPlugin } from './types';

const OWN = 'c-abc1234567';
const manifest: CustomPlugin = { kind: 'custom', key: OWN, name: 'גיליון', description: 'הגיליון שלנו', page: 'https://sheets.example.com/a', door: null };
const entry = {
  kind: 'catalog' as const,
  key: 'p-invoices',
  name: 'Invoices',
  description: 'Sends invoices',
  page: 'https://invoices.example.com/app',
  icon: 'https://invoices.example.com/i.png',
  door: null,
  source: 'https://invoices.example.com/about'
};
const listed: CatalogPlugin = { ...entry, state: 'active' };

describe('aboutChange', () => {
  it('sends a voter on a store plugin to its page in the store', () => {
    expect(aboutChange({ op: 'on', key: 'promo' })).toMatchObject({
      from: 'store',
      key: 'promo',
      tool: 'promo',
      href: '/plugins/promo',
      listing: { author: '1lev1' }
    });
  });

  it('a tool that comes with every rikma is described by the menu', () => {
    expect(aboutChange({ op: 'off', key: 'kanban' })).toEqual({ from: 'included', tool: 'kanban' });
  });

  it('a new tool of the rikma’s own is described by the terms on the table, not by the standing ones', () => {
    const set = resolveToolset([{ id: '1', key: OWN, status: 'active', manifest }]);
    const change = { op: 'add' as const, key: OWN, manifest: { ...manifest, description: 'חדש' } };
    expect(aboutChange(change, set)).toMatchObject({ from: 'outside', description: 'חדש', href: null });
    expect(aboutChange({ op: 'off', key: OWN }, set)).toMatchObject({ description: 'הגיליון שלנו', page: manifest.page });
  });

  it('links a catalog plugin to the store only while the catalog lists it', () => {
    const on = { op: 'on' as const, key: entry.key };
    expect(aboutChange(on, resolveToolset([], [listed]))).toMatchObject({ icon: entry.icon, source: entry.source, href: '/plugins#p-invoices' });
    expect(aboutChange(on, resolveToolset([], [{ ...listed, state: 'suspended' }]))).toMatchObject({ href: null });
    expect(aboutChange({ op: 'list', key: entry.key, entry }, resolveToolset([]))).toMatchObject({ description: 'Sends invoices', href: null });
  });

  it('knows nothing of a tool that is gone', () => {
    expect(aboutChange({ op: 'off', key: 'c-nosuch0000' }, resolveToolset([]))).toBeNull();
    expect(aboutChange({ op: 'on', key: 'p-gone' })).toBeNull();
  });
});
