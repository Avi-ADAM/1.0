import { describe, it, expect, vi } from 'vitest';
import { isConsistent, readSettled, MAX_READS, SAME_READS, type TimerSnapshot } from './settledRead';

const iv = (h: number, open = false) => ({
  start: `2026-12-01T${String(h).padStart(2, '0')}:00:00.000Z`,
  stop: open ? null : `2026-12-01T${String(h).padStart(2, '0')}:30:00.000Z`
});
const whole: TimerSnapshot = { id: '1', totalHours: 1, isActive: false, timers: [iv(8), iv(9)] };
const torn = (timers: any[]): TimerSnapshot => ({ ...whole, timers });

async function play(reads: TimerSnapshot[]) {
  let i = 0;
  const read = vi.fn(async () => reads[Math.min(i++, reads.length - 1)]);
  const res = await readSettled(read, (t) => [t], async () => {});
  return { ...res, reads: read.mock.calls.length };
}

describe('readSettled', () => {
  it('a timer that agrees with itself is read once', async () => {
    expect(await play([whole])).toMatchObject({ value: whole, reads: 1 });
    const running = { id: '1', totalHours: 0.5, isActive: true, timers: [iv(8), iv(9, true)] };
    expect((await play([running])).reads).toBe(1);
  });

  it('a half-written list is read again until it is whole', async () => {
    const res = await play([torn([]), torn([iv(8)]), whole]);
    expect(res.value).toEqual(whole);
    expect(res.unsettled.size).toBe(0);
    expect(res.reads).toBe(3);
  });

  it('notices a missing interval that is still running', () => {
    expect(isConsistent({ id: '1', totalHours: 0.5, isActive: true, timers: [iv(8)] })).toBe(false);
  });

  it('accepts an old drifted counter once it has stopped changing', async () => {
    const drifted = { ...whole, totalHours: 68 };
    const res = await play([drifted]);
    expect(res.reads).toBe(SAME_READS);
    expect(res.unsettled.size).toBe(0);
  });

  it('names a timer that never settles', async () => {
    let n = 0;
    const res = await readSettled(async () => torn([iv(n++ % 2 ? 8 : 9)]), (t) => [t], async () => {});
    expect(n).toBe(MAX_READS);
    expect([...res.unsettled]).toEqual(['1']);
  });
});
