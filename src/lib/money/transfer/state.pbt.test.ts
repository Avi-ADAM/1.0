import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  applyEvent,
  createTransfer,
  defaultClocks,
  isOverdue,
  TransferError,
  type ClockKind,
  type TransferEvent,
  type TransferState
} from './state';

const DAY = 24 * 60 * 60 * 1000;
const clocks = defaultClocks(DAY);
const T0 = Date.UTC(2026, 10, 30);
const party = fc.constantFrom<'sender' | 'receiver'>('sender', 'receiver');
const clockKind = fc.constantFrom<ClockKind>('pay', 'delay', 'receipt', 'short', 'mediation');

const event: fc.Arbitrary<TransferEvent> = fc.oneof(
  fc.record({ type: fc.constant('sent' as const), by: party, amount: fc.option(fc.integer({ min: 0, max: 1200 }), { nil: undefined }) }),
  fc.record({ type: fc.constant('received' as const), by: party, amount: fc.integer({ min: 0, max: 1200 }) }),
  fc.record({ type: fc.constant('notYet' as const), by: party }),
  fc.record({ type: fc.constant('proposeDelay' as const), by: party, dueAt: fc.integer({ min: T0, max: T0 + 30 * DAY }) }),
  fc.record({ type: fc.constant('approveDelay' as const), by: party }),
  fc.record({ type: fc.constant('willTopUp' as const), by: party }),
  fc.record({ type: fc.constant('reaffirm' as const), by: party }),
  fc.record({ type: fc.constant('mediate' as const), by: fc.constant('mediator' as const), amount: fc.integer({ min: 0, max: 1200 }) }),
  fc.record({ type: fc.constant('signMediation' as const), by: party }),
  fc.record({ type: fc.constant('clock' as const), kind: clockKind })
);

/** Run a random history; illegal steps are refused (and must be refused only with a TransferError). */
function simulate(steps: [TransferEvent, number][]) {
  let s: TransferState = createTransfer(1000, T0, clocks);
  let now = T0;
  let toppedUp = 0;
  const trail: TransferState[] = [s];
  for (const [ev, dt] of steps) {
    now += dt;
    try {
      const r = applyEvent(s, ev, now, clocks);
      for (const e of r.effects) toppedUp += e.amount;
      s = r.state;
      trail.push(s);
    } catch (e) {
      if (!(e instanceof TransferError)) throw e;
    }
  }
  return { s, now, toppedUp, trail };
}

const history = fc.array(fc.tuple(event, fc.integer({ min: 0, max: 2 * DAY })), { maxLength: 25 });

describe('transfer state machine — properties', () => {
  it('money is conserved: this leg plus every top-up it opened is exactly what was owed', () => {
    fc.assert(
      fc.property(history, (h) => {
        const { s, toppedUp } = simulate(h);
        expect(Math.round((s.amount + toppedUp) * 100)).toBe(100000);
      })
    );
  });

  it('settled never changes again', () => {
    fc.assert(
      fc.property(history, (h) => {
        const { trail } = simulate(h);
        const i = trail.findIndex((x) => x.status === 'settled');
        if (i < 0) return;
        for (const later of trail.slice(i)) expect(later.status).toBe('settled');
        expect(trail.length - 1).toBe(i);
      })
    );
  });

  it('a settled leg settled at what arrived, never above what it owed', () => {
    fc.assert(
      fc.property(history, (h) => {
        const { s } = simulate(h);
        if (s.status !== 'settled') return;
        expect(s.receivedAmount).not.toBeNull();
        expect(s.receivedAmount!).toBeLessThanOrEqual(s.amount + 0.005);
        expect(s.clock).toBeNull();
      })
    );
  });

  it('silence never confirms money nobody said was sent: settled-by-silence always follows a "sent"', () => {
    fc.assert(
      fc.property(history, (h) => {
        const { s } = simulate(h);
        if (s.settledBy !== 'silence') return;
        const claims = s.rounds.map((r) => r.claim);
        expect(claims.includes('sent') || claims.includes('received') || claims.includes('reaffirm')).toBe(true);
      })
    );
  });

  it('only a leg still owed, with nothing on the table, can be late', () => {
    fc.assert(
      fc.property(history, fc.integer({ min: 0, max: 60 * DAY }), (h, extra) => {
        const { s, now } = simulate(h);
        if (isOverdue(s, now + extra)) {
          expect(s.status).toBe('due');
          expect(s.pendingDelay).toBeNull();
        }
      })
    );
  });

  it('once stamped, overdueAt is never erased', () => {
    fc.assert(
      fc.property(history, (h) => {
        const { trail } = simulate(h);
        const i = trail.findIndex((x) => x.overdueAt != null);
        if (i < 0) return;
        for (const later of trail.slice(i)) expect(later.overdueAt).toBe(trail[i].overdueAt);
      })
    );
  });
});
