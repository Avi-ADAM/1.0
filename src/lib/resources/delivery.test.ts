import { describe, expect, it } from 'vitest';
import {
  deliveredValue,
  encodeVersion,
  mayPropose,
  mayWithdraw,
  measureOf,
  outcomeOf,
  parseVersion,
  plainWhy,
  promiseVote,
  readDelivery,
  refuseVersion,
  remainderTerms,
  versionTerms,
  wordsOf
} from './delivery';
import { resourceValue } from './value';

const chairs = { kindOf: 'perUnit', price: 20, units: 10 };
const room = { kindOf: 'daily', price: 100, units: 2, start: '2026-03-01T00:00:00Z', end: '2026-03-06T00:00:00Z' };
const van = { kindOf: 'total', price: 900 };
const gift = { kindOf: 'total', price: 0 };

const vot = (by: string, order: number, why?: string) => ({ what: true, order, why, users_permissions_user: { data: { id: by } } });
const at = (terms: any, version: any, order = 1, by = '1') =>
  readDelivery(terms, { vots: [vot(by, order, encodeVersion({ from: 0, note: '', ...version }))], quantityDelivered: version.amount });

describe('how much of it', () => {
  it('counts units, days × units, money, or all-or-nothing', () => {
    expect(measureOf(chairs)).toEqual({ kind: 'units', full: 10, price: 20 });
    expect(measureOf(room)).toEqual({ kind: 'time', full: 10, price: 100 });
    expect(measureOf(van)).toEqual({ kind: 'value', full: 900, price: 1 });
    expect(measureOf(gift)).toEqual({ kind: 'whole', full: 1, price: 0 });
  });
  it('all of it is worth exactly what was agreed, a part its share', () => {
    for (const t of [chairs, room, van, gift]) expect(deliveredValue(t, measureOf(t).full)).toBe(resourceValue(t));
    expect(deliveredValue(chairs, 8)).toBe(160);
    expect(versionTerms(chairs, 8, '1')).toEqual({ holder: '1', value: 160, units: 8, price: 20 });
    expect(versionTerms(van, 500, '1')).toEqual({ holder: '1', value: 500 });
  });
});

describe('reading a card', () => {
  it('votes from before this are history: the card waits for the giver', () => {
    const d = readDelivery(chairs, { vots: [vot('1', 0), vot('2', 0)], quantityDelivered: null });
    expect(d).toMatchObject({ stage: 'waiting', amount: null, expected: 10, partial: false, order: 0 });
  });
  it('the last version stands, the earlier ones are the history', () => {
    const vots = [
      vot('1', 1, encodeVersion({ from: 10, amount: 10, rest: 'none', note: '' })),
      vot('2', 2, encodeVersion({ from: 10, amount: 8, rest: 'more', note: 'two are broken' }))
    ];
    const d = readDelivery(chairs, { vots, quantityDelivered: 8 });
    expect(d).toMatchObject({ stage: 'open', amount: 8, rest: 'more', note: 'two are broken', by: '2', value: 160, order: 2 });
    expect(d.history.map((h) => h.amount)).toEqual([10, 8]);
  });
  it('nothing arrived is an answer, not a missing one', () => {
    expect(at(chairs, { amount: 0, rest: 'more' })).toMatchObject({ stage: 'open', amount: 0, value: 0 });
  });
  it('a card for a remainder waits for that much', () => {
    const d = readDelivery(chairs, { vots: [promiseVote('1', 2, 'now')], quantityDelivered: null });
    expect(d).toMatchObject({ stage: 'waiting', expected: 2, partial: true, value: 40 });
  });
});

describe('the words of a vote', () => {
  it('a version survives the round trip, line breaks and bars included', () => {
    const v = { from: 10, amount: 7.5, rest: 'other' as const, note: 'late | wet\nand torn' };
    expect(parseVersion(encodeVersion(v))).toEqual(v);
    expect(wordsOf(encodeVersion(v))).toBe(v.note);
    expect(wordsOf(promiseVote('1', 2, 'now').why)).toBe('');
  });
  it('typed text cannot pass for a version', () => {
    expect(parseVersion(plainWhy('📦 10→0 . | mine'))).toBeNull();
    expect(parseVersion(plainWhy(' 📦📦 10→0 . | mine'))).toBeNull();
  });
});

describe('what may be put on the table', () => {
  const waiting = readDelivery(chairs, { vots: [], quantityDelivered: null });
  const who = (me: string) => ({ me, giverId: '1', signers: ['1', '2'] });

  it('refuses more than agreed, less with no word on it, and the same again', () => {
    expect(refuseVersion(waiting, { amount: 11, rest: 'none', note: 'why' })).toBe('amount');
    expect(refuseVersion(waiting, { amount: '', rest: 'none' })).toBe('amount');
    expect(refuseVersion(waiting, { amount: 8, rest: undefined, note: 'why' })).toBe('rest');
    expect(refuseVersion(waiting, { amount: 8, rest: 'more', note: ' ' })).toBe('note');
    expect(refuseVersion(waiting, { amount: 10, rest: undefined })).toBeNull();
    expect(refuseVersion(at(chairs, { amount: 8, rest: 'more' }), { amount: 8, rest: 'more', note: 'why' })).toBe('same');
    expect(refuseVersion(at(chairs, { amount: 8, rest: 'more' }), { amount: 8, rest: 'none', note: 'why' })).toBeNull();
    expect(refuseVersion(readDelivery(gift, { vots: [] }), { amount: 0.5, rest: 'none', note: 'why' })).toBe('amount');
  });
  it('only the giver says it was brought; before that a member may look for someone else', () => {
    expect(mayPropose(waiting, who('1'), { amount: 10, rest: 'none' })).toBe(true);
    expect(mayPropose(waiting, who('2'), { amount: 10, rest: 'none' })).toBe(false);
    expect(mayPropose(waiting, who('2'), { amount: 0, rest: 'none' })).toBe(false);
    expect(mayPropose(waiting, who('2'), { amount: 0, rest: 'other' })).toBe(true);
    expect(mayPropose(waiting, who('9'), { amount: 0, rest: 'other' })).toBe(false);
    expect(mayPropose(at(chairs, { amount: 10, rest: 'none' }), who('2'), { amount: 8, rest: 'more' })).toBe(true);
    // The giver left the rikma: somebody has to be able to say what came.
    expect(mayPropose(waiting, { me: '2', giverId: '7', signers: ['1', '2'] }, { amount: 10, rest: 'none' })).toBe(true);
  });
  it('the giver steps back only while nothing is claimed to have arrived', () => {
    expect(mayWithdraw(waiting, '1', '1')).toBe(true);
    expect(mayWithdraw(waiting, '2', '1')).toBe(false);
    expect(mayWithdraw(at(chairs, { amount: 0, rest: 'more' }), '1', '1')).toBe(true);
    expect(mayWithdraw(at(chairs, { amount: 3, rest: 'more' }), '1', '1')).toBe(false);
  });
});

describe('what an agreed version does', () => {
  it.each([
    [10, 'none', { file: 10, value: 200, left: 0, then: 'done' }],
    [8, 'more', { file: 8, value: 160, left: 2, then: 'next' }],
    [8, 'other', { file: 8, value: 160, left: 2, then: 'reopen' }],
    [8, 'none', { file: 8, value: 160, left: 2, then: 'done' }],
    [0, 'more', { file: 0, value: 0, left: 10, then: 'back' }],
    [0, 'other', { file: 0, value: 0, left: 10, then: 'reopen' }],
    [0, 'none', { file: 0, value: 0, left: 10, then: 'done' }]
  ] as const)('%s arrived, the rest: %s', (amount, rest, expected) => {
    expect(outcomeOf(chairs, at(chairs, { amount, rest }))).toEqual(expected);
  });
  it('the need for a remainder is worth exactly the remainder', () => {
    expect(remainderTerms(chairs, 2)).toMatchObject({ hm: 2, price: 20 });
    expect(remainderTerms(van, 400)).toMatchObject({ price: 400 });
    // Two rooms for five nights; four room-nights left are both rooms for the last two.
    const t = remainderTerms(room, 4);
    expect(t).toMatchObject({ hm: 2, end: room.end, start: '2026-03-04T00:00:00.000Z' });
    expect(resourceValue({ ...room, start: t.start })).toBe(400);
  });
});
