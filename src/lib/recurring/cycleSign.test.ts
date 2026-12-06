import { describe, expect, it } from 'vitest';
import { cycleSignView, signParams, standingRound, waitsFor } from './cycleSign';

const vote = (uid: string, order = 0, what = true) => ({ what, order, users_permissions_user: { data: { id: uid } } });

const engine = (maaps: any[], responsible = '5', pricePerUnit: number | null = 120) => ({
  id: '33',
  attributes: {
    name: 'Server',
    pricePerUnit,
    project: { data: { id: '46' } },
    users_permissions_user: { data: { id: responsible, attributes: { username: 'asus' } } },
    maaps: { data: maaps }
  }
});

const cycle = (id: string, cycleIndex: number, over: Record<string, unknown> = {}) => ({
  id,
  attributes: { cycleIndex, vots: [], quantityDelivered: null, timegrama: { data: { attributes: { done: false } } }, ...over }
});

describe('standingRound / waitsFor', () => {
  it('the standing round is the highest order; a vote in an older round no longer counts', () => {
    expect(standingRound([vote('7', 0), vote('8', 2)])).toBe(2);
    expect(waitsFor([vote('7', 0), vote('8', 1)], '7')).toBe(true);
    expect(waitsFor([vote('7', 1), vote('8', 1)], '7')).toBe(false);
    expect(waitsFor(null, '7')).toBe(true);
  });

  it('an objection in the standing round is a vote too — not waiting', () => {
    expect(waitsFor([vote('7', 0, false)], '7')).toBe(false);
  });
});

describe('cycleSignView (PLAN_CONVERSION_FUNNEL C1.2)', () => {
  it('a member signs the reported cycles; an unreported one waits for the responsible member', () => {
    const v = cycleSignView(
      engine([cycle('3', 3, { quantityDelivered: 90 }), cycle('1', 1, { quantityDelivered: 120 }), cycle('2', 2)]),
      '7'
    )!;
    expect(v).toMatchObject({ engineId: '33', name: 'Server', projectId: '46', isResponsible: false, planned: 120 });
    expect(v.cycles.map((c) => [c.id, c.state, c.amount, c.reported])).toEqual([
      ['1', 'sign', 120, true],
      ['2', 'awaitingReport', 120, false],
      ['3', 'sign', 90, true]
    ]);
    expect(v.responsible).toMatchObject({ id: '5', username: 'asus' });
  });

  it('the responsible member signs every cycle — the planned amount where nothing was reported', () => {
    const v = cycleSignView(engine([cycle('1', 1), cycle('2', 2, { quantityDelivered: 80 })]), '5')!;
    expect(v.isResponsible).toBe(true);
    expect(v.cycles.map((c) => [c.id, c.state, c.amount])).toEqual([
      ['1', 'sign', 120],
      ['2', 'sign', 80]
    ]);
  });

  it('leaves out what does not wait for the viewer: voted in the standing round, or a closed clock', () => {
    const v = cycleSignView(
      engine([
        cycle('1', 1, { quantityDelivered: 1, vots: [vote('7')] }),
        cycle('2', 2, { quantityDelivered: 1, timegrama: { data: { attributes: { done: true } } } }),
        // a counter opened round 1: the viewer's round-0 yes no longer stands
        cycle('3', 3, { quantityDelivered: 1, vots: [vote('7', 0), vote('8', 1)] })
      ]),
      '7'
    )!;
    expect(v.cycles.map((c) => c.id)).toEqual(['3']);
  });

  it('no engine, no view', () => {
    expect(cycleSignView(null, '7')).toBeNull();
    expect(cycleSignView({ attributes: {} }, '7')).toBeNull();
  });
});

describe('signParams', () => {
  const row = { id: '9', amount: 120 };

  it('a member approves the figure on the table — no amount of their own', () => {
    expect(signParams(row, '46', false, 999)).toEqual({ askId: '9', projectId: '46', what: true });
  });

  it('the responsible member reports the row’s figure, or the one they corrected', () => {
    expect(signParams(row, '46', true)).toEqual({ askId: '9', projectId: '46', what: true, amount: 120 });
    expect(signParams(row, '46', true, 95)).toEqual({ askId: '9', projectId: '46', what: true, amount: 95 });
  });
});
