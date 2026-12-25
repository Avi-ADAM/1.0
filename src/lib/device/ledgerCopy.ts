/**
 * The rikma's ledger from this device's own copy: what stands here already, a newer one
 * from the server when there is one, and whether the two arrive at the same numbers.
 */
import { heldBooks, heldSources, type HeldBooks } from '$lib/consent/heldSources';
import { LEDGER_QUERY, ledgerRows, valueSources, type Entity, type ValueSource } from '$lib/consent/ledgerRows';
import type { ValueSourceRow } from '$lib/consent/specs/ledgerLazy';
import { compareAnswers, type Verdict } from '$lib/dataLayer/compare';
import { askDevice } from './deviceDb';
import type { DeviceCopy } from './names';

/** The lines, and where they came from. `project` names people and things; the server's own list has only ids. */
export type LedgerLines = { value: ValueSource[]; held: ValueSourceRow[] | null; money: HeldBooks | null; project: Entity | null };
export type LedgerCopy = LedgerLines & { tag: string; at: number };

function linesOf(copy: DeviceCopy | null): LedgerCopy | null {
  const project = (copy?.data.project as { data?: Entity | null } | undefined)?.data;
  if (!copy || !project) return null;
  const rows = ledgerRows(project);
  return { tag: copy.tag, at: copy.at, project, value: valueSources(rows.value), held: heldSources(rows.held), money: heldBooks(rows.held) };
}

const ask = (uid: string, projectId: string, more: { keep?: Parameters<typeof askDevice>[0]['keep']; seen?: number } = {}) =>
  askDevice({ uid, name: `project:${projectId}`, query: LEDGER_QUERY, variables: { id: projectId }, ...more }).then(linesOf);

export const savedLedger = (uid: string, projectId: string): Promise<LedgerCopy | null> => ask(uid, projectId);

/** `away`: the server did not answer. `no`: it answered that there is no copy to be had here. */
export type Fresh = { copy: LedgerCopy | null } | 'away' | 'no';

export async function freshLedger(uid: string, projectId: string, had: string | null, fetchFn: typeof fetch = fetch): Promise<Fresh> {
  let res: Response;
  try {
    res = await fetchFn(`/api/device/${projectId}`, {
      credentials: 'include',
      cache: 'no-store',
      headers: had ? { 'If-None-Match': `"${had}"` } : {}
    });
  } catch {
    return 'away';
  }
  if (res.status === 304) return { copy: await ask(uid, projectId, { seen: Date.now() }) };
  if (!res.ok) return res.status >= 500 ? 'away' : 'no';
  return { copy: await ask(uid, projectId, { keep: await res.json() }) };
}

/** The server's own arithmetic over the same rows. Null when it did not answer. */
export async function serverLedger(projectId: string, fetchFn: typeof fetch = fetch): Promise<LedgerLines | null> {
  try {
    const res = await fetchFn(`/api/consent/value/${projectId}`, { credentials: 'include' });
    if (!res.ok) return null;
    const { sources, held } = await res.json();
    return Array.isArray(sources) ? { value: sources, held: Array.isArray(held) ? held : null, money: null, project: null } : null;
  } catch {
    return null;
  }
}

export function sameLedger(server: LedgerLines, device: LedgerLines): Verdict {
  const plain = (l: LedgerLines) => JSON.parse(JSON.stringify({ value: l.value, ...(server.held ? { held: l.held } : {}) }));
  return compareAnswers(plain(server), plain(device));
}

export function reportCheck(projectId: string, verdict: Verdict, fetchFn: typeof fetch = fetch): void {
  void fetchFn(`/api/device/${projectId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(verdict)
  }).catch(() => {});
}
