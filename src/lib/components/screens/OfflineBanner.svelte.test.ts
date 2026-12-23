import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { readable } from 'svelte/store';

vi.mock('$lib/translations', () => ({
  t: readable((key: string) => key),
  locale: readable('he'),
  isRtl: readable(true)
}));

const { invalidateAll, resync } = vi.hoisted(() => ({ invalidateAll: vi.fn(), resync: vi.fn() }));
vi.mock('$app/navigation', () => ({ invalidateAll }));
vi.mock('$lib/realtime/bus.svelte', () => ({ realtimeBus: { resync } }));

import OfflineBanner from './OfflineBanner.svelte';
import { isOnline } from '$lib/stores/network';
import { clearReadCache, showingCopy, type AskedAgain } from '$lib/offline/readCache';
import { SW_PAGE } from '$lib/offline/swBridge';
import { retryDelay } from '$lib/offline/retry';

describe('OfflineBanner', () => {
  it('says nothing online, explains offline, then announces the return and fades', () => {
    vi.useFakeTimers();
    isOnline.set(true);
    const { queryByRole } = render(OfflineBanner);
    flushSync();
    expect(queryByRole('status')).toBeNull();

    isOnline.set(false);
    flushSync();
    expect(queryByRole('status')?.textContent).toContain('ui.offline.title');

    isOnline.set(true);
    flushSync();
    expect(queryByRole('status')?.textContent).toContain('ui.offline.back');

    vi.advanceTimersByTime(4100);
    flushSync();
    expect(queryByRole('status')).toBeNull();
    vi.useRealTimers();
  });
});

describe('OfflineBanner over a saved copy', () => {
  let server: AskedAgain;
  const askAgain = vi.fn(async () => server);
  const wait = async (failures: number) => {
    await vi.advanceTimersByTimeAsync(retryDelay(failures));
    flushSync();
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    isOnline.set(true);
    server = 'down';
  });
  afterEach(async () => {
    await clearReadCache();
    vi.useRealTimers();
  });

  function shown(key = 'someRead') {
    const banner = render(OfflineBanner);
    showingCopy(key, { savedAt: Date.now(), askAgain });
    flushSync();
    return {
      text: () => banner.queryByRole('status')?.textContent ?? null,
      button: () => banner.queryByRole('button')
    };
  }

  it('is "still loading" for two failures, a problem with a button from the third', async () => {
    const { text, button } = shown();
    for (const failures of [1, 2]) {
      expect(text()).toContain('ui.offline.stillLoading');
      expect(text()).toContain('ui.offline.shownToday');
      expect(button()).toBeNull();
      await wait(failures);
    }
    expect(text()).toContain('ui.offline.trouble');

    server = 'same';
    await fireEvent.click(button()!);
    await vi.advanceTimersByTimeAsync(0);
    flushSync();
    expect(text()).toBeNull();
    expect(askAgain).toHaveBeenCalledTimes(3);
    expect(resync).not.toHaveBeenCalled();
  });

  it('goes by itself when the server is back, and refreshes only what changed', async () => {
    const read = shown();
    server = 'new';
    await wait(1);
    expect(read.text()).toBeNull();
    expect(resync).toHaveBeenCalledTimes(1);
    expect(invalidateAll).not.toHaveBeenCalled();
  });

  it('a page served from a copy is loaded again', async () => {
    shown(SW_PAGE);
    server = 'new';
    await wait(1);
    expect(invalidateAll).toHaveBeenCalledTimes(1);
  });
});
