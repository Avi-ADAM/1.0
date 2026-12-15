import { describe, expect, it } from 'vitest';
import { RING_SEATS, memberGives, monthIncome, ringLayout, waitingCandidates } from './orbit';

const user = (id: string) => ({ data: { id } });

describe('ringLayout', () => {
  it('puts a lone member at the top', () => {
    const { points, shown, overflow } = ringLayout(1);
    expect(points).toHaveLength(1);
    expect(points[0].x).toBeCloseTo(50);
    expect(points[0].y).toBeCloseTo(10);
    expect([shown, overflow]).toEqual([1, 0]);
  });

  it('never lets two faces touch, and accounts for every member', () => {
    for (let n = 0; n <= 60; n++) {
      const { points, size, shown, overflow } = ringLayout(n);
      expect(shown + overflow).toBe(n);
      expect(points.length).toBe(shown + (overflow ? 1 : 0));
      expect(points.length).toBeLessThanOrEqual(RING_SEATS);
      for (let i = 1; i < points.length; i++) {
        const d = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
        expect(d).toBeGreaterThan(size);
      }
    }
  });
});

describe('memberGives', () => {
  it('counts a recurring mission once, with its finished cycles', () => {
    const finished = (id: number, source: string | null) => ({
      id,
      attributes: {
        users_permissions_user: user('1'),
        mesimabetahalich: { data: source ? { id: source } : null }
      }
    });
    const gives = memberGives(
      { mesimabetahaliches: { data: [{ id: 7, attributes: { users_permissions_user: user('1') } }] } },
      {
        finnished_missions: { data: [finished(1, '7'), finished(2, '7'), finished(3, null)] },
        rikmashes: {
          data: [
            { id: 1, attributes: { users_permissions_user: user('2') } },
            { id: 2, attributes: { users_permissions_user: { data: null } } }
          ]
        }
      }
    );
    expect(gives).toEqual({ '1': { missions: 2, resources: 0 }, '2': { missions: 0, resources: 1 } });
  });

  it('is empty before anything loaded', () => {
    expect(memberGives(undefined, undefined)).toEqual({});
  });
});

describe('monthIncome', () => {
  it('adds this month only, without a claim still open', () => {
    const at = (date: string | null, amount: number, holderStatus: string | null = null) => ({
      id: 1,
      attributes: { date, in: amount, holderStatus }
    });
    const sales = {
      data: [
        at('2026-12-02', 100),
        at('2026-12-10', 50, 'confirmed'),
        at('2026-12-11', 900, 'open'),
        at('2026-11-20', 700),
        at('2025-12-05', 700),
        at(null, 700)
      ]
    };
    expect(monthIncome(sales, new Date(2026, 11, 15))).toBe(150);
  });
});

describe('waitingCandidates', () => {
  it('counts open asks on missions and offers on resources', () => {
    const asks = { data: [{ id: 1, attributes: { archived: true } }, { id: 2, attributes: {} }] };
    const askms = { data: [{ id: 3, attributes: {} }] };
    expect(
      waitingCandidates({
        open_missions: { data: [{ id: 1, attributes: { asks } }] },
        open_mashaabims: { data: [{ id: 1, attributes: { askms } }] }
      })
    ).toBe(2);
  });
});
