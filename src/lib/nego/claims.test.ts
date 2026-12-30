import { describe, expect, it } from 'vitest';
import { decisionFields, decisionVersions, saleVersions, type DecisionRounds } from './claims';

const yes = (id: string, order: number, zman: string, why?: string) => ({
  what: true,
  order,
  zman,
  why,
  users_permissions_user: { data: { id } }
});

describe('saleVersions', () => {
  const claim = {
    reporterId: 7,
    reporterName: 'Dana',
    holderId: 9,
    holderName: 'Noa',
    current: { unit: 2, in: 300, startDate: '2026-01-01', note: 'cash' },
    negom: [
      { hm: 2, price: 120, notes: null },
      { hm: 3, price: null }
    ],
    vots: [yes('7', 1, '2026-01-01'), yes('9', 2, '2026-01-02')]
  };

  it('reads the report as the first version and every counter after it', () => {
    const v = saleVersions(claim);
    expect(v.map((x) => [x.by, x.terms.units, x.terms.price])).toEqual([
      ['7', 2, 150],
      ['9', 2, 120],
      ['7', 3, 120]
    ]);
    expect(v[1].changed).toEqual(['price', 'total', 'start', 'notes']);
    expect(v[2].onTable).toBe(true);
  });

  it('is the report alone while nobody countered', () => {
    expect(saleVersions({ ...claim, negom: [] })).toHaveLength(1);
    expect(saleVersions(null)).toEqual([]);
  });
});

describe('decisionVersions', () => {
  const words = { say: (t: any) => t?.restime ?? '', step: (c: any) => c.key };
  const rounds = (r: Partial<DecisionRounds>): DecisionRounds => ({
    shape: 'text',
    standingOrder: 2,
    terms: { text: 'Blue garden' },
    keep: { text: 'Garden' },
    history: [{ order: 0, by: '7', at: '2026-01-01', terms: { text: 'Red garden' } }],
    valueNames: {},
    ...r
  });

  it('puts the version on the table last, with its author and their words', () => {
    const r = rounds({});
    const v = decisionVersions(decisionFields(r, words), r, [yes('7', 0, '2026-01-01'), yes('9', 2, '2026-01-02', 'calmer')]);
    expect(v.map((x) => [x.by, x.terms.text, x.why, x.onTable])).toEqual([
      ['7', 'Red garden', null, false],
      ['9', 'Blue garden', 'calmer', true]
    ]);
    expect(v[1].changed).toEqual(['it']);
  });

  it('compares what is chosen by its words, and values by their rows', () => {
    const chosen = rounds({ shape: 'restime', terms: { restime: 'sth' }, history: [{ order: 0, by: null, at: null, terms: { restime: 'feh' } }] });
    expect(decisionVersions(decisionFields(chosen, words), chosen)[1].changed).toEqual(['it']);
    const values = rounds({ shape: 'ids', terms: { ids: ['1', '2'] }, history: [{ order: 0, by: null, at: null, terms: { ids: ['2', '1'] } }] });
    expect(decisionVersions(decisionFields(values, words), values)[1].changed).toEqual([]);
  });
});
