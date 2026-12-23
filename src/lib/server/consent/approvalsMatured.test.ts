import { describe, it, expect } from 'vitest';
import {
  approvalsMaturedQuery,
  maturedApprovalsFromRest,
  reportedHoursFromRest,
  reportedHoursQuery
} from './approvalsMatured';

const members = ['256', '258'];
const vote = (id: number, what = true, order?: number) => ({
  what, ...(order != null ? { order } : {}), users_permissions_user: { data: { id } }
});
const row = (id: number, attributes: Record<string, unknown>) => ({
  id,
  attributes: {
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-03T00:00:00.000Z',
    mesimabetahalich: { data: { id: 31 } },
    users_permissions_user: { data: { id: 258 } },
    ...attributes
  }
});
const T1 = Date.parse('2026-11-01T00:00:00.000Z');
const T3 = Date.parse('2026-11-03T00:00:00.000Z');

describe('maturedApprovalsFromRest', () => {
  it('tells a finish approval closed by silence from an hours approval closed by vote', () => {
    const out = maturedApprovalsFromRest(
      {
        data: [
          row(5, { vots: [vote(256)], timegrama: { data: { attributes: { date: '2026-11-03T00:00:00.000Z' } } } }),
          row(6, { isTimerSave: true, vots: [vote(256), vote(258)] })
        ]
      },
      members
    );
    expect(out).toEqual([
      {
        finiapruvalId: '5', kind: 'finish', stageId: '31', payee: '258', maturedBy: 'silence',
        closingRound: 0, roundStart: T1, maturedAt: T3, expectedEnd: T3, counted: ['256']
      },
      {
        finiapruvalId: '6', kind: 'hours', stageId: '31', payee: '258', maturedBy: 'vote',
        closingRound: 0, roundStart: T1, maturedAt: T3, expectedEnd: null, counted: ['256', '258']
      }
    ]);
  });

  it('reads every hours signal of $lib/finiapruval/kind', () => {
    const kinds = maturedApprovalsFromRest(
      {
        data: [
          row(1, { iskvua: true }),
          row(2, { month: '2026-10-01' }),
          row(3, { timer: { data: { id: 9 } } }),
          row(4, {})
        ]
      },
      members
    ).map((r) => r.kind);
    expect(kinds).toEqual(['hours', 'hours', 'hours', 'finish']);
  });

  it('counts the standing round only: a yes on the version before a counter is history', () => {
    const [r] = maturedApprovalsFromRest(
      { data: [row(7, { vots: [vote(256, true), vote(258, true), vote(256, true, 1)] })] },
      members
    );
    expect(r).toMatchObject({ closingRound: 1, maturedBy: 'silence', counted: ['256'] });
  });

  it('survives junk and a rikma whose members could not be read', () => {
    expect(maturedApprovalsFromRest({}, members)).toEqual([]);
    const [r] = maturedApprovalsFromRest(
      { data: [{ id: 8 }, null, { id: 9, attributes: { vots: [vote(256)] } }] },
      []
    );
    expect(r).toMatchObject({ finiapruvalId: '9', maturedBy: 'silence', stageId: null, payee: null });
  });

  it('asks only for closed approvals of this rikma, newest first', () => {
    const q = approvalsMaturedQuery('45');
    expect(q).toMatch(/^\/api\/finiapruvals\?/);
    expect(q).toContain('filters[mesimabetahalich][project][id][$eq]=45');
    expect(q).toContain('filters[archived][$eq]=true');
    expect(q).toContain('sort[0]=updatedAt:desc');
  });
});

describe('reportedHoursFromRest', () => {
  const clock = (date: string) => ({ data: { attributes: { date } } });
  const open = (over: Record<string, unknown> = {}) => ({
    noofhours: 2.5, perhour: null, vots: [vote(258)],
    timer: { data: { attributes: { rate: 120 } } },
    timegrama: clock('2026-11-05T00:00:00.000Z'),
    ...over
  });

  it('lists a report only its reporter answered, at the value it was filed at', () => {
    expect(reportedHoursFromRest({ data: [row(5, open())] }, T3)).toEqual([
      { finiapruvalId: '5', reporter: '258', recorded: { hours: 2.5, perhour: 120 } }
    ]);
  });

  it('leaves out every report whose row may say something else by now', () => {
    const moved = [
      open({ archived: true }),
      open({ vots: [vote(258), vote(256)] }),
      open({ vots: [vote(256)] }),
      open({ vots: [vote(258, true, 1)] }),
      open({ vots: [] }),
      open({ timegrama: clock('2026-11-02T00:00:00.000Z') }), // the clock ran out
      open({ timegrama: { data: null } }),
      open({ noofhours: null })
    ];
    expect(reportedHoursFromRest({ data: moved.map((a, i) => row(i + 1, a)) }, T3)).toEqual([]);
    expect(reportedHoursFromRest({}, T3)).toEqual([]);
  });

  it('asks for this member’s reports in this rikma', () => {
    const q = reportedHoursQuery('43', '258');
    expect(q).toContain('filters[mesimabetahalich][project][id][$eq]=43');
    expect(q).toContain('filters[users_permissions_user][id][$eq]=258');
  });
});
