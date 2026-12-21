import { describe, expect, it, vi } from 'vitest';
import { deleteRecord, listRecords, MAX_RECORD_BYTES, putRecord, recordBody, validKind, validRecordId } from './records';

/**
 * A rikma's own tool's records (PLAN_PLUGINS, plugin-record): kept apart per
 * rikma, tool and kind, capped, and the body never read.
 */

const S = { projectId: '5', pluginKey: 'c-abc123xyz0', kind: 'item' };

describe('plugin records', () => {
  it('takes plain kinds and ids only', () => {
    expect(validKind('snapshot')).toBe(true);
    expect(validKind('Snap')).toBe(false);
    expect(validKind('')).toBe(false);
    expect(validRecordId('yt:_r-pC9ld-SI@he')).toBe(true);
    expect(validRecordId('a/b')).toBe(false);
    expect(validRecordId('x'.repeat(121))).toBe(false);
  });

  it('caps the body at 16 KB of JSON object', () => {
    expect(recordBody({ views: 61 })).toEqual({ views: 61 });
    expect(recordBody([1, 2])).toBeNull();
    expect(recordBody('text')).toBeNull();
    expect(recordBody({ t: 'x'.repeat(MAX_RECORD_BYTES) })).toBeNull();
  });

  it('updates the row it finds, creates one otherwise, and never crosses tools', async () => {
    const calls: [string, any][] = [];
    const run = vi.fn(async (qid: string, vars: any) => {
      calls.push([qid, vars]);
      if (qid === 'pluginRecordFind') return { data: { pluginRecords: { data: vars.rid === 'old' ? [{ id: '9' }] : [] } } };
      if (qid === 'pluginRecordCount') return { data: { pluginRecords: { meta: { pagination: { total: 3 } } } } };
      return { data: {} };
    });
    expect((await putRecord(run, S, 'old', { a: 1 }, '7')).created).toBe(false);
    expect((await putRecord(run, S, 'new', { a: 2 }, '7')).created).toBe(true);
    const create = calls.find(([q]) => q === 'pluginRecordCreate')![1];
    expect(create.data).toMatchObject({ project: '5', pluginKey: 'c-abc123xyz0', kind: 'item', recordId: 'new' });
    for (const [q, v] of calls.filter(([q]) => q === 'pluginRecordFind')) expect(v).toMatchObject({ pid: '5', key: 'c-abc123xyz0', kind: 'item' });
    expect(await deleteRecord(run, S, 'missing')).toBe(false);
  });

  it('refuses a new record past the cap', async () => {
    const run = vi.fn(async (qid: string) =>
      qid === 'pluginRecordFind'
        ? { data: { pluginRecords: { data: [] } } }
        : { data: { pluginRecords: { meta: { pagination: { total: 20_000 } } } } }
    );
    await expect(putRecord(run, S, 'n', {}, '7')).rejects.toThrow();
  });

  it('pages a kind', async () => {
    const run = vi.fn(async () => ({
      data: { pluginRecords: { data: [{ id: '1', attributes: { recordId: 'a', data: { v: 1 }, updatedAt: 't' } }], meta: { pagination: { total: 2 } } } }
    }));
    expect(await listRecords(run, S, 0)).toEqual({ records: [{ id: 'a', data: { v: 1 }, updatedAt: 't' }], total: 2, next: 1 });
  });
});
