/**
 * "Who transfers to whom, if we split now" — the preview the main sales page
 * shows before anyone opens the split screen (canvas "DesktopOverview").
 *
 * The arithmetic of `prPr/whowhat.svelte` (the peer path; the collective site
 * share is off there, `COLLECTIVE_SITE_SHARE = false`), over the same three
 * functions it uses: `memberShares` for who holds how much of the rikma,
 * `shareIncome` for what each one gets of the money, and `matchTransfers` for
 * who hands money to whom. The scheduled run
 * (`planAutoSplit`) writes these numbers.
 *
 * A rikma that brought a resource here (`owner_project`) gets a row in
 * `partners` and its own transfers, marked `toProject`: its share is paid like
 * anybody's, and is not left with whoever holds the money.
 */

import { memberShares, partnersIn, rikmaKey } from './memberShares';
import { matchTransfers } from './matchTransfers';
import { shareIncome } from './coverSplit';
import type { CoverSteps } from './coverView';
import { coverRecord, type CoverRecord } from './covered';

type Rel = { data?: { id?: string | number | null } | null } | null | undefined;

export type PreviewUser = { id: string | number; attributes: { username: string } };
export type PreviewContribution = {
  attributes: {
    total?: number | null;
    users_permissions_user?: Rel;
    owner_project?: { data?: { id?: string | number | null; attributes?: { projectName?: string | null } | null } | null } | null;
  };
};
export type PreviewStipend = {
  attributes?: { funder?: Rel; recipient?: Rel; equityCredit?: number | string | null; equityDebit?: number | string | null };
};
export type PreviewSale = { attributes: { in: number | string | null; splited?: boolean | null; users_permissions_user?: Rel } };

export type PreviewTransfer = {
  /** The member paid — or `rikma:<id>` for a partner rikma, which no member id can equal. */
  toId: string | number;
  toName: string;
  amount: number;
  /** The partner rikma this leg goes to; absent on a leg to a member. */
  toProject?: string;
};
export type PreviewRow = {
  uid: string | number;
  username: string;
  /** Percent of the rikma's value. */
  p: number;
  /** Unsplit money this member holds. */
  ihave: number;
  /** Their fair share of what is being split. */
  x: number;
  /** How much of `x` covers what they brought; the rest is their part of the surplus. */
  cover: number;
  /** Surplus to hand on. */
  noten: number;
  /** Deficit to receive. */
  meca: number;
  le: PreviewTransfer[];
};
export type PreviewPartner = {
  pid: string;
  projectName: string;
  /** Percent of the rikma's value. */
  p: number;
  /** Its share of what is being split. */
  x: number;
  /** How much of `x` covers what it brought. */
  cover: number;
};

const idOf = (r: Rel) => r?.data?.id;

export function splitPreview(input: {
  users: readonly PreviewUser[];
  fmiData?: readonly PreviewContribution[];
  rikmashes?: readonly PreviewContribution[];
  stipendPayments?: readonly PreviewStipend[];
  sales: readonly PreviewSale[];
  /** What earlier splits covered (`coveredBefore`). Without it the money goes by the shares alone. */
  covered?: Readonly<Record<string, number>>;
}): {
  revach: number;
  rows: PreviewRow[];
  partners: PreviewPartner[];
  /** What the split writes down (`Tosplit.cover`); its amounts add up to `revach`. */
  cover: CoverRecord;
  /** What everyone was missing, and how the money went: to cover it, and beyond it. */
  steps: CoverSteps;
} {
  const { users, fmiData = [], rikmashes = [], stipendPayments = [], sales, covered } = input;
  const unsplit = sales.filter((s) => !s.attributes.splited);
  // Every unsplit sale, whoever holds it. The caller passes only sales that may
  // go into a split (`freeSale`): money counted here and not linked to the
  // split would be divided again by the next one.
  const revach = unsplit.reduce((t, s) => t + Number(s.attributes.in ?? 0), 0);

  // cal(): what each member holds.
  const dictidi: Record<string, number> = {};
  for (const u of users) {
    for (const s of unsplit) {
      if (idOf(s.attributes.users_permissions_user) === u.id) {
        dictidi[u.id] = (dictidi[u.id] ?? 0) + Number(s.attributes.in ?? 0);
      }
    }
    if (!(u.id in dictidi)) dictidi[u.id] = 0;
  }

  // buildBase(): each member's share of the rikma's value.
  const value = memberShares({
    users,
    fmiData,
    rikmashes,
    stipendPayments,
    partners: partnersIn(rikmashes)
  });
  const share = shareIncome(revach, value, covered);
  const rows: PreviewRow[] = value.rows.map(({ uid, username, p }) => ({
    uid,
    username,
    p,
    ihave: dictidi[uid] || 0,
    x: 0,
    cover: 0,
    noten: 0,
    meca: 0,
    le: []
  }));

  // distribute(): fair share → surplus / deficit → greedy matching.
  for (const r of rows) {
    const mine = share.ofMember(r.uid);
    r.x = mine.amount;
    r.cover = mine.cover;
    const surplus = r.ihave - r.x;
    if (surplus < -0.000001) {
      r.meca = -surplus;
      r.noten = 0;
    } else if (surplus > 0.000001) {
      r.noten = surplus;
      r.meca = 0;
    }
  }
  const partners: PreviewPartner[] = value.partnerRows
    .filter((r) => r.total > 0)
    .map((r) => {
      const { amount, cover } = share.ofPartner(r.pid);
      return { pid: String(r.pid), projectName: r.projectName, p: r.p, x: amount, cover };
    });

  const legs = matchTransfers<PreviewRow, Omit<PreviewTransfer, 'amount'>>(
    rows.map((r) => ({ of: r, id: r.uid, give: r.noten })),
    [
      ...rows.map((r) => ({ of: { toId: r.uid, toName: r.username }, id: r.uid, need: r.meca })),
      ...partners.map((r) => ({
        of: { toId: rikmaKey(r.pid), toName: r.projectName, toProject: r.pid },
        id: r.pid,
        need: r.x,
        outside: true
      }))
    ]
  );
  for (const leg of legs) leg.from.le.push({ ...leg.to, amount: leg.amount });
  const steps = { need: share.need, cover: share.cover, surplus: share.surplus };
  return { revach, rows, partners, cover: coverRecord(share.rows), steps };
}

/**
 * Does this giver hand money to a *member*? Their line of the split then waits
 * for the members' transfers to arrive (`finishReceipt`). A giver who pays only
 * partner rikmas waits for nobody here: a rikma may take its time to choose who
 * holds its money, and that must not hold up what the host's members earned.
 */
export const givesToMember = (r: { noten: number; le: readonly { toProject?: string | null }[] }): boolean =>
  r.noten > 0 && !(r.le.length > 0 && r.le.every((l) => l.toProject != null));
