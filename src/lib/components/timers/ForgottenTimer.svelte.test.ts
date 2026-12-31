/**
 * The time editor over a timer somebody forgot: the question before it stops by
 * itself, and the way back to the real end time — before and after.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { readable, get } from 'svelte/store';

const h = vi.hoisted(() => ({ execute: vi.fn(), update: vi.fn(), stop: vi.fn(), fetchTimers: vi.fn() }));
vi.mock('$app/state', () => ({ page: { data: { uid: '2' } } }));
vi.mock('$lib/translations', () => ({ t: readable((k: string) => k), locale: readable('en'), isRtl: readable(false) }));
vi.mock('svelte-sonner', () => ({ toast: { success: vi.fn(), info: vi.fn(), error: vi.fn() } }));
vi.mock('$lib/client/actionClient', () => ({ executeAction: h.execute }));
vi.mock('$lib/func/timers.js', () => ({ updateTimer: h.update, stopTimer: h.stop, startTimer: vi.fn() }));
vi.mock('$lib/stores/timers', async () => {
  const { writable } = await import('svelte/store');
  const timers = writable<any[]>([]);
  return { timers, updateTimers: (v: any[]) => timers.set(v), fetchTimers: h.fetchTimers, lockTimerForEdit: vi.fn(), unlockTimerForEdit: vi.fn() };
});

const TimeEditor = (await import('./TimeEditor.svelte')).default;
const { timers } = (await import('$lib/stores/timers')) as any;

const H = 3_600_000;
const ago = (hours: number) => new Date(Math.floor(Date.now() / 60_000) * 60_000 - hours * H).toISOString();
const early = { start: ago(20), stop: ago(19) };
const start = ago(8.5);

const attrs = (intervals: any[], clock: any, isActive: boolean) => ({
  isActive,
  timers: intervals,
  timegrama: { data: clock ? { id: '90', attributes: clock } : null }
});
function show(intervals: any[], clock: any, running: boolean) {
  const a = attrs(intervals, clock, running);
  timers.set([{ mId: '31', projectId: '7', running, attributes: { activeTimer: { data: { id: '7', attributes: a } } } }]);
  const props = { missionId: '31', missionName: 'Logo', timerId: '7', projectId: '7', intervals };
  return { props, ...render(TimeEditor as any, { props }) };
}
const button = (c: HTMLElement, key: string) => [...c.querySelectorAll('button')].find((b) => b.textContent?.includes(key));
const endInput = (c: HTMLElement) => [...c.querySelectorAll<HTMLInputElement>('input[type="datetime-local"]')].at(-1);

beforeEach(() => {
  cleanup();
  Object.values(h).forEach((f) => f.mockReset());
});

describe('a timer that was asked about', () => {
  const pending = { date: new Date(Date.now() + 1.5 * H).toISOString(), done: false };

  it('goes on when the member says so', async () => {
    h.execute.mockResolvedValue({ success: true, data: { running: true, askAgainHours: 4 } });
    const { container } = show([early, { start, stop: null }], pending, true);
    await fireEvent.click(button(container, 'timers.forgottenKeep')!);
    await waitFor(() => expect(h.fetchTimers).toHaveBeenCalled());
    expect(h.execute.mock.calls[0].slice(0, 2)).toEqual(['timerKeepRunning', { timerId: '7' }]);
  });

  it('stops and opens its end time when the work ended earlier', async () => {
    const stop = ago(0);
    h.stop.mockResolvedValue({ id: '7', attributes: attrs([early, { start, stop }], pending, false) });
    const { container } = show([early, { start, stop: null }], pending, true);
    await fireEvent.click(button(container, 'timers.forgottenFinished')!);
    await waitFor(() => expect(endInput(container)).toBeTruthy());
    expect(new Date(endInput(container)!.value).toISOString()).toBe(stop);
  });

  it('is not asked about a stretch that started after the question', () => {
    const { container } = show([early, { start: ago(0.5), stop: null }], pending, true);
    expect(button(container, 'timers.forgottenKeep')).toBeUndefined();
  });
});

describe('a timer that stopped by itself', () => {
  const stop = ago(0);
  const closed = { date: stop, done: true };

  it('says so, and leads to the end time', async () => {
    const { container } = show([early, { start, stop }], closed, false);
    await fireEvent.click(button(container, 'timers.forgottenFixEnd')!);
    expect(new Date(endInput(container)!.value).toISOString()).toBe(stop);
  });

  it('says nothing once the end time is the member’s own', () => {
    const { container } = show([early, { start, stop: ago(3) }], closed, false);
    expect(button(container, 'timers.forgottenFixEnd')).toBeUndefined();
  });

  it('shows its end in an editor that was open the whole time, and never writes it back as running', async () => {
    h.update.mockResolvedValue({ id: '7' });
    const open = [early, { start, stop: null }];
    const { container, rerender, props } = show(open, null, true);
    // Another row is being edited while the timer stops.
    await fireEvent.click(container.querySelector('button[aria-label^="timers.editorEdit"]')!);
    const ended = [early, { start, stop }];
    timers.set([{ ...(get(timers) as any[])[0], running: false, attributes: { activeTimer: { data: { id: '7', attributes: attrs(ended, closed, false) } } } }]);
    await rerender({ ...props, intervals: ended });
    await fireEvent.click(button(container, 'timers.editorSave')!);
    await waitFor(() => expect(h.update).toHaveBeenCalled());
    expect(h.update.mock.calls[0][2].intervals.map((i: any) => i.stop)).toEqual([early.stop, stop]);
  });
});
