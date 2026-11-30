import { describe, it, expect } from 'vitest';
import {
  applyEvent,
  createTransfer,
  defaultClocks,
  isOverdue,
  remaining,
  standingVersion,
  TransferError,
  type TransferEvent,
  type TransferState
} from './state';

const H = 60 * 60 * 1000;
const DAY = 24 * H;
const clocks = defaultClocks(DAY); // pay 3d, everything else 1d, notYet 3d
const T0 = Date.UTC(2026, 10, 30);

function run(s: TransferState, steps: [TransferEvent, number][]) {
  const effects = [];
  for (const [ev, at] of steps) {
    const r = applyEvent(s, ev, at, clocks);
    s = r.state;
    effects.push(...r.effects);
  }
  return { s, effects };
}

const fresh = () => createTransfer(1000, T0, clocks);

describe('defaultClocks', () => {
  it('gives paying at least three days even when restime is short', () => {
    expect(defaultClocks(2 * H).payMs).toBe(3 * DAY);
    expect(defaultClocks(5 * DAY).payMs).toBe(5 * DAY);
    expect(defaultClocks(2 * H).receiptMs).toBe(2 * H);
  });
});

describe('pay clock and lateness', () => {
  it('a new transfer is due, with a pay clock and nothing silence could approve', () => {
    const s = fresh();
    expect(s.status).toBe('due');
    expect(s.clock).toEqual({ kind: 'pay', until: T0 + 3 * DAY });
    expect(standingVersion(s)).toBeNull();
    expect(isOverdue(s, T0 + DAY)).toBe(false);
  });

  it('pay clock running out marks the sender late and approves nothing', () => {
    const { s } = run(fresh(), [[{ type: 'clock', kind: 'pay' }, T0 + 3 * DAY]]);
    expect(s.status).toBe('due');
    expect(s.overdueAt).toBe(T0 + 3 * DAY);
    expect(s.clock).toBeNull();
    expect(isOverdue(s, T0 + 3 * DAY)).toBe(true);
    expect(remaining(s)).toBe(1000);
  });

  it('refuses a clock that has not run out yet, or is not the running one', () => {
    expect(() => applyEvent(fresh(), { type: 'clock', kind: 'pay' }, T0 + DAY, clocks)).toThrow(TransferError);
    expect(() => applyEvent(fresh(), { type: 'clock', kind: 'receipt' }, T0 + 9 * DAY, clocks)).toThrow(
      TransferError
    );
  });

  it('sending after being late keeps the lateness in history but stops being late', () => {
    const { s } = run(fresh(), [
      [{ type: 'clock', kind: 'pay' }, T0 + 3 * DAY],
      [{ type: 'sent', by: 'sender' }, T0 + 4 * DAY]
    ]);
    expect(s.status).toBe('sent');
    expect(s.overdueAt).toBe(T0 + 3 * DAY);
    expect(isOverdue(s, T0 + 5 * DAY)).toBe(false);
  });
});

describe('delay: asking for time in time is not being late', () => {
  it('a pending delay suspends lateness, and silence approves it', () => {
    const want = T0 + 10 * DAY;
    let { s } = run(fresh(), [[{ type: 'proposeDelay', by: 'sender', dueAt: want }, T0 + DAY]]);
    expect(isOverdue(s, T0 + 3 * DAY + 1)).toBe(false);
    expect(s.clock?.kind).toBe('delay');
    ({ s } = run(s, [[{ type: 'clock', kind: 'delay' }, T0 + 2 * DAY]]));
    expect(s.dueAt).toBe(want);
    expect(s.clock).toEqual({ kind: 'pay', until: want });
    expect(s.pendingDelay).toBeNull();
  });

  it('the receiver can counter with another date; the sender approves it', () => {
    const { s } = run(fresh(), [
      [{ type: 'proposeDelay', by: 'sender', dueAt: T0 + 10 * DAY }, T0 + DAY],
      [{ type: 'proposeDelay', by: 'receiver', dueAt: T0 + 6 * DAY }, T0 + DAY + H],
      [{ type: 'approveDelay', by: 'sender' }, T0 + DAY + 2 * H]
    ]);
    expect(s.dueAt).toBe(T0 + 6 * DAY);
  });

  it('nobody approves their own delay, and the receiver cannot open one', () => {
    const s = run(fresh(), [[{ type: 'proposeDelay', by: 'sender', dueAt: T0 + 9 * DAY }, T0]]).s;
    expect(() => applyEvent(s, { type: 'approveDelay', by: 'sender' }, T0, clocks)).toThrow(/own_delay/);
    expect(() =>
      applyEvent(fresh(), { type: 'proposeDelay', by: 'receiver', dueAt: T0 + 9 * DAY }, T0, clocks)
    ).toThrow(/not_your_report/);
  });
});

describe('receipt: four answers, silence = received', () => {
  const sent = () => run(fresh(), [[{ type: 'sent', by: 'sender' }, T0 + DAY]]).s;

  it('silence after "sent" confirms the whole amount', () => {
    const s0 = sent();
    expect(standingVersion(s0)).toEqual({ by: 'sender', received: 1000, clock: 'receipt' });
    const { s } = run(s0, [[{ type: 'clock', kind: 'receipt' }, T0 + 2 * DAY]]);
    expect(s.status).toBe('settled');
    expect(s.settledBy).toBe('silence');
    expect(s.receivedAmount).toBe(1000);
  });

  it('"received" settles at once', () => {
    const { s } = run(sent(), [[{ type: 'received', by: 'receiver', amount: 1000 }, T0 + DAY + H]]);
    expect(s.status).toBe('settled');
    expect(s.settledBy).toBe('receiver');
  });

  it('the receiver may confirm before the sender said anything — sovereign over their own state', () => {
    const { s } = run(fresh(), [[{ type: 'received', by: 'receiver', amount: 1000 }, T0 + H]]);
    expect(s.status).toBe('settled');
  });

  it('"not visible yet" extends the receipt clock once', () => {
    const { s } = run(sent(), [[{ type: 'notYet', by: 'receiver' }, T0 + DAY + H]]);
    expect(s.clock).toEqual({ kind: 'receipt', until: T0 + 2 * DAY + 3 * DAY });
    expect(() => applyEvent(s, { type: 'notYet', by: 'receiver' }, T0 + 2 * DAY, clocks)).toThrow(/not_yet_used/);
  });

  it('"received nothing" is a counter of 0: the transfer stays open, nothing is vetoed', () => {
    const { s } = run(sent(), [[{ type: 'received', by: 'receiver', amount: 0 }, T0 + DAY + H]]);
    expect(s.status).toBe('short');
    expect(s.receivedAmount).toBe(0);
    expect(remaining(s)).toBe(1000);
    expect(standingVersion(s)).toEqual({ by: 'receiver', received: 0, clock: 'short' });
  });

  it('only the sender says "sent", only the receiver says "received"', () => {
    expect(() => applyEvent(fresh(), { type: 'sent', by: 'receiver' }, T0, clocks)).toThrow(/not_your_report/);
    expect(() => applyEvent(fresh(), { type: 'received', by: 'sender', amount: 1000 }, T0, clocks)).toThrow(
      /not_your_report/
    );
  });
});

describe('partial: the agreed part settles at once, the gap is its own leg', () => {
  const short700 = () =>
    run(fresh(), [
      [{ type: 'sent', by: 'sender' }, T0 + DAY],
      [{ type: 'received', by: 'receiver', amount: 700 }, T0 + DAY + H]
    ]).s;

  it('"right, I will complete it" closes 700 and opens 300 on a fresh pay clock', () => {
    const { s, effects } = run(short700(), [[{ type: 'willTopUp', by: 'sender' }, T0 + DAY + 2 * H]]);
    expect(s.status).toBe('settled');
    expect(s.amount).toBe(700);
    expect(effects).toEqual([{ type: 'topUp', amount: 300, inherit: null }]);
  });

  it('sender silence on a short report: the receiver version stands, the gap keeps the original deadline', () => {
    const { s, effects } = run(short700(), [[{ type: 'clock', kind: 'short' }, T0 + 2 * DAY + 2 * H]]);
    expect(s.status).toBe('settled');
    expect(s.receivedAmount).toBe(700);
    expect(effects).toEqual([{ type: 'topUp', amount: 300, inherit: { dueAt: T0 + 3 * DAY, overdueAt: null } }]);
    const top = createTransfer(300, T0 + 2 * DAY + 2 * H, clocks, effects[0].inherit);
    expect(top.dueAt).toBe(T0 + 3 * DAY);
    expect(isOverdue(top, T0 + 3 * DAY)).toBe(true);
  });

  it('a top-up whose inherited deadline already passed is born late', () => {
    const top = createTransfer(300, T0 + 5 * DAY, clocks, { dueAt: T0 + 3 * DAY, overdueAt: null });
    expect(top.overdueAt).toBe(T0 + 3 * DAY);
    expect(top.clock).toBeNull();
    expect(isOverdue(top, T0 + 5 * DAY)).toBe(true);
  });

  it('an honest partial send splits the rest off at once, on a fresh clock', () => {
    const { s, effects } = run(fresh(), [[{ type: 'sent', by: 'sender', amount: 600 }, T0 + DAY]]);
    expect(s.amount).toBe(600);
    expect(s.status).toBe('sent');
    expect(effects).toEqual([{ type: 'topUp', amount: 400, inherit: null }]);
  });
});

describe('head to head → disputed → mediation', () => {
  const disputed = () =>
    run(fresh(), [
      [{ type: 'sent', by: 'sender' }, T0 + DAY],
      [{ type: 'received', by: 'receiver', amount: 0 }, T0 + DAY + H],
      [{ type: 'reaffirm', by: 'sender', evidence: ['bank-ref-123'] }, T0 + DAY + 2 * H],
      [{ type: 'received', by: 'receiver', amount: 0 }, T0 + DAY + 3 * H]
    ]).s;

  it('a reaffirm puts "it all arrived" back on the table; silence would confirm it', () => {
    const { s } = run(fresh(), [
      [{ type: 'sent', by: 'sender' }, T0 + DAY],
      [{ type: 'received', by: 'receiver', amount: 0 }, T0 + DAY + H],
      [{ type: 'reaffirm', by: 'sender' }, T0 + DAY + 2 * H]
    ]);
    expect(s.status).toBe('sent');
    expect(standingVersion(s)?.received).toBe(1000);
  });

  it('the receiver standing on it again is head to head: disputed, no clock, nothing matures', () => {
    const s = disputed();
    expect(s.status).toBe('disputed');
    expect(s.clock).toBeNull();
    expect(standingVersion(s)).toBeNull();
  });

  it('a mediated version both sign settles, and the unsent gap keeps the deadline', () => {
    const { s, effects } = run(disputed(), [
      [{ type: 'mediate', by: 'mediator', amount: 400, why: 'only the first transfer reached the account' }, T0 + 2 * DAY],
      [{ type: 'signMediation', by: 'receiver' }, T0 + 2 * DAY + H],
      [{ type: 'signMediation', by: 'sender' }, T0 + 2 * DAY + 2 * H]
    ]);
    expect(s.status).toBe('settled');
    expect(s.settledBy).toBe('mediator');
    expect(s.receivedAmount).toBe(400);
    expect(effects[0]).toMatchObject({ type: 'topUp', amount: 600 });
  });

  it('a mediated version matures in silence', () => {
    const { s } = run(disputed(), [
      [{ type: 'mediate', by: 'mediator', amount: 1000 }, T0 + 2 * DAY],
      [{ type: 'clock', kind: 'mediation' }, T0 + 3 * DAY]
    ]);
    expect(s.status).toBe('settled');
    expect(s.receivedAmount).toBe(1000);
  });

  it('a party cannot side-step a mediation on the table with their own report', () => {
    const s = run(disputed(), [[{ type: 'mediate', by: 'mediator', amount: 500 }, T0 + 2 * DAY]]).s;
    expect(() => applyEvent(s, { type: 'received', by: 'receiver', amount: 0 }, T0 + 2 * DAY, clocks)).toThrow(
      /wrong_status/
    );
  });

  it('the receiver can still close a dispute by confirming in full', () => {
    const { s } = run(disputed(), [[{ type: 'received', by: 'receiver', amount: 1000 }, T0 + 2 * DAY]]);
    expect(s.status).toBe('settled');
  });
});

describe('settled is final', () => {
  it('refuses every event on a settled transfer', () => {
    const s = run(fresh(), [[{ type: 'received', by: 'receiver', amount: 1000 }, T0]]).s;
    expect(() => applyEvent(s, { type: 'sent', by: 'sender' }, T0, clocks)).toThrow(/wrong_status/);
  });
});
