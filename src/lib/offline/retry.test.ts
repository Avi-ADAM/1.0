import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$app/env', () => ({ browser: true, dev: true, building: false }));

import { retryDelay, retryIn, savedWhen } from './retry';

describe('retryIn', () => {
  let visibility: DocumentVisibilityState;
  const show = (v: DocumentVisibilityState) => {
    visibility = v;
    document.dispatchEvent(new Event('visibilitychange'));
  };

  beforeEach(() => {
    vi.useFakeTimers();
    visibility = 'visible';
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('asks once, after a wait that grows and then stays', () => {
    const again = vi.fn();
    retryIn(2, again);
    vi.advanceTimersByTime(retryDelay(2) - 1);
    expect(again).not.toHaveBeenCalled();
    vi.advanceTimersByTime(retryDelay(9) * 5);
    expect(again).toHaveBeenCalledTimes(1);
    expect(retryDelay(1)).toBeLessThan(retryDelay(2));
    expect(retryDelay(50)).toBe(retryDelay(4));
  });

  it('a hidden tab waits until it is shown', () => {
    const again = vi.fn();
    retryIn(1, again);
    show('hidden');
    vi.advanceTimersByTime(retryDelay(9) * 5);
    expect(again).not.toHaveBeenCalled();
    show('visible');
    expect(again).toHaveBeenCalledTimes(1);
  });

  it('does not wait once the network is back', () => {
    const again = vi.fn();
    retryIn(4, again);
    window.dispatchEvent(new Event('online'));
    expect(again).toHaveBeenCalledTimes(1);
  });

  it('cancelled, it never asks', () => {
    const again = vi.fn();
    retryIn(1, again)();
    vi.advanceTimersByTime(retryDelay(9) * 5);
    window.dispatchEvent(new Event('online'));
    expect(again).not.toHaveBeenCalled();
  });
});

describe('savedWhen', () => {
  const at = new Date(2026, 11, 23, 14, 5).getTime();

  it('today it is the hour alone', () => {
    expect(savedWhen(at, 'he', new Date(2026, 11, 23, 18).getTime())).toEqual({ today: true, when: '14:05' });
  });

  it('from another day it carries the date', () => {
    const { today, when } = savedWhen(at, 'he', new Date(2026, 11, 24, 0, 1).getTime());
    expect(today).toBe(false);
    expect(when).toContain('23.12.2026');
    expect(when).toContain('14:05');
  });
});
