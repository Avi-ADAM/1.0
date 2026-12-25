/**
 * A rikma's rows as the lines of its ledger: what each one brought (`value/`) and whose
 * hands the money is in (`held/`). Pure, and the only place that reads a row's shape, so
 * the server (REST) and a member's own copy (SQL on the device, LEDGER_QUERY) cannot
 * arrive at two different ledgers from the same rows.
 */

import { NOBODY, VALUE_BOOK, type LedgerEntry } from './ledger';
import type { HeldRows, HeldSale, HeldSplit, HeldTransfer } from './heldSources';
import { pickRateRow, resolveRate } from '$lib/timers/rate';
import { roundHours, workValue } from '$lib/timers/precision';

export type ValueSource = Pick<LedgerEntry, 'account' | 'source' | 'basis' | 'because'> & { amount: string };

export type Row = { id: string | number; attributes?: Record<string, any> };
export const relId = (rel: any): string | null => (rel?.data?.id != null ? String(rel.data.id) : null);
const relIds = (rel: any): string[] => (Array.isArray(rel?.data) ? rel.data.map((r: Row) => String(r.id)) : []);
export const agorot = (x: unknown): bigint => {
  const n = Math.round((Number(x) || 0) * 100);
  return Number.isSafeInteger(n) ? BigInt(n) : 0n;
};
const num = (x: unknown): number | null => {
  const n = x == null || x === '' ? NaN : Number(x);
  return Number.isFinite(n) ? n : null;
};

export type ValueRows = { missions: Row[]; resources: Row[]; stipends: Row[]; approvals: Row[] };

/**
 * Which closed approvals each finished-mission row rests on. A finish row names its
 * own; an hours approval grew the row of its mission at its rate, by the rule that
 * filed it (`pickRateRow`).
 */
function approvalsByRow(missions: Row[], approvals: Row[]): Map<string, string[]> {
  const byRow = new Map<string, string[]>();
  const add = (rowId: string, approvalId: string) => byRow.set(rowId, [...(byRow.get(rowId) ?? []), approvalId]);
  const named = new Set<string>();
  const open = new Map<string, Array<{ id: string; noofhours: number; perhour: number | null }>>();
  for (const row of missions) {
    const a = row.attributes ?? {};
    const own = relIds(a.finiapruvals);
    for (const id of own) {
      named.add(id);
      add(String(row.id), id);
    }
    const stage = relId(a.mesimabetahalich);
    if (own.length || !stage) continue;
    open.set(stage, [
      ...(open.get(stage) ?? []),
      { id: String(row.id), noofhours: num(a.noofhours) ?? 0, perhour: num(a.perhour) }
    ]);
  }
  for (const row of approvals) {
    const a = row.attributes ?? {};
    const id = String(row.id);
    const stage = relId(a.mesimabetahalich);
    if (named.has(id) || !stage) continue;
    const rate = resolveRate(
      a.perhour,
      a.timer?.data?.attributes?.rate,
      a.mesimabetahalich?.data?.attributes?.perhour
    );
    const target = pickRateRow(open.get(stage), rate);
    if (target) add(target.id, id);
  }
  return byRow;
}

/** The rows as ledger positions. Pure; a row worth nothing is left out. */
export function valueSources(rows: ValueRows): ValueSource[] {
  const out: ValueSource[] = [];
  const put = (holder: string, source: string, amount: bigint, more: Partial<ValueSource> = {}) => {
    if (amount !== 0n) out.push({ account: `${VALUE_BOOK}${holder}`, source, amount: String(amount), ...more });
  };
  const person = (rel: any) => {
    const id = relId(rel);
    return id === null ? NOBODY : `user:${id}`;
  };
  const evidence = (kind: string, ids: string[]): Partial<ValueSource> =>
    ids.length ? { because: ids.map((id) => `${kind}:${id}`) } : {};

  const approved = approvalsByRow(rows.missions, rows.approvals);
  for (const row of rows.missions) {
    const a = row.attributes ?? {};
    const amount = agorot(a.total);
    const hours = num(a.noofhours);
    const rate = num(a.perhour) ?? num(a.mesimabetahalich?.data?.attributes?.perhour);
    // Said only when it is true of this row: an old one may carry a total typed by hand.
    const priced = hours !== null && rate !== null && agorot(workValue(hours, rate)) === amount;
    put(person(a.users_permissions_user), `finnished-mission:${row.id}`, amount, {
      ...(priced ? { basis: { minutes: Math.round(roundHours(hours) * 60), perhour: rate } } : {}),
      ...evidence('finiapruval', approved.get(String(row.id)) ?? [])
    });
  }

  for (const row of rows.resources) {
    const a = row.attributes ?? {};
    // A partner rikma's stake is its own, never also of the member recorded on it.
    const partner = relId(a.owner_project);
    put(
      partner === null ? person(a.users_permissions_user) : `rikma:${partner}`,
      `rikmash:${row.id}`,
      agorot(a.total),
      evidence('maap', relIds(a.maaps))
    );
  }

  for (const row of rows.stipends) {
    const a = row.attributes ?? {};
    const source = `stipend-payment:${row.id}`;
    const [funder, recipient] = [person(a.funder), person(a.recipient)];
    const [credit, debit] = [agorot(a.equityCredit), agorot(a.equityDebit)];
    // The row is its own approval: the two sides say yes on the payment itself.
    const because = evidence('stipend-payment', [String(row.id)]);
    if (funder === recipient) put(funder, source, credit - debit, because);
    else {
      put(funder, source, credit, because);
      put(recipient, source, -debit, because);
    }
  }
  return out;
}

export function saleOf(row: Row): HeldSale {
  const a = row.attributes ?? {};
  return {
    id: String(row.id),
    holder: relId(a.users_permissions_user),
    amount: agorot(a.in),
    open: a.holderStatus === 'open',
    silent: a.confirmedBy === 'timeout'
  };
}

function transferOf(row: Row): HeldTransfer {
  const a = row.attributes ?? {};
  return {
    id: String(row.id),
    from: relId(a.usersend),
    to: relId(a.userrecive),
    amount: agorot(a.amount),
    confirmed: a.confirmed === true,
    // A site-share leg names the receiving rikma too, and is not a partner's share.
    outside: a.isSiteShare === true ? 'site' : relId(a.recive_project) !== null ? 'rikma' : null
  };
}

export function splitOf(row: Row): HeldSplit {
  const a = row.attributes ?? {};
  return {
    id: String(row.id),
    finished: a.finished === true,
    entries: (a.hervachti ?? []).filter(Boolean).map((e: Record<string, any>) => ({
      member: relId(e.users_permissions_user) ?? '',
      amount: e.amount ?? null,
      noten: e.noten ?? null,
      mekabel: e.mekabel ?? null
    })),
    transfers: (a.halukas?.data ?? []).map(transferOf),
    sales: (a.sales?.data ?? []).map(saleOf)
  };
}

/**
 * The same rows in one question, as a member's device asks its own copy. The copy holds
 * exactly what is named here ($lib/dataLayer/slice), so name only what every member of the
 * rikma may read in full: what is on the device, its owner can read.
 */
export const LEDGER_QUERY = /* GraphQL */ `
  query RikmaLedger($id: ID!) {
    project(id: $id) { data { id attributes {
      projectName
      user_1s(pagination: { limit: -1 }) { data { ...Person } }
      finnished_missions(pagination: { limit: -1 }) { data { id attributes {
        missionName total noofhours perhour
        users_permissions_user { data { ...Person } }
        mesimabetahalich { data { id attributes { perhour } } }
        finiapruvals(pagination: { limit: -1 }) { data { id } }
      } } }
      rikmashes(pagination: { limit: -1 }) { data { id attributes {
        name total
        users_permissions_user { data { ...Person } }
        owner_project { data { id attributes { projectName } } }
        maaps(pagination: { limit: -1 }) { data { id } }
      } } }
      stipend_payments(pagination: { limit: -1 }) { data { id attributes {
        status equityCredit equityDebit cycleStart
        funder { data { ...Person } }
        recipient { data { ...Person } }
      } } }
      mesimabetahaliches(pagination: { limit: -1 }) { data { id attributes {
        perhour
        finiapruvals(pagination: { limit: -1 }) { data { id attributes {
          archived perhour
          timer { data { id attributes { rate } } }
        } } }
      } } }
      sales(pagination: { limit: -1 }) { data { ...Sale } }
      tosplits(pagination: { limit: -1 }) { data { id attributes {
        name finished
        hervachti(pagination: { limit: -1 }) { amount noten mekabel users_permissions_user { data { ...Person } } }
        halukas(pagination: { limit: -1 }) { data { id attributes {
          amount confirmed isSiteShare
          usersend { data { ...Person } }
          userrecive { data { ...Person } }
          recive_project { data { id attributes { projectName } } }
        } } }
        sales(pagination: { limit: -1 }) { data { ...Sale } }
      } } }
    } } }
  }
  fragment Person on UsersPermissionsUserEntity { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } }
  fragment Sale on SaleEntity { id attributes {
    in date splited holderStatus confirmedBy
    users_permissions_user { data { ...Person } }
    matanot { data { id attributes { name } } }
  } }
`;

export type Entity = { id: string | number; attributes: Record<string, any> };
const byId = (a: Row, b: Row) => Number(a.id) - Number(b.id);

/** LEDGER_QUERY's answer as the rows the two readers below take, in the order the server reads them. */
export function ledgerRows(project: Entity): { value: ValueRows; held: HeldRows } {
  const a = project.attributes;
  const list = (rel: any): Entity[] => [...(rel?.data ?? [])].sort(byId);
  return {
    value: {
      missions: list(a.finnished_missions),
      resources: list(a.rikmashes),
      stipends: list(a.stipend_payments).filter((s) => s.attributes.status === 'confirmed'),
      approvals: list(a.mesimabetahaliches)
        .flatMap((stage) =>
          list(stage.attributes.finiapruvals)
            .filter((f) => f.attributes.archived === true)
            .map((f) => ({ id: f.id, attributes: { ...f.attributes, mesimabetahalich: { data: { id: stage.id, attributes: { perhour: stage.attributes.perhour } } } } }))
        )
        .sort(byId)
    },
    held: {
      sales: list(a.sales).filter((s) => s.attributes.splited !== true).map(saleOf),
      splits: list(a.tosplits).map(splitOf)
    }
  };
}
