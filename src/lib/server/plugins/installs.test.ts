import { beforeEach, describe, expect, it, vi } from 'vitest';
import { applyChanges, applyPluginDecision, clearToolsetCache, pluginsOffEverywhere, readToolset } from './installs';
import { BUILTIN_PLUGINS, STORE_PLUGINS } from '$lib/plugins/builtin';
import { unreadToolset } from '$lib/plugins/toolset';
import { proposeRikmaToolsConfig } from '../actions/configs/rikmaTools';
import { counterDecisionConfig } from '../actions/configs/counterDecision';

/**
 * A rikma's tools (PLAN_PLUGINS): reading never takes a tool away by accident,
 * and a change has one applier — the last signature, silence and a rikma of one.
 */

const row = (id: string, pluginKey: string, state: string, manifest: unknown = null) => ({
  id,
  attributes: { pluginKey, state, manifest }
});
const installs = (...rows: unknown[]) => ({ data: { pluginInstalls: { data: rows } } });
const OWN = { kind: 'custom', key: 'c-abcdef1234', name: 'Board', description: '', page: 'https://tools.example/board', door: null };

/** What a rikma that added nothing has off. */
const STORE = STORE_PLUGINS.map((p) => p.key);

type Handlers = Record<string, (vars: any) => any>;
const runner = (h: Handlers) =>
  vi.fn(async (qid: string, vars: any) => {
    if (!h[qid]) return {};
    return h[qid](vars);
  });
const callsOf = (run: any, qid: string) => run.mock.calls.filter((c: any[]) => c[0] === qid).map((c: any[]) => c[1]);

beforeEach(() => {
  clearToolsetCache();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('readToolset', () => {
  it('gives the rikma as it came when the backend refuses: nothing put away, nothing added', async () => {
    const refused = runner({ pluginInstallsOfProject: () => ({ data: null, errors: [{ message: 'Cannot query field' }] }) });
    expect(await readToolset(refused, '1')).toEqual(unreadToolset());
    const down = runner({ pluginInstallsOfProject: () => Promise.reject(new Error('down')) });
    expect(await readToolset(down, '2')).toEqual(unreadToolset());
  });

  it('remembers, re-reads when asked fresh, and forgets after a change', async () => {
    let rows: unknown[] = [];
    const run = runner({ pluginInstallsOfProject: () => installs(...rows) });
    await readToolset(run, '1');
    rows = [row('9', 'gantt', 'removed')];
    expect((await readToolset(run, '1')).off).toEqual(STORE);
    expect((await readToolset(run, '1', { fresh: true })).off).toEqual(['gantt', ...STORE]);
    rows = [];
    await applyChanges(run, '1', [{ op: 'off', key: 'kanban' }]);
    expect((await readToolset(run, '1')).off).toEqual(STORE);
  });
});

describe('applyChanges', () => {
  it('updates the row a plugin has, creates the one it lacks, skips what is already so', async () => {
    const run = runner({
      pluginInstallsOfProject: () => installs(row('9', 'gantt', 'removed'), row('8', 'kanban', 'removed'))
    });
    await applyChanges(run, '1', [
      { op: 'on', key: 'gantt' },
      { op: 'off', key: 'kanban' },
      { op: 'off', key: 'chains' },
      { op: 'add', key: OWN.key, manifest: OWN }
    ]);
    expect(callsOf(run, 'pluginInstallUpdate')).toMatchObject([{ id: '9', data: { state: 'active' } }]);
    expect(callsOf(run, 'pluginInstallCreate')).toMatchObject([
      { data: { project: '1', pluginKey: OWN.key, state: 'active', manifest: OWN } },
      { data: { project: '1', pluginKey: 'chains', state: 'removed' } }
    ]);
  });

  it('writes nothing when a step is not valid, or the rows cannot be read', async () => {
    const run = runner({ pluginInstallsOfProject: () => installs() });
    await expect(applyChanges(run, '1', [{ op: 'off', key: 'votes' }])).rejects.toThrow();
    await expect(
      applyChanges(run, '1', [{ op: 'add', key: OWN.key, manifest: { ...OWN, page: 'https://www.1lev1.com/me' } }])
    ).rejects.toThrow();
    const refused = runner({});
    await expect(applyChanges(refused, '1', [{ op: 'off', key: 'gantt' }])).rejects.toThrow();
    for (const r of [run, refused]) {
      expect(callsOf(r, 'pluginInstallCreate')).toEqual([]);
      expect(callsOf(r, 'pluginInstallUpdate')).toEqual([]);
    }
  });

  it('applies a Decision only to the rikma it belongs to', async () => {
    const run = runner({
      pluginInstallsOfProject: () => installs(),
      pluginDecisionRead: () => ({
        data: { decision: { data: { id: '5', attributes: { kind: 'plugin', pluginChange: [{ op: 'off', key: 'gantt' }], projects: { data: [{ id: '1' }] } } } } }
      })
    });
    await expect(applyPluginDecision(run, '5', '2')).rejects.toThrow();
    await applyPluginDecision(run, '5', '1');
    expect(callsOf(run, 'pluginInstallCreate')).toMatchObject([{ data: { project: '1', pluginKey: 'gantt', decision: '5' } }]);
  });
});

describe('pluginsOffEverywhere', () => {
  const chose = (key: string, pid: string, state = 'removed') => ({ id: `${key}${pid}`, attributes: { pluginKey: key, state, project: { data: { id: pid } } } });
  const member = (projects: string[], rows: unknown[]) =>
    runner({
      pluginChoicesOfUser: () => ({
        data: {
          usersPermissionsUser: { data: { attributes: { projects_1s: { data: projects.map((id) => ({ id })) } } } },
          pluginInstalls: { data: rows }
        }
      })
    });

  it('names a plugin that comes with a rikma only when every rikma of the member put it away', async () => {
    const run = member(['1', '2'], [chose('prospects', '1'), chose('prospects', '2'), chose('code', '1')]);
    expect([...(await pluginsOffEverywhere(run, 'u1'))]).toEqual(['prospects', ...STORE]);
  });
  it('shows a store plugin once one of the rikmas added it, and only then', async () => {
    expect((await pluginsOffEverywhere(member(['1', '2'], []), 'u4')).has('promo')).toBe(true);
    expect((await pluginsOffEverywhere(member(['1', '2'], [chose('promo', '2', 'active')]), 'u5')).has('promo')).toBe(false);
    expect((await pluginsOffEverywhere(member(['1', '2'], [chose('promo', '2')]), 'u6')).has('promo')).toBe(true);
    expect((await pluginsOffEverywhere(member([], []), 'u7')).has('promo')).toBe(true);
  });
  it('when it cannot be read, hides nothing a rikma came with and shows nothing from the store', async () => {
    expect([...(await pluginsOffEverywhere(runner({ pluginChoicesOfUser: () => ({ data: null }) }), 'u2'))]).toEqual(STORE);
  });
  it('looks at the key’s own rikmas when it is limited to some', async () => {
    const run = runner({
      pluginInstallsOfProject: ({ pid }) => installs(...(pid === '1' ? [row('9', 'prospects', 'removed'), row('7', 'promo', 'active')] : []))
    });
    expect([...(await pluginsOffEverywhere(run, 'u3', ['1']))]).toEqual(['prospects', ...STORE.filter((k) => k !== 'promo')]);
    expect([...(await pluginsOffEverywhere(run, 'u3', ['1', '2']))]).toEqual(STORE.filter((k) => k !== 'promo'));
    expect([...(await pluginsOffEverywhere(run, 'u3', ['2']))]).toEqual(STORE);
  });
});

// ── The proposal ─────────────────────────────────────────────────────────────

const strapiOf = (h: Handlers) => {
  const run = runner(h);
  return { run, strapi: { execute: (qid: string, vars: any) => run(qid, vars) } as any };
};
const rikma = (members: string[], decisions: unknown[] = []) => () => ({
  data: { project: { data: { id: '1', attributes: { restime: 'feh', user_1s: { data: members.map((id) => ({ id })) }, decisions: { data: decisions } } } } }
});
const ctx = { userId: '7', fetch: undefined } as any;
const propose = (changes: unknown, strapi: any) =>
  (proposeRikmaToolsConfig.graphqlOperation as any)({ projectId: '1', changes }, ctx, { strapi });

describe('proposeRikmaTools', () => {
  it('opens one Decision with the proposer’s yes and the rikma’s clock', async () => {
    const { run, strapi } = strapiOf({
      pluginInstallsOfProject: () => installs(),
      pluginRikmaRead: rikma(['7', '8']),
      pluginDecisionCreate: () => ({ data: { createDecision: { data: { id: '55' } } } })
    });
    const res = await propose([{ op: 'off', key: 'gantt' }, { op: 'off', key: 'kanban' }], strapi);
    expect(res.data).toMatchObject({ applied: false, decisionId: '55' });
    expect(callsOf(run, 'pluginDecisionCreate')[0].vots).toMatchObject([{ what: true, users_permissions_user: '7' }]);
    expect(callsOf(run, '32createTimeGrama')).toMatchObject([{ whatami: 'decision', decision: '55' }]);
    expect(callsOf(run, 'pluginInstallCreate')).toEqual([]);
  });

  it('applies directly in a rikma of one', async () => {
    const { run, strapi } = strapiOf({ pluginInstallsOfProject: () => installs(), pluginRikmaRead: rikma(['7']) });
    expect((await propose([{ op: 'off', key: 'gantt' }], strapi)).data.applied).toBe(true);
    expect(callsOf(run, 'pluginInstallCreate')).toHaveLength(1);
    expect(callsOf(run, 'pluginDecisionCreate')).toEqual([]);
  });

  it('points at the standing proposal instead of opening a second one on the same tool', async () => {
    const standing = { id: '40', attributes: { pluginChange: [{ op: 'off', key: 'gantt' }] } };
    const { strapi } = strapiOf({ pluginInstallsOfProject: () => installs(), pluginRikmaRead: rikma(['7', '8'], [standing]) });
    await expect(propose([{ op: 'off', key: 'gantt' }], strapi)).rejects.toMatchObject({ code: 'CONFLICT', details: { decisionId: '40' } });
  });

  it('says "not available yet" on a backend without the collection, and refuses a core tool', async () => {
    const { strapi } = strapiOf({ pluginRikmaRead: rikma(['7', '8']) });
    await expect(propose([{ op: 'off', key: 'gantt' }], strapi)).rejects.toMatchObject({ code: 'UNAVAILABLE' });
    await expect(propose([{ op: 'off', key: 'votes' }], strapi)).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
  });
});

describe('countering a tools proposal', () => {
  const setup = () => {
    const attributes = {
      kind: 'plugin',
      archived: false,
      vots: [{ what: true, order: 0, ide: 8, users_permissions_user: { data: { id: '8' } } }],
      negodes: [],
      timegrama: { data: { id: '3' } },
      projects: { data: [{ id: '1', attributes: { restime: 'feh' } }] }
    };
    return strapiOf({
      decisionRoundRead: () => ({ data: { decision: { data: { id: '5', attributes } } } }),
      pluginDecisionRead: () => ({
        data: { decision: { data: { id: '5', attributes: { kind: 'plugin', pluginChange: [{ op: 'off', key: 'gantt' }, { op: 'off', key: 'kanban' }] } } } }
      })
    });
  };
  const counter = (extra: object, strapi: any) =>
    (counterDecisionConfig.graphqlOperation as any)({ projectId: '1', decisionId: '5', ...extra }, ctx, { strapi });

  it('puts some of the steps on the table, and keeps the version it replaced', async () => {
    const { run, strapi } = setup();
    await counter({ terms: { changes: [{ op: 'off', key: 'gantt' }] } }, strapi);
    const [vars] = callsOf(run, 'pluginDecisionCounter');
    expect(vars.change).toEqual([{ op: 'off', key: 'gantt' }]);
    expect(JSON.parse(vars.negodes[0].rechdes).terms.changes).toHaveLength(2);
    expect(callsOf(run, 'decisionRoundCounter')).toEqual([]);
  });

  it('"keep it as it is today" is a version with no steps', async () => {
    const { run, strapi } = setup();
    await counter({ keep: true }, strapi);
    expect(callsOf(run, 'pluginDecisionCounter')[0].change).toEqual([]);
  });
});

describe('what the plugins name exists', () => {
  it('every MCP tool and action of a plugin is real, and the action says which rikma', async () => {
    const [{ MCP_TOOL_MANIFEST }, { actionRegistry }] = await Promise.all([
      import('../mcp/toolManifest'),
      import('../actions/registry.js').then(async (m) => (await import('../actions/configs/index.js'), m))
    ]);
    for (const p of BUILTIN_PLUGINS) {
      for (const name of p.mcpTools ?? []) expect((MCP_TOOL_MANIFEST as any)[name]?.project, name).toBeTruthy();
      for (const key of p.startActions ?? []) {
        expect((actionRegistry.get(key) as any)?.paramSchema?.projectId, key).toBeTruthy();
      }
    }
  }, 60_000);
});
