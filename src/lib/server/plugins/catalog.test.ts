import { beforeEach, describe, expect, it, vi } from 'vitest';
import { applyChanges, applyPluginDecision, clearToolsetCache, readToolset } from './installs';
import { clearCatalogCache, readCatalog } from './catalog';
import { proposeRikmaToolsConfig } from '../actions/configs/rikmaTools';
import { STORE_PLUGINS } from '$lib/plugins/builtin';
import { registerCatalogPluginConfig } from '../actions/configs/pluginCatalog';

/**
 * The shared plugin catalog (PLAN_PLUGINS, "The catalog"): registered as
 * pending, listed only by a decision of the catalog rikma (rikma 1 by default),
 * suspended there for every rikma, and added by any rikma like any tool.
 */

const KEY = 'p-promo-tracker';
const ENTRY = { key: KEY, name: 'Promo tracker', description: '', page: 'https://promo.example.com/', icon: null, door: null, source: null };
const catRow = (id: string, state: string, extra: object = {}) => ({ id, attributes: { ...ENTRY, state, ...extra } });
const catalog = (...rows: unknown[]) => ({ data: { plugins: { data: rows } } });
const installs = (...rows: unknown[]) => ({ data: { pluginInstalls: { data: rows } } });
const install = (id: string, pluginKey: string, state: string) => ({ id, attributes: { pluginKey, state, manifest: null } });

type Handlers = Record<string, (vars: any) => any>;
const runner = (h: Handlers) => vi.fn(async (qid: string, vars: any) => (h[qid] ? h[qid](vars) : {}));
const callsOf = (run: any, qid: string) => run.mock.calls.filter((c: any[]) => c[0] === qid).map((c: any[]) => c[1]);
const rikma = (members: string[], decisions: unknown[] = []) => () => ({
  data: { project: { data: { id: '1', attributes: { restime: 'feh', user_1s: { data: members.map((id) => ({ id })) }, decisions: { data: decisions } } } } }
});

beforeEach(() => {
  clearToolsetCache();
  clearCatalogCache();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('reading', () => {
  it('a suspended plugin is off in every rikma that added it', async () => {
    const run = runner({
      pluginInstallsOfProject: () => installs(install('3', KEY, 'active')),
      pluginCatalogList: () => catalog(catRow('1', 'suspended'))
    });
    const set = await readToolset(run, '40');
    expect(set.custom).toMatchObject([{ key: KEY, on: false, suspended: true }]);
  });

  it('an unreadable catalog turns catalog plugins off, and nothing else', async () => {
    const run = runner({
      pluginInstallsOfProject: () => installs(install('3', KEY, 'active'), install('4', 'kanban', 'removed')),
      pluginCatalogList: () => Promise.reject(new Error('down'))
    });
    expect(await readCatalog(run)).toBeNull();
    clearCatalogCache();
    const set = await readToolset(run, '40');
    expect(set.custom).toEqual([]);
    // The rest are store plugins nobody added here.
    expect(set.off).toEqual(['kanban', ...STORE_PLUGINS.map((p) => p.key)]);
  });
});

describe('applying', () => {
  it('only the catalog rikma changes the catalog', async () => {
    const run = runner({ pluginInstallsOfProject: () => installs(), pluginCatalogList: () => catalog() });
    await expect(applyChanges(run, '40', [{ op: 'list', key: KEY, entry: ENTRY }])).rejects.toThrow(/catalog rikma/);
    expect(callsOf(run, 'pluginCatalogCreate')).toHaveLength(0);
  });

  it('a list step makes the pending row active, linked to its decision', async () => {
    const run = runner({
      pluginInstallsOfProject: () => installs(),
      pluginCatalogList: () => catalog(catRow('6', 'pending')),
      pluginDecisionRead: () => ({
        data: { decision: { data: { attributes: { kind: 'plugin', pluginChange: [{ op: 'list', key: KEY, entry: ENTRY }], projects: { data: [{ id: '1' }] } } } } }
      })
    });
    await applyPluginDecision(run, '77', '1');
    const [upd] = callsOf(run, 'pluginCatalogUpdate');
    expect(upd.id).toBe('6');
    expect(upd.data).toMatchObject({ state: 'active', decision: '77', page: ENTRY.page });
    expect(upd.data).not.toHaveProperty('kind');
    expect(callsOf(run, 'pluginInstallCreate')).toHaveLength(0);
  });

  it('suspends a listed plugin, and skips one that is not listed', async () => {
    const run = runner({ pluginInstallsOfProject: () => installs(), pluginCatalogList: () => catalog(catRow('6', 'active')) });
    await applyChanges(run, '1', [{ op: 'suspend', key: KEY }, { op: 'suspend', key: 'p-not-there' }]);
    expect(callsOf(run, 'pluginCatalogUpdate')).toMatchObject([{ id: '6', data: { state: 'suspended' } }]);
  });

  it('a rikma adds a listed plugin as an install row with no manifest of its own', async () => {
    const run = runner({ pluginInstallsOfProject: () => installs(), pluginCatalogList: () => catalog(catRow('6', 'active')) });
    await applyChanges(run, '40', [{ op: 'on', key: KEY }]);
    const [created] = callsOf(run, 'pluginInstallCreate');
    expect(created.data).toMatchObject({ pluginKey: KEY, project: '40', state: 'active' });
    expect(created.data).not.toHaveProperty('manifest');
  });

  it('a suspended plugin is not added, even by a decision that matured', async () => {
    const run = runner({ pluginInstallsOfProject: () => installs(), pluginCatalogList: () => catalog(catRow('6', 'suspended')) });
    expect(await applyChanges(run, '40', [{ op: 'on', key: KEY }])).toEqual([]);
    expect(callsOf(run, 'pluginInstallCreate')).toHaveLength(0);
  });
});

describe('proposeRikmaTools and the catalog', () => {
  const ctx = { userId: '7', fetch: undefined } as any;
  const strapiOf = (run: any) => ({ execute: (qid: string, vars: any) => run(qid, vars) }) as any;

  it('refuses catalog steps outside the catalog rikma', async () => {
    const run = runner({});
    await expect(
      (proposeRikmaToolsConfig.graphqlOperation as any)({ projectId: '40', changes: [{ op: 'suspend', key: KEY }] }, ctx, { strapi: strapiOf(run) })
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('opens a decision to add a listed plugin', async () => {
    const run = runner({
      pluginInstallsOfProject: () => installs(),
      pluginRikmaRead: rikma(['7', '8']),
      pluginCatalogList: () => catalog(catRow('6', 'active')),
      pluginDecisionCreate: () => ({ data: { createDecision: { data: { id: '55' } } } })
    });
    const res = await (proposeRikmaToolsConfig.graphqlOperation as any)(
      { projectId: '40', changes: [{ op: 'on', key: KEY }] },
      ctx,
      { strapi: strapiOf(run) }
    );
    expect(res.data.decisionId).toBe('55');
    expect(callsOf(run, 'pluginDecisionCreate')[0].change).toEqual([{ op: 'on', key: KEY }]);
  });
});

describe('registerCatalogPlugin', () => {
  const register = (params: object, run: any, userId = '20') =>
    (registerCatalogPluginConfig.graphqlOperation as any)(
      { projectId: '1', slug: 'promo-tracker', name: ENTRY.name, page: ENTRY.page, ...params },
      { userId, fetch: undefined },
      { strapi: { execute: (qid: string, vars: any) => run(qid, vars) } }
    );
  const base = (h: Handlers = {}) =>
    runner({
      pluginCatalogOfUser: () => catalog(),
      pluginCatalogFind: () => catalog(),
      pluginRikmaRead: rikma(['7', '8']),
      pluginCatalogCreate: () => ({ data: { createPlugin: { data: { id: '6' } } } }),
      pluginDecisionCreate: () => ({ data: { createDecision: { data: { id: '55' } } } }),
      ...h
    });

  it('keeps a pending row and opens a list decision in rikma 1, without a yes from a non-member', async () => {
    const run = base();
    const res = await register({}, run);
    expect(res.data).toMatchObject({ key: KEY, decisionId: '55', applied: false });
    expect(callsOf(run, 'pluginCatalogCreate')[0].data).toMatchObject({ key: KEY, state: 'pending', registeredBy: '20' });
    const [d] = callsOf(run, 'pluginDecisionCreate');
    expect(d.projectIds).toEqual(['1']);
    expect(d.vots).toEqual([]);
    expect(d.change).toMatchObject([{ op: 'list', key: KEY }]);
    expect(callsOf(run, '32createTimeGrama')).toHaveLength(1);
    expect(callsOf(run, 'pluginCatalogUpdate')).toMatchObject([{ id: '6', data: { decision: '55' } }]);
  });

  it('a member of rikma 1 signs their own proposal', async () => {
    const run = base();
    await register({}, run, '7');
    expect(callsOf(run, 'pluginDecisionCreate')[0].vots).toMatchObject([{ what: true, users_permissions_user: '7' }]);
  });

  it('registers only with the catalog rikma, and only a valid plugin', async () => {
    await expect(register({ projectId: '40' }, base())).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    await expect(register({ slug: 'a' }, base())).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    await expect(register({ page: 'https://www.1lev1.com/x' }, base())).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
  });

  it('refuses a short name somebody else holds', async () => {
    const run = base({ pluginCatalogFind: () => catalog(catRow('6', 'active', { registeredBy: { data: { id: '99' } } })) });
    await expect(register({}, run)).rejects.toMatchObject({ code: 'CONFLICT', details: { reason: 'taken' } });
  });

  it('limits how many registrations wait at once', async () => {
    const pending = ['p-aaa', 'p-bbb', 'p-ccc'].map((key, i) => catRow(String(i + 10), 'pending', { key }));
    const run = base({ pluginCatalogOfUser: () => catalog(...pending) });
    await expect(register({}, run)).rejects.toMatchObject({ details: { reason: 'tooMany' } });
  });

  it('does not open a second proposal about the same plugin', async () => {
    const standing = { id: '50', attributes: { pluginChange: [{ op: 'list', key: KEY, entry: ENTRY }] } };
    const run = base({ pluginRikmaRead: rikma(['7', '8'], [standing]) });
    await expect(register({}, run)).rejects.toMatchObject({ code: 'CONFLICT', details: { reason: 'onTable' } });
  });

  it('new terms for a listed plugin leave the listed row as it is', async () => {
    const run = base({ pluginCatalogFind: () => catalog(catRow('6', 'active', { registeredBy: { data: { id: '20' } } })) });
    const res = await register({ name: 'Promo tracker 2' }, run);
    expect(res.data.decisionId).toBe('55');
    expect(callsOf(run, 'pluginCatalogCreate')).toHaveLength(0);
    expect(callsOf(run, 'pluginCatalogUpdate')).toEqual([{ id: '6', data: { decision: '55' } }]);
  });
});
