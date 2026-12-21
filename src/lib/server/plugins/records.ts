/**
 * What a rikma's own tool keeps (docs/inprogress/PLAN_PLUGINS.md §3, plugin-record).
 *
 * A plugin in its own repo, with no server of its own for data, stores its
 * records here: per rikma, per tool, a `kind` it chooses ("item", "snapshot")
 * and an id it chooses, with a JSON body. 1lev1 does not read the body; it only
 * keeps it apart per rikma and tool, and caps it.
 *
 * The caller (the plugin-records actions) has already checked the frame token,
 * that the member belongs to the rikma, and that the tool is on there.
 */
import type { Run } from './installs';

export const MAX_RECORD_BYTES = 16 * 1024;
export const MAX_RECORDS_PER_TOOL = 20_000;
export const PAGE_LIMIT = 500;

/** Kinds and ids are the plugin's own words: short, plain, safe in a URL. */
const KIND = /^[a-z][a-z0-9_-]{0,31}$/;
const RECORD_ID = /^[A-Za-z0-9_.:@~-]{1,120}$/;

export const validKind = (v: unknown): v is string => typeof v === 'string' && KIND.test(v);
export const validRecordId = (v: unknown): v is string => typeof v === 'string' && RECORD_ID.test(v);

/** The body as it may be stored, or null when it is not a JSON object or too big. */
export function recordBody(v: unknown): Record<string, unknown> | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  let text: string;
  try {
    text = JSON.stringify(v);
  } catch {
    return null;
  }
  return Buffer.byteLength(text, 'utf8') <= MAX_RECORD_BYTES ? (JSON.parse(text) as Record<string, unknown>) : null;
}

export interface PluginRecord {
  id: string;
  data: Record<string, unknown>;
  updatedAt: string | null;
}

export interface Scope {
  projectId: string;
  pluginKey: string;
  kind: string;
}

export async function listRecords(
  run: Run,
  s: Scope,
  start = 0
): Promise<{ records: PluginRecord[]; total: number; next: number | null }> {
  const res = await run('pluginRecordsList', {
    pid: s.projectId,
    key: s.pluginKey,
    kind: s.kind,
    start: Math.max(0, Math.floor(start)),
    limit: PAGE_LIMIT
  });
  const rows = res?.data?.pluginRecords?.data;
  if (!Array.isArray(rows)) throw new Error('plugin records unreadable');
  const total = Number(res?.data?.pluginRecords?.meta?.pagination?.total ?? rows.length);
  const records = rows.map((r: any) => ({
    id: String(r?.attributes?.recordId ?? ''),
    data: (r?.attributes?.data ?? {}) as Record<string, unknown>,
    updatedAt: r?.attributes?.updatedAt ?? null
  }));
  const next = start + rows.length < total && rows.length > 0 ? start + rows.length : null;
  return { records, total, next };
}

async function findRow(run: Run, s: Scope, recordId: string): Promise<string | null> {
  const res = await run('pluginRecordFind', { pid: s.projectId, key: s.pluginKey, kind: s.kind, rid: recordId });
  const rows = res?.data?.pluginRecords?.data;
  if (!Array.isArray(rows)) throw new Error('plugin records unreadable');
  return rows[0]?.id ? String(rows[0].id) : null;
}

export class RecordLimitError extends Error {}

/** Create or replace one record. */
export async function putRecord(
  run: Run,
  s: Scope,
  recordId: string,
  data: Record<string, unknown>,
  userId: string
): Promise<{ id: string; created: boolean; updatedAt: string | null }> {
  const row = await findRow(run, s, recordId);
  if (row) {
    const res = await run('pluginRecordUpdate', { id: row, data: { data, updatedByUser: userId } });
    return { id: recordId, created: false, updatedAt: res?.data?.updatePluginRecord?.data?.attributes?.updatedAt ?? null };
  }
  const count = await run('pluginRecordCount', { pid: s.projectId, key: s.pluginKey });
  const total = Number(count?.data?.pluginRecords?.meta?.pagination?.total ?? 0);
  if (total >= MAX_RECORDS_PER_TOOL) throw new RecordLimitError('This tool keeps as many records as it may in this rikma');
  const res = await run('pluginRecordCreate', {
    data: {
      project: s.projectId,
      pluginKey: s.pluginKey,
      kind: s.kind,
      recordId,
      data,
      updatedByUser: userId
    }
  });
  return { id: recordId, created: true, updatedAt: res?.data?.createPluginRecord?.data?.attributes?.updatedAt ?? null };
}

/** Delete one record. False when there was none. */
export async function deleteRecord(run: Run, s: Scope, recordId: string): Promise<boolean> {
  const row = await findRow(run, s, recordId);
  if (!row) return false;
  await run('pluginRecordDelete', { id: row });
  return true;
}

/** How many rows are written at once for one batch. */
const WRITES_AT_ONCE = 6;

async function inTurns<T>(list: readonly T[], work: (x: T) => Promise<unknown>): Promise<void> {
  let next = 0;
  const worker = async () => {
    while (next < list.length) await work(list[next++]);
  };
  await Promise.all(Array.from({ length: Math.min(WRITES_AT_ONCE, list.length) }, worker));
}

/**
 * Create or replace several records of one kind: one read finds which exist,
 * then a write a record. The last word on an id wins. A failure part-way throws;
 * saving the same batch again is safe, because every record has its own id.
 */
export async function putRecords(
  run: Run,
  s: Scope,
  records: readonly { id: string; data: Record<string, unknown> }[],
  userId: string
): Promise<{ created: number; updated: number }> {
  const byId = new Map(records.map((r) => [r.id, r.data]));
  if (!byId.size) return { created: 0, updated: 0 };
  const res = await run('pluginRecordsByIds', {
    pid: s.projectId,
    key: s.pluginKey,
    kind: s.kind,
    rids: [...byId.keys()],
    limit: byId.size
  });
  const rows = res?.data?.pluginRecords?.data;
  if (!Array.isArray(rows)) throw new Error('plugin records unreadable');
  const rowOf = new Map<string, string>(rows.map((r: any) => [String(r?.attributes?.recordId ?? ''), String(r.id)]));
  const fresh = [...byId.keys()].filter((id) => !rowOf.has(id));
  if (fresh.length) {
    const count = await run('pluginRecordCount', { pid: s.projectId, key: s.pluginKey });
    const total = Number(count?.data?.pluginRecords?.meta?.pagination?.total ?? 0);
    if (total + fresh.length > MAX_RECORDS_PER_TOOL) {
      throw new RecordLimitError('This tool keeps as many records as it may in this rikma');
    }
  }
  await inTurns([...byId], async ([recordId, data]) => {
    const row = rowOf.get(recordId);
    if (row) await run('pluginRecordUpdate', { id: row, data: { data, updatedByUser: userId } });
    else
      await run('pluginRecordCreate', {
        data: { project: s.projectId, pluginKey: s.pluginKey, kind: s.kind, recordId, data, updatedByUser: userId }
      });
  });
  return { created: fresh.length, updated: byId.size - fresh.length };
}

/** Delete several records of one kind; the ones that are not there are skipped. */
export async function deleteRecords(run: Run, s: Scope, ids: readonly string[]): Promise<number> {
  let gone = 0;
  await inTurns([...new Set(ids)], async (id) => {
    if (await deleteRecord(run, s, id)) gone++;
  });
  return gone;
}

/** Every record of a kind: the first page says how many there are, the rest are read together. */
export async function listAllRecords(run: Run, s: Scope): Promise<PluginRecord[]> {
  const first = await listRecords(run, s);
  const starts: number[] = [];
  for (let at = first.next; at !== null && at < first.total; at += PAGE_LIMIT) starts.push(at);
  const rest = await Promise.all(starts.map((start) => listRecords(run, s, start)));
  return [first, ...rest].flatMap((p) => p.records);
}
