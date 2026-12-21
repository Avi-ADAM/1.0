/**
 * The store behind every hosted plugin (docs/HOWTO_ADD_PLUGIN.md): reads and
 * writes a plugin's records for one rikma, each through the plugin's own gate.
 *
 * Today a record is a row of plugin-record in Strapi. Everything a plugin does
 * goes through these three functions, so where the rows live can change (the
 * rikma's Space, PLAN_PLUGINS "where the data lives") without touching a plugin.
 *
 * The caller has already checked that the member belongs to the rikma.
 */
import type { HostedData, HostedPlugin, HostedRecord, RecordRef } from '$lib/plugins/hosted/types';
import type { Run } from './installs';
import { deleteRecords, listAllRecords, putRecords, recordBody } from './records';

const scopeOf = (plugin: HostedPlugin, projectId: string, kind: string) => ({ projectId: String(projectId), pluginKey: plugin.key, kind });

/** Everything the plugin keeps in this rikma. A row its gate refuses is left out. Throws when it cannot be read. */
export async function readHosted(run: Run, projectId: string, plugin: HostedPlugin): Promise<HostedData> {
  const kinds = Object.keys(plugin.kinds);
  const lists = await Promise.all(kinds.map((kind) => listAllRecords(run, scopeOf(plugin, projectId, kind))));
  return Object.fromEntries(
    kinds.map((kind, i) => {
      // Two rows of one id (two first saves at the same moment): the later one is read.
      const byId = new Map<string, HostedRecord>();
      for (const row of lists[i]) {
        const record = plugin.kinds[kind]({ ...row.data, id: row.id });
        if (record) byId.set(record.id, record);
      }
      return [kind, [...byId.values()]];
    })
  );
}

export class NotARecordError extends Error {}

/** Save records of any of the plugin's kinds. Nothing is written when one of them is not valid. */
export async function saveHosted(
  run: Run,
  projectId: string,
  plugin: HostedPlugin,
  records: readonly { kind: string; data: unknown }[],
  userId: string
): Promise<{ created: number; updated: number }> {
  const byKind = new Map<string, { id: string; data: Record<string, unknown> }[]>();
  records.forEach((r, i) => {
    const gate = Object.hasOwn(plugin.kinds, r?.kind) ? plugin.kinds[r.kind] : null;
    if (!gate) throw new NotARecordError(`record ${i}: ${plugin.key} keeps no "${String(r?.kind)}"`);
    const clean = r.data && typeof r.data === 'object' && !Array.isArray(r.data) ? gate(r.data as Record<string, unknown>) : null;
    if (!clean) throw new NotARecordError(`record ${i}: not a valid ${r.kind}`);
    const { id, ...rest } = clean;
    const data = recordBody(rest);
    if (!data) throw new NotARecordError(`record ${i}: too long to keep`);
    byKind.set(r.kind, [...(byKind.get(r.kind) ?? []), { id, data }]);
  });
  const out = { created: 0, updated: 0 };
  // In the order the plugin declares its kinds, so what others point at is there first.
  for (const kind of Object.keys(plugin.kinds)) {
    const rows = byKind.get(kind);
    if (!rows) continue;
    const done = await putRecords(run, scopeOf(plugin, projectId, kind), rows, userId);
    out.created += done.created;
    out.updated += done.updated;
  }
  return out;
}

/** Delete a record and what goes away with it. */
export async function deleteHosted(run: Run, projectId: string, plugin: HostedPlugin, ref: RecordRef): Promise<number> {
  const also = plugin.dependents ? plugin.dependents(ref, await readHosted(run, projectId, plugin)) : [];
  let gone = 0;
  // What depends on the record first: a failure half-way leaves nothing pointing at nothing.
  for (const kind of [...new Set(also.map((r) => r.kind))]) {
    gone += await deleteRecords(run, scopeOf(plugin, projectId, kind), also.filter((r) => r.kind === kind).map((r) => r.id));
  }
  return gone + (await deleteRecords(run, scopeOf(plugin, projectId, ref.kind), [ref.id]));
}
