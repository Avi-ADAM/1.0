import { describe, it, expect, vi } from 'vitest';

vi.mock('$app/environment', () => ({ browser: true, dev: false, building: false, version: 'test' }));
vi.mock('$app/state', () => ({ page: { data: { spaceSyncProjects: ['5'] } } }));
vi.mock('$lib/stores/socketClient', () => ({
  socketClient: { subscribeSpace: vi.fn(), unsubscribeSpace: vi.fn(), onSpaceChanged: () => () => {} }
}));
const { startAutoSync } = await import('./spaceStore.svelte');

describe('startAutoSync', () => {
  it('syncs as soon as the device is back online, until stopped', async () => {
    const replica = { spaceId: 'project:5', sync: vi.fn(async () => true), pollAndSyncIfBehind: vi.fn(async () => true) };
    const stop = startAutoSync(replica as any);
    expect(replica.sync).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new Event('online'));
    expect(replica.sync).toHaveBeenCalledTimes(2);
    stop();
    window.dispatchEvent(new Event('online'));
    expect(replica.sync).toHaveBeenCalledTimes(2);
  });
});
