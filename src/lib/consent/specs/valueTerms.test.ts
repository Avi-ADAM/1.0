// V2ב: a yes on a resource or a stipend signs whose value moves and by how much —
// the number the member saw, and only when the server recorded the same.

import { describe, it, expect } from 'vitest';
import { deriveConsentEventFromAction } from '$lib/client/shadowSign';
import { stipendFigures } from '$lib/stipend/figures';
import { s2bShadowJobs, type Shown } from './s2b';
import { parseValueTerms, planSilentValueSigns, resourceTerms, stipendTerms, type SilentValueRow } from './valueTerms';

const deal = { funderId: '7', recipientId: '8', mode: 'equity', costShare: 1, equityMultiplier: 1.5 };
const sign = (key: string, params: any, result: any, shown?: unknown) =>
  s2bShadowJobs[key](params, result, shown as Shown).map((j) => deriveConsentEventFromAction(j.spec, j.params as any));

describe('the terms', () => {
  it('a resource moves its giver’s account; units × price only when both are known', () => {
    expect(resourceTerms({ holder: 5, value: 1250.5, units: 10, price: 125.05 })).toEqual({
      moves: [{ account: 'value/user:5', amount: '125050' }],
      basis: { units: 10, price: 125.05 }
    });
    expect(resourceTerms({ holder: 5, value: 0 })).toEqual({ moves: [] });
    expect(resourceTerms({ holder: 5 })).toBeNull();
    expect(resourceTerms({ value: 10 })).toBeNull();
  });

  it('a stipend moves both sides by computeStipendEquity', () => {
    expect(stipendTerms(stipendFigures(deal, 1000))).toEqual({
      moves: [{ account: 'value/user:7', amount: '150000' }, { account: 'value/user:8', amount: '-100000' }],
      basis: { paid: '100000', from: 'user:7', to: 'user:8' }
    });
    expect(stipendTerms(stipendFigures({ ...deal, mode: 'gift' }, 1000))?.moves).toEqual([]);
    expect(stipendTerms(stipendFigures({ ...deal, recipientId: null }, 1000))).toBeNull();
  });

  it('a reader takes them whole or not at all', () => {
    const good = stipendTerms(stipendFigures(deal, 1000))!;
    expect(parseValueTerms(good)).toEqual(good);
    for (const moves of [
      [{ account: 'value/user:5', amount: 100 }],
      [{ account: 'value/user:5', amount: '1.5' }],
      [{ account: 'stake/user:5', amount: '1' }],
      [{ account: 'value/user:5', amount: '1' }, { account: 'value/user:5', amount: '2' }],
      [null]
    ]) expect(parseValueTerms({ moves })).toBeNull();
    expect(parseValueTerms({ ...good, basis: { ...good.basis, to: 'dana' } })).toBeNull();
    expect(parseValueTerms(undefined)).toBeNull();
  });
});

describe('what each button signs', () => {
  const recorded = { holder: '5', value: 900 };

  it('a resource vote carries the number only when screen and server agree', () => {
    const params = { askId: '12', projectId: '3', what: true };
    const [ev] = sign('voteOnMaap', params, { order: 2, terms: recorded }, { holder: 5, value: 900 });
    expect(ev).toMatchObject({
      action: 'value.vote',
      subject: { type: 'maap', id: '12' },
      predicate: { what: true, order: 2, terms: { moves: [{ account: 'value/user:5', amount: '90000' }] } }
    });
    for (const shown of [undefined, { holder: 5, value: 450 }, { holder: 6, value: 900 }]) {
      const [plain] = sign('voteOnMaap', params, { terms: recorded }, shown);
      expect(plain?.predicate).toMatchObject({ what: true, order: 0 });
      expect((plain?.predicate as any).terms).toBeUndefined();
    }
  });

  it('an objection carries no number, and a month nobody reported is not a vote', () => {
    const [no] = sign('voteOnMaap', { askId: '12', projectId: '3', what: false }, { terms: recorded }, recorded);
    expect(no?.predicate).toMatchObject({ what: false });
    expect((no?.predicate as any).terms).toBeUndefined();
    expect(sign('voteOnMaap', { askId: '12', projectId: '3', what: true }, { awaitingReport: true }, recorded)).toEqual([]);
  });

  it('receiving less than was sent is a new round', () => {
    const shown = stipendFigures(deal, 600);
    const result = (shortfall: number) => ({ projectId: '3', shortfall, terms: shown });
    const order = (shortfall: number) =>
      (sign('confirmStipendPayment', { paymentId: '4' }, result(shortfall), shown)[0]?.predicate as any).order;
    expect([order(400), order(0)]).toEqual([1, 0]);
  });
});

describe('planSilentValueSigns', () => {
  const row = (over: Partial<SilentValueRow> = {}): SilentValueRow => ({ subjectType: 'maap', subjectId: '12', order: 1, expectedEnd: 100, ...over });
  const ev = (action: string, order: number, over: any = {}) => ({
    action, subject: { type: 'maap', id: '12' }, predicate: { what: true, order, terms: { moves: [] }, ...over }
  });
  const plan = (rows: SilentValueRow[], events: any[]) => planSilentValueSigns(rows, events, '3', 200).map((j) => j.params);

  it('signs the silence once, on the round that closed', () => {
    expect(plan([row()], [ev('value.vote', 1)])).toEqual([
      { projectId: '3', subjectType: 'maap', subjectId: '12', closingRound: 1, expectedEnd: 100, attestedNow: 200 }
    ]);
    expect(plan([row()], [ev('value.vote', 1), ev('value.timeout', 1)])).toEqual([]);
  });

  it('not without a numbered yes on that round, nor before the clock ran out', () => {
    expect(plan([row()], [ev('value.vote', 0)])).toEqual([]);
    expect(plan([row()], [ev('value.vote', 1, { terms: undefined })])).toEqual([]);
    expect(plan([row({ expectedEnd: 300 })], [ev('value.vote', 1)])).toEqual([]);
    expect(plan([row({ subjectType: 'stipend-payment' })], [ev('value.vote', 1)])).toEqual([]);
  });
});
