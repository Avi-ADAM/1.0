import { describe, it, expect } from 'vitest';
import { applyEvent, createTransfer, defaultClocks, type TransferState } from './state';
import { canSee, latenessOf, ringOf, visibleRing, type TransferView } from './lateness';

const DAY = 24 * 60 * 60 * 1000;
const clocks = defaultClocks(DAY);
const T0 = Date.UTC(2026, 10, 30);

const due = () => createTransfer(500, T0, clocks);
const late = () => applyEvent(due(), { type: 'clock', kind: 'pay' }, T0 + 3 * DAY, clocks).state;
function disputed(): TransferState {
  let s = due();
  for (const [ev, at] of [
    [{ type: 'sent', by: 'sender' }, T0 + DAY],
    [{ type: 'received', by: 'receiver', amount: 0 }, T0 + DAY + 1],
    [{ type: 'reaffirm', by: 'sender' }, T0 + DAY + 2],
    [{ type: 'received', by: 'receiver', amount: 0 }, T0 + DAY + 3]
  ] as const) {
    s = applyEvent(s, ev, at, clocks).state;
  }
  return s;
}

const view = (state: TransferState, senderId = 'a', receiverId = 'b', projectId = 'p1'): TransferView => ({
  senderId,
  receiverId,
  projectId,
  state
});

describe('ringOf', () => {
  it('red for a sender whose transfer is late, nothing for the receiver', () => {
    const ts = [view(late())];
    expect(ringOf('a', ts, T0 + 4 * DAY)).toBe('late');
    expect(ringOf('b', ts, T0 + 4 * DAY)).toBeNull();
  });

  it('nothing while the pay clock is still running', () => {
    expect(ringOf('a', [view(due())], T0 + DAY)).toBeNull();
  });

  it('amber for both parties of a dispute, and red wins over amber', () => {
    const ts = [view(disputed())];
    expect(ringOf('a', ts, T0 + 2 * DAY)).toBe('disputed');
    expect(ringOf('b', ts, T0 + 2 * DAY)).toBe('disputed');
    expect(ringOf('a', [...ts, view(late(), 'a', 'c')], T0 + 4 * DAY)).toBe('late');
  });
});

describe('who sees it', () => {
  it('the other party and members of that rikma — not a stranger, not another rikma', () => {
    const t = view(late());
    expect(canSee({ id: 'b', projectIds: [] }, t)).toBe(true);
    expect(canSee({ id: 'm', projectIds: ['p1'] }, t)).toBe(true);
    expect(canSee({ id: 'x', projectIds: ['p2'] }, t)).toBe(false);
    expect(visibleRing({ id: 'x', projectIds: ['p2'] }, 'a', [t], T0 + 4 * DAY)).toBeNull();
    expect(visibleRing({ id: 'm', projectIds: ['p1'] }, 'a', [t], T0 + 4 * DAY)).toBe('late');
  });
});

describe('latenessOf', () => {
  it('counts the time from lateness to the first move, and what is still open', () => {
    const sentLate = applyEvent(late(), { type: 'sent', by: 'sender' }, T0 + 5 * DAY, clocks).state;
    const rec = latenessOf('a', [view(sentLate), view(late(), 'a', 'c'), view(due())], T0 + 6 * DAY);
    expect(rec.lateCount).toBe(2);
    expect(rec.openLate).toBe(1);
    expect(rec.lateMs).toBe(2 * DAY + 3 * DAY);
  });
});
