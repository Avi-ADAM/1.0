import { nameFieldsOf } from '$lib/translation/displayName.js';
/**
 * Each partner's share of the rikma's value — the `buildBase()` step of
 * `prPr/whowhat.svelte`, the arithmetic every split runs on.
 *
 * Value comes from three places: finished missions (approved hours × rate),
 * received resources (rikmash), and confirmed stipend payments, which credit
 * the funder and debit the recipient (PLAN_STIPEND §5 — only `confirmed` rows
 * ever reach here, the qid filters them). `splitPreview` and the split page
 * both read it, so the share a partner sees is the share the split will use.
 *
 * A resource can belong to a partner rikma instead of a person
 * (`owner_project`, docs/inprogress/PLAN_RIKMA_AS_PARTNER.md §1.2). Its value is then
 * credited to that rikma's row in `partnerRows` — never also to the member who
 * happens to be recorded on it.
 */

type Rel = { data?: { id?: string | number | null } | null } | null | undefined;

export type ShareUser = { id: string | number; attributes: { username: string } };
export type ShareContribution = {
  attributes: { total?: number | null; users_permissions_user?: Rel; owner_project?: Rel };
};
export type SharePartner = { id: string | number; attributes: { projectName?: string | null } };
export type ShareStipend = {
  attributes?: { funder?: Rel; recipient?: Rel; equityCredit?: number | string | null; equityDebit?: number | string | null };
};

export type MemberShare = {
  uid: string | number;
  username: string;
  /** The value this member brought, in the rikma's currency. */
  total: number;
  /** Percent of the rikma's value. */
  p: number;
};

export type PartnerShare = {
  pid: string | number;
  projectName: string;
  /** The value this partner rikma brought, in the host's currency. */
  total: number;
  /** Percent of the host's value. */
  p: number;
};

export type MemberSharesResult = {
  /** The rikma's whole value — every contribution, members' or not. */
  net: number;
  /** One row per current member, in the order of `users`. */
  rows: MemberShare[];
  /** One row per partner rikma passed in `partners`, in that order. */
  partnerRows: PartnerShare[];
  /**
   * Value whose owner is not a current member (someone who left, a stipend
   * funder from outside, a partner rikma not passed in `partners`). It still
   * counts in `net`, so members' and partners' shares sum to less than 100% by
   * exactly this much.
   */
  others: number;
};

const idOf = (r: Rel) => r?.data?.id;

/** A partner rikma's id in a list that also holds members: no member id can equal it. */
export const rikmaKey = (projectId: string | number): string => `rikma:${projectId}`;

/**
 * The partner rikmas a list of resources belongs to, each once, in order.
 *
 * Read off the resources themselves and not off the stakes: a stake that ended
 * leaves its value behind (PLAN_RIKMA_AS_PARTNER §7), so the rikma goes on
 * being paid for it. A rikma whose name was not selected comes back nameless,
 * never missing.
 */
export function partnersIn(rikmashes: readonly ShareContribution[] | null | undefined): SharePartner[] {
  const found = new Map<string, SharePartner>();
  for (const r of rikmashes ?? []) {
    const owner = r?.attributes?.owner_project?.data as
      | { id?: string | number | null; attributes?: { projectName?: string | null } | null }
      | null
      | undefined;
    if (owner?.id == null) continue;
    const key = String(owner.id);
    const projectName = owner.attributes?.projectName ?? '';
    const known = found.get(key);
    if (!known) found.set(key, { id: key, attributes: { projectName } });
    else if (!known.attributes.projectName && projectName) known.attributes.projectName = projectName;
  }
  return [...found.values()];
}

export function memberShares(input: {
  users: readonly ShareUser[];
  fmiData?: readonly ShareContribution[];
  rikmashes?: readonly ShareContribution[];
  stipendPayments?: readonly ShareStipend[];
  /** Rikmas holding a stake in this one (active or ended — an ended stake keeps its value): `partnersIn(rikmashes)`. */
  partners?: readonly SharePartner[];
}): MemberSharesResult {
  const { users, fmiData = [], rikmashes = [], stipendPayments = [], partners = [] } = input;

  const dictid: Record<string, number> = {};
  const byProject: Record<string, number> = {};
  for (const r of rikmashes) {
    const owner = idOf(r.attributes.owner_project);
    if (owner != null) byProject[String(owner)] = (byProject[String(owner)] ?? 0) + (r.attributes.total ?? 0);
  }
  for (const u of users) {
    for (const f of fmiData) {
      if (idOf(f.attributes.users_permissions_user) === u.id) dictid[u.id] = (dictid[u.id] ?? 0) + (f.attributes.total ?? 0);
    }
    for (const r of rikmashes) {
      if (idOf(r.attributes.owner_project) != null) continue;
      if (idOf(r.attributes.users_permissions_user) === u.id) dictid[u.id] = (dictid[u.id] ?? 0) + (r.attributes.total ?? 0);
    }
  }
  for (const p of stipendPayments) {
    const a = p?.attributes ?? {};
    const funderId = idOf(a.funder);
    const recipientId = idOf(a.recipient);
    const credit = Number(a.equityCredit) || 0;
    const debit = Number(a.equityDebit) || 0;
    if (funderId != null && credit !== 0) dictid[funderId] = (dictid[funderId] || 0) + credit;
    if (recipientId != null && debit !== 0) dictid[recipientId] = (dictid[recipientId] || 0) - debit;
  }

  let net = 0;
  for (const f of fmiData) net += f.attributes.total ?? 0;
  for (const r of rikmashes) net += r.attributes.total ?? 0;
  for (const p of stipendPayments) {
    const a = p?.attributes ?? {};
    net += (Number(a.equityCredit) || 0) - (Number(a.equityDebit) || 0);
  }

  const rows = users.map((u) => {
    const total = dictid[u.id] || 0;
    const p = net > 0 ? (100 * total) / net : 0;
    return { uid: u.id, ...nameFieldsOf(u.attributes), username: u.attributes.username, total, p };
  });
  const partnerRows = partners.map((pr) => {
    const total = byProject[String(pr.id)] || 0;
    const p = net > 0 ? (100 * total) / net : 0;
    return { pid: pr.id, projectName: pr.attributes.projectName ?? '', total, p };
  });
  const membersTotal = rows.reduce((t, r) => t + r.total, 0);
  const partnersTotal = partnerRows.reduce((t, r) => t + r.total, 0);
  const others = net > 0 ? Math.max(0, net - membersTotal - partnersTotal) : 0;

  return { net, rows, partnerRows, others };
}
