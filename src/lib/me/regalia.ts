/**
 * regalia — the figures the member's crown shows on `/me`.
 *
 * Every stone in the crown is one thing the member has here, and the diamond
 * under the photo shows the one that was picked. The circles around the badge
 * already count rikmas, missions, tasks and products, so the stones say what
 * the circles do not: what was earned, the hours that were approved, who the
 * member builds with, what waits for their word, and what they finished.
 *
 * **A stone never shows zero.** It is lit when there is something to say and
 * dark until then; `null` means the answer has not arrived, and looks the same.
 *
 * Pure: raw answers in, numbers out. The page does the reading.
 */

import { rikmaCurrency } from '$lib/money/resolve.js';
import type { CurrencyCode } from '$lib/money/currencies.js';

export type StoneKey = 'money' | 'hours' | 'people' | 'waiting' | 'done';

/** The order the figures are read in, and the diamond's own order of preference. */
export const STONES: readonly StoneKey[] = ['money', 'hours', 'people', 'waiting', 'done'];

/** Where a figure is broken down. Nothing lists a member's partners yet. */
export const STONE_HREF: Record<StoneKey, string | null> = {
  money: '/me/income',
  hours: '/me/offerings',
  people: null,
  waiting: '/lev?focus=votes',
  done: '/me/offerings'
};

export interface Figure {
  key: StoneKey;
  /** What the diamond shows, a line each; empty while the stone is dark. */
  lines: string[];
  href: string | null;
}

export interface Earned {
  currency: CurrencyCode;
  amount: number;
}

export interface RegaliaRead {
  /** Hours of finished — that is, approved — missions. */
  hours: number;
  /** Different people in the member's rikmas, the member not counted. */
  people: number;
  /** Every currency the member's rikmas count in, now or in finished work. */
  currencies: CurrencyCode[];
}

const rows = (rel: any): any[] => (Array.isArray(rel?.data) ? rel.data : []);

/** @param attributes `usersPermissionsUser.data.attributes` from qid 495 */
export function readRegalia(attributes: any, uid: string): RegaliaRead {
  const finished = rows(attributes?.finnished_missions);
  const rikmas = rows(attributes?.projects_1s);
  const people = new Set<string>();
  const currencies = new Set<CurrencyCode>();
  for (const rikma of rikmas) {
    currencies.add(rikmaCurrency(rikma));
    for (const member of rows(rikma?.attributes?.user_1s)) people.add(String(member.id));
  }
  for (const mission of finished) {
    const rikma = mission?.attributes?.project?.data;
    if (rikma) currencies.add(rikmaCurrency(rikma));
  }
  people.delete(String(uid));
  return {
    hours: finished.reduce((sum, m) => sum + (Number(m?.attributes?.noofhours) || 0), 0),
    people: people.size,
    currencies: [...currencies]
  };
}

/**
 * What each split earned the member, per currency, biggest first. The same rule
 * that moves `User.hervachti`: a line counts when its split is approved, and the
 * line of someone who pays or is paid counts once every transfer has arrived
 * (`$lib/server/haluka/finishReceipt`).
 *
 * Not the income page's figure: that one counts transfers received, and whoever
 * was holding the money earned their part without receiving any.
 *
 * @param attributes `usersPermissionsUser.data.attributes` from qid 496
 */
export function earnedByCurrency(attributes: any, uid: string): Earned[] {
  const sums = new Map<CurrencyCode, number>();
  for (const rikma of rows(attributes?.projects_1s)) {
    const currency = rikmaCurrency(rikma);
    for (const split of rows(rikma?.attributes?.tosplits)) {
      const arrived = rows(split?.attributes?.halukas).every((h) => h?.attributes?.confirmed === true);
      for (const line of split?.attributes?.hervachti ?? []) {
        if (String(line?.users_permissions_user?.data?.id) !== String(uid)) continue;
        if ((line.noten === true || line.mekabel === true) && !arrived) continue;
        const amount = Number(line.amount);
        if (Number.isFinite(amount) && amount > 0) sums.set(currency, (sums.get(currency) ?? 0) + amount);
      }
    }
  }
  return [...sums].map(([currency, amount]) => ({ currency, amount })).sort((a, b) => b.amount - a.amount);
}

export interface RegaliaState {
  /** `User.hervachti`: one number, in no stated currency. */
  total: number;
  /** Null until qid 495 answers, and if it never does. */
  read: RegaliaRead | null;
  /** The split-by-split sums, only for a member of several currencies. */
  earned: Earned[] | null;
  waiting: number | null;
  done: number | null;
}

/** How many currencies fit on the diamond's face. */
const MOST_CURRENCIES = 3;

/**
 * The five figures, ready to show. `money` formats an amount in its currency and
 * `number` a plain count, both in the reader's language.
 */
export function figuresOf(
  { total, read, earned, waiting, done }: RegaliaState,
  { money, number }: { money: (amount: number, currency: CurrencyCode) => string; number: (n: number) => string }
): Figure[] {
  const count = (n: number | null | undefined) => (n && n > 0 ? [number(n)] : []);
  const moneyLines = (): string[] => {
    if (!(total > 0)) return [];
    if (read?.currencies.length === 1) return [money(total, read.currencies[0])];
    if (earned?.length) return earned.slice(0, MOST_CURRENCIES).map((e) => money(e.amount, e.currency));
    // Which currency is not known (yet): the bare number, never a guess.
    return [number(total)];
  };
  const lines: Record<StoneKey, string[]> = {
    money: moneyLines(),
    hours: count(read?.hours),
    people: count(read?.people),
    waiting: count(waiting),
    done: count(done)
  };
  return STONES.map((key) => ({ key, lines: lines[key], href: STONE_HREF[key] }));
}

/** The figure to show: the one picked while it is lit, else the first that is. */
export function shownFigure(figures: Figure[], picked: StoneKey | null): Figure | null {
  const lit = figures.filter((f) => f.lines.length > 0);
  return lit.find((f) => f.key === picked) ?? lit[0] ?? null;
}
