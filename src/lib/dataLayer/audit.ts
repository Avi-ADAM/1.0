/**
 * One line for every row that was written: who, by what road, which row, whose it is and
 * which fields. Never a value. It is written inside the same transaction as the rows, so
 * there is no write without its line (docs/inprogress/PLAN_OWN_DATA_LAYER.md §3).
 */
import type { Dialect, Run } from './dialect';
import { spaceOf, typeOf } from './space';
import { newUid } from './uid';
import type { Written } from './write';

export type By = { user?: string | number | null; caller: string; via?: string | null; action?: string | null; request?: string | null };
export type Line = { op: Written['op']; uid: string; id: number; space: string | null; fields: string[] };

/** The writes as lines: a row that was written several times over gets one. */
export async function linesOf(run: Run, d: Dialect, written: Written[]): Promise<Line[]> {
  const lines = new Map<string, Line>();
  for (const w of written) {
    const key = `${w.uid}:${w.id}`;
    const line = lines.get(key);
    if (!line) lines.set(key, { op: w.op, uid: w.uid, id: w.id, space: w.space ?? null, fields: [...w.fields] });
    else {
      line.fields = [...new Set([...line.fields, ...w.fields])];
      if (w.op === 'delete') Object.assign(line, { op: 'delete', space: w.space ?? null });
    }
  }
  // Now that everything is tied to what it belongs to; a deleted row was asked before it went.
  for (const line of lines.values()) if (line.op !== 'delete') line.space = await spaceOf(run, d, line.uid, line.id);
  return [...lines.values()];
}

export async function keepLines(run: Run, d: Dialect, lines: Line[], by: By, at = Date.now()) {
  for (const l of lines) {
    const row = [newUid(at), at, by.user == null ? null : String(by.user), by.caller, by.via ?? null, by.action ?? null, by.request ?? null, l.op, typeOf(l.uid), l.id, l.space, l.fields.join(' ')];
    await run(
      `insert into own.audit (id, at, actor, caller, via, action, request, op, type, row_id, space, fields) values (${row.map((_, i) => d.param(i + 1)).join(', ')})`,
      row
    );
  }
}
