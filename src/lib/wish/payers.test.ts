import { describe, expect, it } from 'vitest';
import { costWith, buyersCanonical, customerParts, owedBy, payView, splitByCeilings, standingOf, type Payer } from './payers';

const payer = (id: string, ceiling: number, signed: string | null = 'v'): Payer => ({ id: `s${id}`, userId: id, user: { username: `U${id}` }, ceiling, signed });

describe('splitByCeilings', () => {
  it('divides equally, and what a ceiling cannot take goes to the others', () => {
    expect(splitByCeilings(900, [400, 400, 200])).toEqual({ parts: [350, 350, 200], short: 0 });
    expect(splitByCeilings(100, [400, 400, 200]).parts.reduce((a, b) => a + b)).toBeCloseTo(100, 10);
    expect(splitByCeilings(100, [400, 400, 200]).parts).toEqual([33.34, 33.33, 33.33]);
  });
  it('says what no ceiling reaches, and never goes above one', () => {
    expect(splitByCeilings(900, [300, 200])).toEqual({ parts: [300, 200], short: 400 });
    expect(splitByCeilings(50, [])).toEqual({ parts: [], short: 50 });
    expect(splitByCeilings(500, [0, 1000]).parts).toEqual([0, 500]);
  });
});

describe('what the payers sign', () => {
  const wish = { name: 'Playground', extracted_missions: [{ name: 'Build', importance: 'must', hoursEst: 10 }], extracted_resources: [{ name: 'Swing', importance: 'nice', quantityEst: 2 }] };
  const same = (w: any) => buyersCanonical(w) === buyersCanonical(wish);
  it('is the same when only the order, the notes or who does a row changed', () => {
    const two = { ...wish, extracted_missions: [{ name: 'A' }, { name: 'B' }] };
    expect(buyersCanonical({ ...two, extracted_missions: [{ name: 'B' }, { name: 'A' }] })).toBe(buyersCanonical(two));
    expect(same({ ...wish, extracted_missions: [{ id: '9', notes: 'x', ...wish.extracted_missions[0], name: 'Build ' }] })).toBe(true);
    expect(same({ ...wish, ai_meta: { plan: { session: '4', taken: ['m:0'], off: [] } } })).toBe(true);
  });
  it('is another one when a row, its hours or the wish itself changed', () => {
    expect(same({ ...wish, extracted_missions: [{ ...wish.extracted_missions[0], hoursEst: 20 }] })).toBe(false);
    expect(same({ ...wish, extracted_resources: [] })).toBe(false);
    expect(same({ ...wish, name: 'Pool' })).toBe(false);
    expect(same({ ...wish, ai_meta: { plan: { session: '4', taken: [], off: ['r:0'] } } })).toBe(false);
  });
});

describe('standingOf', () => {
  it('leaves a wish with one payer as it always was', () => {
    expect(standingOf([payer('1', 0, null)], 'v', 900).ready).toBe(true);
    expect(standingOf([], 'v', 900).ready).toBe(true);
  });
  it('waits for every signature, and for ceilings that reach the price', () => {
    expect(standingOf([payer('1', 500), payer('2', 500, 'old')], 'v', 900)).toMatchObject({ ready: false, waiting: [{ userId: '2' }] });
    expect(standingOf([payer('1', 500), payer('2', 300)], 'v', 900)).toMatchObject({ ready: false, short: 100 });
    expect(standingOf([payer('1', 500), payer('2', 400)], 'v', 900).ready).toBe(true);
    expect(standingOf([payer('1', 5), payer('2', 4)], 'v', null).ready).toBe(true);
  });
});

describe('costWith', () => {
  const share = (row: string) => (({ 'm:0': 900, 'r:0': 100 }) as Record<string, number>)[row] ?? 0;
  const cost = (...prices: Parameters<typeof costWith>[2]) => costWith(1000, share, prices);
  it('puts an agreed price in place of what the row was estimated at, and one that is out only above it', () => {
    expect(cost()).toBe(1000);
    expect(cost({ row: 'm:0', price: 700, agreed: true })).toBe(800);
    expect(cost({ row: 'm:0', price: 700, agreed: false })).toBe(1000);
    expect(cost({ row: 'm:0', price: 950, agreed: false }, { row: 'm:0', price: 920, agreed: false })).toBe(1050);
    // Two people each do a part of one row.
    expect(cost({ row: 'm:0', price: 500, agreed: true }, { row: 'm:0', price: 600, agreed: true })).toBe(1200);
  });
  it('adds what no row of the plan stands for, and knows no cost only with nothing to go by', () => {
    expect(cost({ row: null, price: 50, agreed: false })).toBe(1050);
    expect(costWith(null, share, [])).toBeNull();
    expect(costWith(null, () => 0, [{ row: 'm:0', price: 300, agreed: true }])).toBe(300);
  });
});

describe('payView', () => {
  const now = { version: 'v', high: 900, terms: { name: 'P', text: '', from: null, to: null, place: '', online: false }, ownerId: '1' };
  const payers = [payer('1', 700), payer('2', 123.45, 'old')];
  it('tells a visitor how many, and nothing that gives a ceiling or a name away', () => {
    const v = payView(payers, now, { uid: '9', owner: false });
    expect(v).toMatchObject({ count: 2, signed: 1, ready: false, part: 300, me: null });
    expect(v.people).toBeUndefined();
    expect(JSON.stringify(v)).not.toMatch(/123\.45|700|U1|short/);
  });
  it('shows those who pay who signed, and each only their own ceiling', () => {
    const v = payView(payers, now, { uid: '2', owner: false });
    expect(v.me).toEqual({ ceiling: 123.45, signed: false });
    expect(v.people?.map((p) => [p.user.username, p.signed, p.owner, p.me])).toEqual([['U1', true, true, false], ['U2', false, false, true]]);
    expect(JSON.stringify(v.people)).not.toMatch(/700/);
  });
});

describe('a deal that several pay for', () => {
  const payers = [payer('1', 0), payer('2', 300), payer('3', 500)];
  it('asks each for their own part alone, less what they sent', () => {
    const parts = customerParts(700, payers, [{ senderId: '2', amount: 300 }]);
    expect(parts.map((p) => [p.userId, p.part, p.left])).toEqual([['1', 0, 0], ['2', 300, 0], ['3', 400, 400]]);
    const due = { remaining: 400, customerParts: parts };
    expect(owedBy(due, '2').remaining).toBe(0);
    expect(owedBy(due, '3').remaining).toBe(400);
  });
  it('divides what everyone signed above the ceilings between those who pay', () => {
    expect(customerParts(900, payers, []).map((p) => p.part)).toEqual([0, 350, 550]);
  });
  it('is unchanged with one customer', () => {
    const due = { remaining: 400 };
    expect(owedBy(due, '1')).toBe(due);
  });
});
