import { describe, expect, it } from 'vitest';
import {
  addMonths,
  comparedTo,
  covers,
  lanesOf,
  monthOf,
  piecesOf,
  readResourceValue,
  readWork,
  rikmaOrder,
  trendOf,
  weeksOf
} from './activity.js';

/** Local time, as the member lives it: the tests must hold in any timezone. */
const at = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m - 1, d, h, min);
const iso = (...a: Parameters<typeof at>) => at(...a).toISOString();

const project = (id: string, currencyCode: string | null = 'ILS') => ({
  data: { id, attributes: { projectName: `rikma ${id}`, currencyCode, profilePic: { data: null } } }
});

let next = 1;
function timer(
  segments: [string, string | null][],
  over: Record<string, any> = {},
  { rikma = '1', mission = 'm1', perhour = 100 as number | null, currency = 'ILS' as string | null } = {}
) {
  return {
    id: String(next++),
    attributes: {
      rate: null,
      isActive: false,
      saved: true,
      timers: segments.map(([start, stop]) => ({ start, stop })),
      finiapruvals: { data: [] },
      mesimabetahalich: { data: { id: mission, attributes: { name: `mission ${mission}`, perhour } } },
      project: project(rikma, currency),
      ...over
    }
  };
}
const workOf = (...timers: any[]) => readWork({ timers: { data: timers } });
const NOW = at(2026, 12, 25, 12).getTime();

function december(work: ReturnType<typeof workOf>, entries: ReturnType<typeof readResourceValue> = []) {
  return monthOf('2026-12', work, piecesOf(work.sessions, NOW), entries);
}

describe('the hours of a month', () => {
  it('values an hour at the rate stamped on the timer, and at the mission’s only when there is none', () => {
    const work = workOf(
      timer([[iso(2026, 12, 3, 9), iso(2026, 12, 3, 11)]], { rate: 150 }),
      timer([[iso(2026, 12, 4, 9), iso(2026, 12, 4, 10)]])
    );
    const m = december(work);
    expect(m.hours).toBeCloseTo(3);
    expect(m.accrued).toEqual([{ currency: 'ILS', work: 400, resources: 0, total: 400 }]);
  });

  it('counts a night on both sides of midnight, and of the month', () => {
    const work = workOf(timer([[iso(2026, 11, 30, 22), iso(2026, 12, 1, 3)]]));
    const m = december(work);
    expect(m.hours).toBeCloseTo(3);
    expect(m.days.get('2026-12-01')?.hours).toBeCloseTo(3);
    expect(monthOf('2026-11', work, piecesOf(work.sessions, NOW), []).hours).toBeCloseTo(2);
  });

  it('measures the clock that is ticking up to now, and ignores a stretch nobody closed', () => {
    const work = workOf(
      timer([[iso(2026, 12, 25, 10), null]], { isActive: true, saved: false }),
      timer([[iso(2026, 12, 2, 10), null]], { isActive: false, saved: false })
    );
    const m = december(work);
    expect(m.hours).toBeCloseTo(2);
    expect(m.states.running).toBeCloseTo(2);
  });

  it('never gives a price to an hour nobody valued', () => {
    const m = december(workOf(timer([[iso(2026, 12, 3, 9), iso(2026, 12, 3, 11)]], {}, { perhour: null })));
    expect(m.hours).toBeCloseTo(2);
    expect(m.unpriced).toBeCloseTo(2);
    expect(m.accrued).toEqual([]);
    expect(m.missions[0].value).toBeNull();
  });

  it('keeps currencies apart', () => {
    const m = december(
      workOf(
        timer([[iso(2026, 12, 3, 9), iso(2026, 12, 3, 10)]]),
        timer([[iso(2026, 12, 4, 9), iso(2026, 12, 4, 12)]], {}, { rikma: '2', mission: 'm2', currency: 'USD' })
      )
    );
    expect(m.accrued.map((a) => [a.currency, a.total])).toEqual([
      ['USD', 300],
      ['ILS', 100]
    ]);
  });

  it('says where the hours stand', () => {
    const one: [string, string][] = [[iso(2026, 12, 3, 9), iso(2026, 12, 3, 10)]];
    const m = december(
      workOf(
        timer(one, { saved: false }),
        timer(one, { finiapruvals: { data: [{ id: 'f', attributes: { archived: false } }] } }),
        timer(one, { finiapruvals: { data: [{ id: 'f', attributes: { archived: true } }] } }),
        timer(one)
      )
    );
    expect(m.states).toMatchObject({ open: 1, waiting: 1, filed: 2, running: 0 });
  });
});

describe('the resources of a month', () => {
  const resource = (id: string, over: Record<string, any>) => ({
    id,
    attributes: { name: 'projector', total: 600, createdAt: iso(2026, 12, 5, 10), project: project('1'), ...over }
  });
  const entries = (...nodes: any[]) => readResourceValue({ rikmashes: { data: nodes } });

  it('counts one given once in the month it was recorded', () => {
    const m = december(workOf(), entries(resource('r', {})));
    expect(m.accrued).toEqual([{ currency: 'ILS', work: 0, resources: 600, total: 600 }]);
    expect(m.entries).toHaveLength(1);
    expect(m.rikmas[0].name).toBe('rikma 1');
  });

  it('counts only this month’s line of a recurring one', () => {
    const lines = [
      { deliveredAt: iso(2026, 11, 30, 9), quantity: 200 },
      { deliveredAt: iso(2026, 12, 20, 9), quantity: 400 }
    ];
    expect(december(workOf(), entries(resource('r', { deliveries: lines }))).accrued[0].resources).toBeCloseTo(400);
  });

  it('gives a line of units its part of the value, not its count', () => {
    const lines = [
      { deliveredAt: iso(2026, 11, 2, 9), quantity: 100 },
      { deliveredAt: iso(2026, 12, 2, 9), quantity: 50 }
    ];
    expect(december(workOf(), entries(resource('r', { deliveries: lines }))).accrued[0].resources).toBeCloseTo(200);
  });
});

describe('the comparison', () => {
  it('holds a running month to the same days of the one before', () => {
    const c = comparedTo('2026-12', NOW);
    expect(c).toEqual({ month: '2026-11', untilMs: at(2026, 11, 25, 12).getTime() });
    const work = workOf(timer([[iso(2026, 11, 25, 11), iso(2026, 11, 25, 14)]]));
    expect(monthOf(c.month, work, piecesOf(work.sessions, NOW), [], c.untilMs).hours).toBeCloseTo(1);
  });

  it('takes the whole month before a finished one, and before a day it did not have', () => {
    expect(comparedTo('2026-10', NOW)).toEqual({ month: '2026-09', untilMs: Infinity });
    expect(comparedTo('2026-03', at(2026, 3, 31, 9).getTime())).toEqual({ month: '2026-02', untilMs: Infinity });
  });
});

describe('the calendar', () => {
  it('lays whole weeks around the month', () => {
    const weeks = weeksOf('2026-12', 0);
    expect(weeks[0]).toEqual(['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']);
    expect(weeks.at(-1)?.at(-1)).toBe('2027-01-02');
    expect(weeksOf('2026-12', 1)[0][0]).toBe('2026-11-30');
  });

  it('crosses the year', () => expect([addMonths('2026-12', 1), addMonths('2026-01', -1)]).toEqual(['2027-01', '2025-12']));

  it('knows which days a loan covers', () => {
    const day = (d: number) => [at(2026, 12, d).getTime(), at(2026, 12, d + 1).getTime()] as const;
    const loan = { id: 'a', start: iso(2026, 12, 3), end: iso(2026, 12, 5) };
    expect([2, 3, 4, 5].map((d) => covers(loan, ...day(d)))).toEqual([false, true, true, false]);
    expect(covers({ ...loan, end: null }, ...day(30))).toBe(true);
    expect(covers({ ...loan, end: loan.start }, ...day(3))).toBe(true);
  });

  it('gives overlapping loans lines of their own, and reuses a line that came free', () => {
    const lanes = lanesOf([
      { id: 'a', start: iso(2026, 12, 1), end: iso(2026, 12, 5) },
      { id: 'b', start: iso(2026, 12, 3), end: null },
      { id: 'c', start: iso(2026, 12, 5), end: iso(2026, 12, 9) }
    ]);
    expect([...lanes]).toEqual([['a', 0], ['b', 1], ['c', 0]]);
  });

  it('keeps empty months in the trend, and colours by all the hours there are', () => {
    const work = workOf(
      timer([[iso(2026, 12, 3, 9), iso(2026, 12, 3, 10)]]),
      timer([[iso(2026, 8, 3, 9), iso(2026, 8, 3, 14)]], {}, { rikma: '2', mission: 'm2' })
    );
    const pieces = piecesOf(work.sessions, NOW);
    const trend = trendOf('2026-12', pieces);
    expect(trend).toHaveLength(12);
    expect(trend.map((m) => Math.round(m.hours))).toEqual([0, 0, 0, 0, 0, 0, 0, 5, 0, 0, 0, 1]);
    expect(rikmaOrder(work, pieces)).toEqual(['2', '1']);
  });
});
