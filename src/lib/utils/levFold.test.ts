import { describe, it, expect } from 'vitest';
import { foldRecurringCycles, waitsOnOthers } from './levFold';

const cycle = (id: number, engine: string, cycleIndex: number, extra: Record<string, unknown> = {}) => ({
  ani: 'wegets',
  coinlapach: `weget-${id}`,
  isRecurringCycle: true,
  mashabetahalichId: engine,
  cycleIndex,
  projectId: '106',
  responsibleUserId: '9',
  myid: '1',
  cycleReported: false,
  already: false,
  ...extra
});

describe('waitsOnOthers', () => {
  it('a transfer I confirmed sending waits for the receiver', () => {
    expect(waitsOnOthers({ ani: 'vidu', kind: 'send', senderconf: true })).toBe(true);
    expect(waitsOnOthers({ ani: 'vidu', kind: 'send', senderconf: false })).toBe(false);
  });

  it('a transfer I confirmed receiving waits for nobody of mine', () => {
    expect(waitsOnOthers({ ani: 'vidu', kind: 'recive', confirmed: true })).toBe(true);
    expect(waitsOnOthers({ ani: 'vidu', kind: 'recive', confirmed: false })).toBe(false);
  });

  it('an unreported cycle waits for its responsible member — but not for the responsible member herself', () => {
    expect(waitsOnOthers(cycle(1, 'e', 1))).toBe(true);
    expect(waitsOnOthers(cycle(1, 'e', 1, { myid: '9' }))).toBe(false);
    expect(waitsOnOthers(cycle(1, 'e', 1, { cycleReported: true }))).toBe(false);
  });

  it('other kinds are never folded into "waiting on others"', () => {
    expect(waitsOnOthers({ ani: 'pends' })).toBe(false);
    expect(waitsOnOthers({ ani: 'wegets', isRecurringCycle: false })).toBe(false);
  });
});

describe('foldRecurringCycles', () => {
  it('keeps one card per recurring resource, with the count of the rest and the page that signs them', () => {
    const items = [cycle(11, 'A', 1), { ani: 'pends', coinlapach: 'p' }, cycle(12, 'A', 2), cycle(13, 'A', 3)];
    const out = foldRecurringCycles(items);
    expect(out.map((i) => i.coinlapach)).toEqual(['weget-11', 'p']);
    expect(out[0].foldedCycles).toBe(2);
    expect(out[0].foldedCyclesHref).toBe('/moach/106/cycles/A');
  });

  it('the card kept is the oldest cycle I can sign now, placed where the group first sat', () => {
    const items = [
      cycle(21, 'B', 1, { already: true }),
      cycle(22, 'B', 2, { cycleReported: true }),
      cycle(23, 'B', 3)
    ];
    const out = foldRecurringCycles(items);
    expect(out).toHaveLength(1);
    expect(out[0].coinlapach).toBe('weget-22');
  });

  it('falls back to the oldest cycle when none can be signed yet', () => {
    const out = foldRecurringCycles([cycle(32, 'C', 2), cycle(31, 'C', 1)]);
    expect(out[0].coinlapach).toBe('weget-31');
    expect(out[0].foldedCycles).toBe(1);
  });

  it('leaves a lone cycle, a one-off resource and other resources untouched', () => {
    const lone = cycle(41, 'D', 1);
    const oneOff = { ani: 'wegets', coinlapach: 'weget-42', isRecurringCycle: false };
    const items = [lone, oneOff, cycle(43, 'E', 1), cycle(44, 'E', 2)];
    const out = foldRecurringCycles(items);
    expect(out[0]).toBe(lone);
    expect(out[1]).toBe(oneOff);
    expect(out[2].foldedCycles).toBe(1);
    expect(out).toHaveLength(3);
  });

  it('returns the same array when nothing folds', () => {
    const items = [{ ani: 'pends' }, cycle(51, 'F', 1)];
    expect(foldRecurringCycles(items)).toBe(items);
  });
});
