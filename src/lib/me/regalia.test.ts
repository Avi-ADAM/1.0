/** What the crown's stones say, and what they never say. */
import { describe, expect, it } from 'vitest';
import { earnedByCurrency, figuresOf, readRegalia, shownFigure, type RegaliaState } from './regalia.js';

const list = (...data: unknown[]) => ({ data });
const row = (id: number, attributes: unknown = {}) => ({ id, attributes });
const line = (user: number, amount: number, more = {}) => ({
  amount,
  users_permissions_user: { data: { id: user } },
  ...more
});

const show = {
  money: (amount: number, currency: string) => `${amount} ${currency}`,
  number: (n: number) => String(n)
};
const none: RegaliaState = { total: 0, read: null, earned: null, waiting: null, done: null };
const linesOf = (state: Partial<RegaliaState>) =>
  Object.fromEntries(figuresOf({ ...none, ...state }, show).map((f) => [f.key, f.lines]));

describe('readRegalia', () => {
  it('adds approved hours and counts each partner once, never the member', () => {
    const read = readRegalia(
      {
        finnished_missions: list(row(1, { noofhours: 2.5 }), row(2, { noofhours: 4 }), row(3, { noofhours: null })),
        projects_1s: list(
          row(1, { currencyCode: null, user_1s: list(row(7), row(8)) }),
          row(2, { currencyCode: 'USD', user_1s: list(row(7), row(8), row(9)) })
        )
      },
      '7'
    );
    expect(read).toEqual({ hours: 6.5, people: 2, currencies: ['ILS', 'USD'] });
  });

  it('has an answer for a member with nothing', () => {
    expect(readRegalia(undefined, '7')).toEqual({ hours: 0, people: 0, currencies: [] });
  });
});

describe('earnedByCurrency', () => {
  it('counts a payer or a payee only once every transfer of the split arrived', () => {
    const split = (confirmed: boolean, ...hervachti: unknown[]) =>
      row(1, { hervachti, halukas: list(row(1, { confirmed: true }), row(2, { confirmed })) });
    const rikma = (currencyCode: string | null, ...tosplits: unknown[]) =>
      row(1, { currencyCode, tosplits: list(...tosplits) });
    expect(
      earnedByCurrency(
        {
          projects_1s: list(
            rikma('USD', split(true, line(7, 900, { noten: true }), line(8, 50))),
            rikma(null, split(false, line(7, 100), line(7, 40, { mekabel: true })), split(true, line(7, 5)))
          )
        },
        '7'
      )
    ).toEqual([
      { currency: 'USD', amount: 900 },
      { currency: 'ILS', amount: 105 }
    ]);
  });
});

describe('figuresOf', () => {
  it('leaves a stone dark instead of showing zero or a guess', () => {
    const dark = { money: [], hours: [], people: [], waiting: [], done: [] };
    expect(linesOf({})).toEqual(dark);
    expect(linesOf({ read: { hours: 0, people: 0, currencies: [] }, waiting: 0, done: 0 })).toEqual(dark);
  });

  it('names a currency only when it is known, and never adds two together', () => {
    const read = { hours: 0, people: 0 };
    expect(linesOf({ total: 90 }).money).toEqual(['90']);
    expect(linesOf({ total: 90, read: { ...read, currencies: ['USD'] } }).money).toEqual(['90 USD']);
    const two = { total: 90, read: { ...read, currencies: ['ILS' as const, 'USD' as const] } };
    expect(linesOf(two).money).toEqual(['90']);
    const earned = [
      { currency: 'ILS' as const, amount: 60 },
      { currency: 'USD' as const, amount: 30 }
    ];
    expect(linesOf({ ...two, earned }).money).toEqual(['60 ILS', '30 USD']);
  });

  it('shows the picked stone while it is lit, else the first that is', () => {
    const figures = figuresOf({ ...none, waiting: 4, done: 9 }, show);
    expect(shownFigure(figures, 'done')?.key).toBe('done');
    expect(shownFigure(figures, null)?.key).toBe('waiting');
    expect(shownFigure(figures, 'money')?.key).toBe('waiting');
    expect(shownFigure(figuresOf(none, show), 'money')).toBeNull();
  });
});
