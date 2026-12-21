import { beforeEach, describe, expect, it, vi } from 'vitest';
import { promoPlugin } from '$lib/plugins/hosted/promo/plugin';
import { HOSTED_KEYS, hostedPlugin } from '$lib/plugins/hosted';
import { builtinPlugin } from '$lib/plugins/builtin';
import { deleteHosted, NotARecordError, readHosted, saveHosted } from './hosted';
import { MAX_RECORDS_PER_TOOL, PAGE_LIMIT, RecordLimitError } from './records';
import { clearToolsetCache } from './installs';
import { fetchYoutube } from './youtube';
import { deleteHostedRecordConfig, saveHostedRecordsConfig } from '../actions/configs/hostedRecords';

/** The plugin-record collection in memory, answering the qids the store runs. */
function backend(opts: { installed?: boolean; extra?: number } = {}) {
  let next = 1;
  const rows: { id: string; pid: string; key: string; kind: string; rid: string; data: any }[] = [];
  const page = (list: typeof rows, start: number, limit: number) => ({
    data: {
      pluginRecords: {
        data: list.slice(start, start + limit).map((r) => ({ id: r.id, attributes: { recordId: r.rid, data: r.data, updatedAt: null } })),
        meta: { pagination: { total: list.length + (opts.extra ?? 0) } }
      }
    }
  });
  const run = vi.fn(async (qid: string, v: any): Promise<any> => {
    const mine = rows.filter((r) => r.pid === v.pid && r.key === v.key && (!v.kind || r.kind === v.kind));
    switch (qid) {
      case 'pluginInstallsOfProject':
        return { data: { pluginInstalls: { data: opts.installed === false ? [] : [{ id: '1', attributes: { pluginKey: 'promo', state: 'active' } }] } } };
      case 'pluginRecordsList':
        return page(mine, v.start, v.limit);
      case 'pluginRecordsByIds':
        return page(mine.filter((r) => v.rids.includes(r.rid)), 0, v.limit);
      case 'pluginRecordFind':
        return page(mine.filter((r) => r.rid === v.rid), 0, 2);
      case 'pluginRecordCount':
        return page(mine, 0, 1);
      case 'pluginRecordCreate':
        rows.push({ id: String(next++), pid: v.data.project, key: v.data.pluginKey, kind: v.data.kind, rid: v.data.recordId, data: v.data.data });
        return { data: {} };
      case 'pluginRecordUpdate':
        rows.find((r) => r.id === v.id)!.data = v.data.data;
        return { data: {} };
      case 'pluginRecordDelete':
        rows.splice(rows.findIndex((r) => r.id === v.id), 1);
        return { data: {} };
    }
    return {};
  });
  return { rows, run };
}

const item = { kind: 'item', data: { id: 'a', title: 'סרטון' } };
const pub = { kind: 'pub', data: { id: 'a.x', item: 'a', platform: 'x', lang: 'he' } };
const snap = (day: string, views: number) => ({ kind: 'snap', data: { id: `a.x.${day}`, pub: 'a.x', measuredOn: day, views } });

beforeEach(() => {
  clearToolsetCache();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('the registry', () => {
  it('every hosted plugin is a plugin a rikma can add', () => {
    for (const key of HOSTED_KEYS) {
      expect(builtinPlugin(key), key).not.toBeNull();
      expect(hostedPlugin(key)?.key).toBe(key);
    }
    expect(hostedPlugin('kanban')).toBeNull();
  });
});

describe('the hosted store', () => {
  it('saves a batch, reads it back, and saving it again changes nothing twice', async () => {
    const { rows, run } = backend();
    expect(await saveHosted(run, '5', promoPlugin, [snap('2026-12-01', 10), item, pub], '7')).toEqual({ created: 3, updated: 0 });
    expect(rows.map((r) => r.kind)).toEqual(['item', 'pub', 'snap']);
    expect(await saveHosted(run, '5', promoPlugin, [snap('2026-12-01', 12), item, pub], '7')).toEqual({ created: 0, updated: 3 });
    const all = await readHosted(run, '5', promoPlugin);
    expect(all.snap).toMatchObject([{ id: 'a.x.2026-12-01', views: 12 }]);
    expect((await readHosted(run, '6', promoPlugin)).item).toEqual([]);
  });

  it('writes nothing when one record is not valid, or is of a kind the plugin does not keep', async () => {
    const { rows, run } = backend();
    await expect(saveHosted(run, '5', promoPlugin, [item, { kind: 'pub', data: { id: 'p' } }], '7')).rejects.toThrow(NotARecordError);
    await expect(saveHosted(run, '5', promoPlugin, [item, { kind: 'constructor', data: { id: 'p' } }], '7')).rejects.toThrow(NotARecordError);
    await expect(saveHosted(run, '5', promoPlugin, [{ kind: 'item', data: null }], '7')).rejects.toThrow(NotARecordError);
    expect(rows).toEqual([]);
  });

  it('reads past one page', async () => {
    const { rows, run } = backend();
    for (let i = 0; i < PAGE_LIMIT + 3; i++) rows.push({ id: `r${i}`, pid: '5', key: 'promo', kind: 'item', rid: `i${i}`, data: { title: `t${i}` } });
    expect((await readHosted(run, '5', promoPlugin)).item).toHaveLength(PAGE_LIMIT + 3);
  });

  it('stops at the cap', async () => {
    const { run } = backend({ extra: MAX_RECORDS_PER_TOOL });
    await expect(saveHosted(run, '5', promoPlugin, [item], '7')).rejects.toThrow(RecordLimitError);
  });

  it('deletes an item with its publications and measurements, and leaves the others', async () => {
    const { rows, run } = backend();
    await saveHosted(run, '5', promoPlugin, [item, pub, snap('2026-12-01', 1), snap('2026-12-02', 2), { kind: 'item', data: { id: 'b', title: 'x' } }], '7');
    expect(await deleteHosted(run, '5', promoPlugin, { kind: 'item', id: 'a' })).toBe(4);
    expect(rows.map((r) => r.rid)).toEqual(['b']);
  });
});

describe('the actions', () => {
  const call = (config: any, params: any, run: any) =>
    config.graphqlOperation({ projectId: '5', pluginKey: 'promo', ...params }, { userId: '7' }, { strapi: { execute: (q: string, v: any) => run(q, v) } });

  it('save only while the rikma has the plugin', async () => {
    const off = backend({ installed: false });
    await expect(call(saveHostedRecordsConfig, { records: [item] }, off.run)).rejects.toMatchObject({ code: 'TOOL_OFF' });
    await expect(call(deleteHostedRecordConfig, { kind: 'item', recordId: 'a' }, off.run)).rejects.toMatchObject({ code: 'TOOL_OFF' });
    clearToolsetCache();
    const on = backend();
    expect((await call(saveHostedRecordsConfig, { records: [item] }, on.run)).data).toEqual({ created: 1, updated: 0 });
    await expect(call(saveHostedRecordsConfig, { records: [] }, on.run)).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    await expect(call(saveHostedRecordsConfig, { pluginKey: 'kanban', records: [item] }, on.run)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('are open to a member and check the rikma', () => {
    for (const c of [saveHostedRecordsConfig, deleteHostedRecordConfig]) {
      expect(c.authRules.map((r) => r.type)).toEqual(['jwt', 'projectMember']);
    }
  });
});

describe('YouTube', () => {
  it('asks for 50 videos at a time, with the key out of the address', async () => {
    const ids = Array.from({ length: 60 }, (_, i) => `video${String(i).padStart(6, '0')}`);
    const fetchFn = vi.fn(async (u: any, _init?: any) => {
      const asked = new URL(u).searchParams.get('id')!.split(',');
      return new Response(JSON.stringify({ items: asked.map((id) => ({ id, snippet: { publishedAt: '2026-12-01T10:00:00Z' }, statistics: { viewCount: '12' } })) }));
    });
    const out = await fetchYoutube([...ids, 'not an id'], 'k', fetchFn as any);
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(String(fetchFn.mock.calls[0][0])).not.toContain('key=');
    expect(out.size).toBe(60);
    expect(out.get(ids[0])).toEqual({ views: 12, likes: null, comments: null, publishedOn: '2026-12-01' });
  });
});
