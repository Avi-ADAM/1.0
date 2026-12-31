import { describe, expect, it } from 'vitest';
import { archiveFields, archiveVersions, dayIn, dayOut, quoteVersions, stipendFields, stipendVersions } from './agreements';
import { buildArchiveDecisionView } from '$lib/archive/decisionView';
import { buildQuoteState } from '$lib/sheirut/quoteState';
import { buildStipendDecisionView } from '$lib/stipend/decisionView';
import { termTime } from './versions';

const say = (key: string, vars?: Record<string, unknown>) => (vars ? `${key}:${Object.values(vars)}` : key);
const user = (id: string) => ({ data: { id, attributes: { username: `u${id}` } } });
const yes = (id: string, order: number) => ({ what: true, order, users_permissions_user: user(id) });

describe('versions of a removal', () => {
  const view = buildArchiveDecisionView(
    {
      id: 9,
      attributes: {
        kind: 'editObject',
        targetKind: 'missionInProgress',
        archWhy: 'nobody works on it',
        archMesimabetahalich: { data: { id: 4, attributes: { name: 'Site', hoursassinged: 10, perhour: 90, howmanyhoursalready: 3 } } },
        vots: [yes('1', 1), yes('2', 1), yes('3', 2)],
        negoarch: [
          { ordern: 1, mode: 'archive', hoursOutcome: 'credit', hoursToCredit: 3, proposedBy: user('1') },
          { ordern: 2, mode: 'keep', price: 80, proposedBy: user('3') }
        ]
      }
    },
    ['1', '2', '3'],
    '1'
  );

  it('keeping it is a version, and only what it moved is a change', () => {
    const fields = archiveFields(view!, say, String);
    const [first, second] = archiveVersions(view, fields);
    expect(first).toMatchObject({ by: '1', why: 'nobody works on it', signed: ['1', '2'], onTable: false });
    expect(fields[0].of!(first.terms)).toBe('archive.nego.leaves · archive.hours.creditAmount:3');
    expect(second).toMatchObject({ by: '3', signed: ['3'], onTable: true });
    expect(second.changed).toEqual(['mode', 'price', 'total']);
    expect(second.terms).toMatchObject({ name: 'Site', hm: 10, price: 80 });
  });
});

describe('versions of a stipend', () => {
  it('a ceiling that was taken off reads as none', () => {
    const view = buildStipendDecisionView(
      {
        id: 7,
        attributes: {
          kind: 'stipendProgram',
          vots: [yes('1', 1), yes('2', 2)],
          negostip: [
            { ordern: 1, mode: 'equity', costShare: 1, stipendRate: 30, totalCap: 6000, proposedBy: user('1') },
            { ordern: 2, mode: 'equity', costShare: 1, stipendRate: 30, monthlyCap: 900, proposedBy: user('2') }
          ]
        }
      },
      ['1', '2'],
      '1'
    );
    const [, second] = stipendVersions(view, stipendFields(say));
    expect(second.changed).toEqual(['totalCap', 'monthlyCap']);
    expect(second.signed).toEqual(['2']);
  });
});

describe('versions of a price', () => {
  const at = '2026-12-01T00:00:00.000Z';
  const request = { price: 120, quant: 2, startDate: at, users_permissions_user: user('5') };

  it('an unanswered request is one version, and an open price stays unsaid', () => {
    const [only] = quoteVersions(buildQuoteState({ ...request, price: null }, ['1']), String);
    expect(only).toMatchObject({ n: 1, onTable: true });
    expect(only.terms.price).toBeNull();
  });

  it('names each round by its side', () => {
    const round = (id: number, by: string, price: number) => ({
      id,
      attributes: { price, quant: 2, startDate: at, createdAt: `2026-12-0${id}T10:00:00Z`, users_permissions_user: user(by) }
    });
    const state = buildQuoteState({ ...request, sheirutnegos: { data: [round(1, '1', 150), round(2, '5', 120)] } }, ['1']);
    const all = quoteVersions(state, (side) => side);
    expect(all.map((v) => v.byUser)).toEqual([{ username: 'provider' }, { username: 'customer' }]);
    expect(all[1].changed).toEqual(['price', 'total']);
  });

  it('a day comes back as the day it was', () => {
    expect(dayOut(termTime(dayIn(at)))).toBe(at);
    expect(dayOut(termTime('00:00 05/03/2027'))).toBe('2027-03-05T00:00:00.000Z');
    expect(dayIn(null)).toBeNull();
  });
});
