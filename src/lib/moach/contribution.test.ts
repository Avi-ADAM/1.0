import { describe, expect, it } from 'vitest';
import { memberShares } from '$lib/revenue/memberShares';
import { BADGE_R, MAP, dotPlaces, flowLines, mapSeats, memberContributions } from './contribution';

const rel = (id: string | null) => ({ data: id ? { id } : null });
const fin = (id: string, uid: string, total: number, source: string | null = null) => ({
  id,
  attributes: {
    missionName: `m-${id}`,
    total,
    noofhours: 2,
    users_permissions_user: rel(uid),
    mesimabetahalich: rel(source)
  }
});
const res = (id: string, uid: string, total: number, owner: string | null = null) => ({
  id,
  attributes: { name: `r-${id}`, total, users_permissions_user: rel(uid), owner_project: rel(owner) }
});

describe('memberContributions', () => {
  it('sums to the same share the pie shows', () => {
    const fmiData = [fin('1', 'a', 300), fin('2', 'b', 100, '9'), fin('3', 'b', 100, '9')];
    const rikmashes = [res('1', 'a', 200), res('2', 'a', 500, '77')];
    const stipendPayments = [
      { id: '1', attributes: { funder: rel('b'), recipient: rel('a'), equityCredit: 80, equityDebit: 50 } }
    ];
    const users = ['a', 'b'].map((id) => ({ id, attributes: { username: id } }));
    const { rows } = memberShares({ users, fmiData, rikmashes, stipendPayments });
    const by = memberContributions({ fmiData, rikmashes, stipendPayments });
    for (const r of rows) {
      const c = by[String(r.uid)];
      expect(c.work + c.resources + c.funding).toBe(r.total);
    }
    // The partner rikma's own circle holds what it brought, and nothing of it is in a member's.
    expect(by['rikma:77']).toMatchObject({ resources: 500, work: 0 });
  });

  it('a recurring mission is one item with its cycles added up', () => {
    const { a } = memberContributions({ fmiData: [fin('1', 'a', 10, '5'), fin('2', 'a', 20, '5')] });
    expect(a.items).toHaveLength(1);
    expect(a.items[0]).toMatchObject({ total: 30, hours: 4, cycles: 2, running: false });
  });

  it('a mission in progress counts for nothing yet, and joins its approved cycles', () => {
    const running = [
      { id: '5', attributes: { name: 'old', users_permissions_user: rel('a') } },
      { id: '6', attributes: { name: 'new', users_permissions_user: rel('a') } }
    ];
    const { a } = memberContributions({ fmiData: [fin('1', 'a', 10, '5')], running });
    expect(a.work).toBe(10);
    expect(a.items.map((i) => [i.key, i.running, i.missionId])).toEqual([
      ['m5', false, '5'],
      ['m6', true, '6']
    ]);
  });
});

describe('the map', () => {
  it('keeps every dot inside the square, at any rikma size', () => {
    for (let faces = 1; faces <= 20; faces++) {
      for (const { angle } of mapSeats(faces).seats) {
        for (const p of dotPlaces(40, angle, faces).places) {
          expect(Math.min(p.x, p.y)).toBeGreaterThan(10);
          expect(Math.max(p.x, p.y)).toBeLessThan(MAP - 10);
        }
      }
    }
  });

  it('gives the last place to "+N" when not all fit', () => {
    const all = dotPlaces(3, 0, 7);
    expect([all.places.length, all.more]).toEqual([3, 0]);
    const many = dotPlaces(100, 0, 7);
    expect(many.places.length - 1 + many.more).toBe(100);
  });

  it('draws a line only for what was given, the heaviest the widest', () => {
    const lines = flowLines([{ value: 100 }, { value: 0 }, { value: 50 }], 0, 54, 100);
    expect(lines.map((l) => l.width)).toEqual([14, 8]);
    expect(lines[0].x2).toBeCloseTo(MAP / 2 + BADGE_R + 4);
    expect(flowLines([{ value: 0 }], 0, 54, 100)).toEqual([]);
  });
});
