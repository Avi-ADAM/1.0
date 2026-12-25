/**
 * The ledger as a person reads it: whose line, what it is for, how much. The lines are
 * $lib/consent/ledgerRows' and heldSources'; here they only get names and are added up.
 */
import { HELD_BOOK, NOBODY, VALUE_BOOK } from './ledger';
import type { Entity } from './ledgerRows';

type Line = { account: string; source: string; amount: string; basis?: { minutes?: number; perhour?: number }; because?: string[] };

/** `null` label or date: this list came without names. */
export type BookLine = {
  source: string;
  kind: string;
  label: string | null;
  date: string | null;
  /** agorot */
  amount: bigint;
  minutes: number | null;
  perhour: number | null;
  /** how many approvals stand behind it */
  approvals: number;
};
export type Page = {
  account: string;
  /** the member's row for `$nameOf`, a rikma's name, or nobody: an account that is gone */
  member: { id: string; attributes?: Record<string, unknown> } | null;
  rikma: { id: string; name: string | null } | null;
  total: bigint;
  lines: BookLine[];
};
export type Book = { total: bigint; pages: Page[] };

/** Everything in the copy that has a name, by the way the ledger refers to it. */
export function namesIn(project: Entity | null): Map<string, { entity: Entity; label: string | null; date: string | null }> {
  const out = new Map<string, { entity: Entity; label: string | null; date: string | null }>();
  if (!project) return out;
  const a = project.attributes;
  const list = (rel: any): Entity[] => rel?.data ?? [];
  const put = (kind: string, entity: Entity | null | undefined, label: string | null = null, date: string | null = null) =>
    void (entity && out.set(`${kind}:${entity.id}`, { entity, label, date }));
  const person = (rel: any) => put('user', rel?.data);
  const rikma = (rel: any) => put('rikma', rel?.data, rel?.data?.attributes?.projectName ?? null);
  const sale = (s: Entity) => {
    put('sale', s, s.attributes.matanot?.data?.attributes?.name ?? null, s.attributes.date ?? null);
    person(s.attributes.users_permissions_user);
  };

  list(a.user_1s).forEach((u) => put('user', u));
  for (const m of list(a.finnished_missions)) {
    put('finnished-mission', m, m.attributes.missionName ?? null);
    person(m.attributes.users_permissions_user);
  }
  for (const r of list(a.rikmashes)) {
    put('rikmash', r, r.attributes.name ?? null);
    person(r.attributes.users_permissions_user);
    rikma(r.attributes.owner_project);
  }
  for (const s of list(a.stipend_payments)) {
    put('stipend-payment', s, null, s.attributes.cycleStart ?? null);
    person(s.attributes.funder);
    person(s.attributes.recipient);
  }
  list(a.sales).forEach(sale);
  for (const t of list(a.tosplits)) {
    put('tosplit', t, t.attributes.name ?? null);
    list(t.attributes.sales).forEach(sale);
    for (const part of t.attributes.hervachti ?? []) person(part?.users_permissions_user);
    for (const h of list(t.attributes.halukas)) {
      put('haluka', h);
      person(h.attributes.usersend);
      person(h.attributes.userrecive);
      rikma(h.attributes.recive_project);
    }
  }
  return out;
}

/** One page for each holder of a line, the largest first, and its lines the largest first. */
export function bookOf(lines: readonly Line[], names: ReturnType<typeof namesIn>): Book {
  const big = (a: bigint, b: bigint) => (a === b ? 0 : a < b ? 1 : -1);
  const pages = new Map<string, Page>();
  for (const l of lines) {
    let page = pages.get(l.account);
    if (!page) {
      const holder = l.account.replace(VALUE_BOOK, '').replace(HELD_BOOK, '');
      const [kind, id] = holder === NOBODY ? [NOBODY, ''] : holder.split(':');
      const known = names.get(holder);
      page = {
        account: l.account,
        member: kind === 'user' ? { id, attributes: known?.entity.attributes } : null,
        rikma: kind === 'rikma' ? { id, name: known?.label ?? null } : null,
        total: 0n,
        lines: []
      };
      pages.set(l.account, page);
    }
    const amount = BigInt(l.amount);
    const what = names.get(l.source);
    page.total += amount;
    page.lines.push({
      source: l.source,
      kind: l.source.slice(0, l.source.indexOf(':')),
      label: what?.label ?? null,
      date: what?.date ?? null,
      amount,
      minutes: l.basis?.minutes ?? null,
      perhour: l.basis?.perhour ?? null,
      approvals: l.because?.length ?? 0
    });
  }
  const all = [...pages.values()].sort((a, b) => big(a.total, b.total));
  for (const p of all) p.lines.sort((a, b) => big(a.amount, b.amount));
  return { total: all.reduce((n, p) => n + p.total, 0n), pages: all };
}
