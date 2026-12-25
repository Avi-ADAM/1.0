/**
 * Several people paying for one thing (docs/inprogress/PLAN_GROUP_BUYERS.md).
 *
 * A payer is a `ratson-share` of the wish, never one more of its owners: an owner
 * approves, counters and closes in everyone's name. Each payer signs **a version** of
 * what is bought and **a ceiling of their own**. Suppliers are asked only once everyone
 * who pays signed the version that stands and the ceilings together reach the high end of
 * the estimate. Silence is never a payer's yes.
 *
 * With one payer nothing here applies: a wish is as it always was.
 *
 * Pure: the page, the gate and the deal all read the same numbers. Reading and writing
 * the shares is `$lib/server/wish/payers`.
 */

import { roundMoney } from '../timers/precision.js';
import { planMark, rowKey } from '../wishPlan/link.js';
import { termsCanonical, type WishTerms } from './termsDigest.js';

export interface Payer {
  /** The share's id. */
  id: string;
  userId: string;
  /** The person's name fields, for `nameOf`. */
  user: { username: string } & Record<string, unknown>;
  /** The most they agreed to pay. */
  ceiling: number;
  /** The version they signed. */
  signed: string | null;
}

const cents = (n: number): number => Math.round((Number.isFinite(n) && n > 0 ? n : 0) * 100);

/**
 * An amount divided equally, up to each one's ceiling: what someone cannot take goes to
 * the others. 900 between 400, 400 and 200 is 350, 350 and 200. `short` = what no ceiling
 * reaches. To the agora, and always adds up.
 */
export function splitByCeilings(total: number, ceilings: number[]): { parts: number[]; short: number } {
  const room = ceilings.map((c) => (c === Infinity ? Infinity : cents(c)));
  const parts = room.map(() => 0);
  let left = cents(total);
  for (;;) {
    const open = parts.map((_, i) => i).filter((i) => parts[i] < room[i]);
    if (!left || !open.length) break;
    // The odd agorot go one each to the first ones.
    const each = Math.floor(left / open.length) || 1;
    for (const i of open) {
      const take = Math.min(each, room[i] - parts[i], left);
      parts[i] += take;
      left -= take;
    }
  }
  return { parts: parts.map((p) => p / 100), short: left / 100 };
}

/**
 * What the payers sign, as one string: the wish's terms, and the rows that are asked for.
 * Kept apart from the suppliers' `terms_digest`, which has no rows on purpose: with them in
 * it, every change to one row would send every supplier back to sign.
 *
 * A row's place in the list says nothing about what is bought, and neither does who does
 * it. A row the plan does without is not in it.
 */
export function buyersCanonical(wish: WishTerms & { extracted_missions?: any[] | null; extracted_resources?: any[] | null; ai_meta?: unknown }): string {
  const off = new Set(planMark(wish.ai_meta)?.off ?? []);
  const rows = (list: any[] | null | undefined, kind: 'mission' | 'resource', amount: string) =>
    (list ?? [])
      .filter((_, i) => !off.has(rowKey(kind, i)))
      .map((r) => JSON.stringify([String(r?.name ?? '').replace(/\s+/g, ' ').trim(), r?.importance === 'must', Number(r?.[amount]) || 0]))
      .sort();
  return JSON.stringify([1, termsCanonical(wish), rows(wish.extracted_missions, 'mission', 'hoursEst'), rows(wish.extracted_resources, 'resource', 'quantityEst')]);
}

export interface Standing {
  /** Payers whose signature is on another version than the one that stands. */
  waiting: Payer[];
  /** What the ceilings together do not reach. */
  short: number;
  ready: boolean;
}

/** May suppliers be asked (`price` = the high end of the estimate), or the deal be closed (`price` = its price)? */
export function standingOf(payers: Payer[], version: string, price: number | null): Standing {
  if (payers.length < 2) return { waiting: [], short: 0, ready: true };
  const waiting = payers.filter((p) => p.signed !== version);
  const short = price == null ? 0 : splitByCeilings(price, payers.map((p) => p.ceiling)).short;
  return { waiting, short, ready: !waiting.length && short === 0 };
}

/** A supplier's price for one row. `row` = its place in the wish (`rowKey`), null when no row was recognised. */
export interface SupplierPrice {
  row: string | null;
  price: number;
  /** Both sides signed it. Otherwise it is out: the buyers stand behind it and the supplier has not answered yet. */
  agreed: boolean;
}

/**
 * Up to how much it may cost with the suppliers it has: the high end of the estimate, with
 * an agreed price instead of its row's own figure. A price that is still out counts only
 * where it is above that figure, because the row may yet go to someone else. A price whose
 * row was not recognised is added on top, so nothing anyone agreed to is left out.
 * `share` = what a row adds to `high`.
 */
export function costWith(high: number | null, share: (row: string) => number, prices: SupplierPrice[]): number | null {
  if (high === null && !prices.length) return null;
  const rows = new Map<string, { agreed: number | null; out: number }>();
  let total = cents(high ?? 0);
  for (const p of prices) {
    if (p.row === null) {
      total += cents(p.price);
      continue;
    }
    const r = rows.get(p.row) ?? { agreed: null, out: 0 };
    if (p.agreed) r.agreed = (r.agreed ?? 0) + cents(p.price);
    else r.out = Math.max(r.out, cents(p.price));
    rows.set(p.row, r);
  }
  for (const [row, r] of rows) {
    const own = cents(share(row));
    total += r.agreed === null ? Math.max(0, r.out - own) : r.agreed - own;
  }
  return Math.max(0, total) / 100;
}

/** What a supplier put before the buyers, as each of those who pay sees it. */
export interface AskView {
  /** The proposal. */
  id: string;
  /** What it is for, when the wish's row is known. */
  name: string;
  supplier: Payer['user'] | null;
  kind: 'mission' | 'resource';
  amount: number | null;
  price: number | null;
  note: string;
  /** The round it is at: an answer to another round is refused. */
  round: number;
  /** When silence answers for the buyers (ISO). Null when it does not: first contact, or outside what was signed. */
  until: string | null;
  canCounter: boolean;
  /** Answering it is inside what everyone signed, so it goes out at once. */
  inside: boolean;
  /** What the ceilings do not reach with it. */
  short: number;
  /** What the viewer pays of the whole with it. */
  part: number | null;
  /** The answer they gave, waiting for signatures. The supplier knows nothing of it. */
  held: { do: 'approve' | 'counter'; amount: number | null; price: number | null; note: string } | null;
}

/** The payers as someone at the plan's page sees them. Nobody is shown another's ceiling. */
export interface PayView {
  version: string;
  /** What is signed beyond the rows on the page. */
  terms: { name: string; text: string; from: string | null; to: string | null; place: string; online: boolean };
  count: number;
  signed: number;
  ready: boolean;
  /** Up to how much it may cost, as the plan stands. */
  high: number | null;
  /** What they pay of `high`. Before they joined, an equal part: anything closer would tell a visitor the others' ceilings. */
  part: number | null;
  me: { ceiling: number; signed: boolean } | null;
  /** For those who pay and the owner. */
  people?: { id: string; user: Payer['user']; signed: boolean; owner: boolean; me: boolean }[];
  short?: number;
  /** Suppliers waiting for the buyers' answer. */
  asks?: AskView[];
}

export function payView(
  payers: Payer[],
  now: { version: string; high: number | null; terms: PayView['terms']; ownerId: string | null },
  viewer: { uid: string | null; owner: boolean }
): PayView {
  const { version, high, terms } = now;
  const { short, ready } = standingOf(payers, version, high);
  const mine = payers.findIndex((p) => p.userId === viewer.uid);
  const ceilings = payers.map((p) => p.ceiling);
  const equal = [Infinity, ...ceilings.filter((c) => c > 0).map(() => Infinity)];
  const part = high == null ? null : mine < 0 ? splitByCeilings(high, equal).parts[0] : splitByCeilings(high, ceilings).parts[mine];
  const inside = viewer.owner || mine >= 0;
  return {
    version,
    terms,
    count: payers.length,
    signed: payers.filter((p) => p.signed === version).length,
    ready,
    high,
    part,
    me: mine < 0 ? null : { ceiling: payers[mine].ceiling, signed: payers[mine].signed === version },
    ...(inside
      ? {
          people: payers.map((p) => ({ id: p.id, user: p.user, signed: p.signed === version, owner: p.userId === now.ownerId, me: p.userId === viewer.uid })),
          short
        }
      : {})
  };
}

// ── once there is a deal ────────────────────────────────────────────────────

/** One customer's part of a deal that several pay for. */
export interface CustomerPart {
  userId: string;
  user: Payer['user'];
  part: number;
  sent: number;
  left: number;
}

/**
 * Each customer owes their own part and nobody else's (D1). Above all the ceilings
 * together there is only what every customer signed since (`negoGate`), so it is divided
 * equally between those who pay.
 */
export function customerParts(due: number, payers: Pick<Payer, 'userId' | 'user' | 'ceiling'>[], transfers: { senderId: string | null; amount: number }[]): CustomerPart[] {
  const { parts, short } = splitByCeilings(due, payers.map((p) => p.ceiling));
  const paying = payers.map((p) => p.ceiling > 0);
  const extra = splitByCeilings(short, paying.map((yes) => (yes ? Infinity : 0))).parts;
  return payers.map((p, i) => {
    const part = roundMoney(parts[i] + extra[i]);
    const sent = roundMoney(transfers.filter((t) => t.senderId === p.userId).reduce((s, t) => s + t.amount, 0));
    return { userId: p.userId, user: p.user, part, sent, left: roundMoney(Math.max(0, part - sent)) };
  });
}

type WithParts = { remaining: number; customerParts?: CustomerPart[] };

/** The deal's debt as one customer owes it. Unchanged where one customer pays for all of it. */
export function owedBy<T extends WithParts>(due: T, userId: string): T {
  const mine = due.customerParts?.find((p) => p.userId === String(userId));
  return mine ? { ...due, remaining: Math.min(due.remaining, mine.left) } : due;
}
