// Every device keeps every rikma of its member — once in a while, one at a
// time, and it stops knocking when the server is down.

import { describe, it, expect, vi, beforeEach } from 'vitest';

const h = vi.hoisted(() => ({
  ids: ['5', '6', '7'] as string[] | null,
  on: true,
  synced: new Map<string, boolean>(),
  bundle: vi.fn(async (_pid: string) => 'taken'),
  sync: vi.fn(),
  found: vi.fn(async (..._a: any[]) => 'done'),
  ledger: vi.fn(async (..._a: any[]) => null),
  reported: vi.fn(async (..._a: any[]) => 0)
}));

vi.mock('$app/env', () => ({ browser: true }));
vi.mock('$lib/send/sendToSer.js', () => ({
  sendToSer: async () =>
    h.ids
      ? { data: { usersPermissionsUser: { data: { attributes: { projects_1s: { data: h.ids.map((id) => ({ id })) } } } } } }
      : { data: null }
}));
vi.mock('$lib/offline/bundle/refreshBundle', () => ({ refreshBundle: h.bundle }));
vi.mock('$lib/space/spaceStore.svelte', () => ({
  spaceSyncEnabled: () => h.on,
  openSpace: (spaceId: string) => ({
    spaceId,
    state: { eventsById: new Map() },
    sync: async () => {
      h.sync(spaceId);
      return h.synced.get(spaceId) ?? true;
    }
  })
}));
vi.mock('./founding', () => ({ foundRikma: h.found }));
vi.mock('./ledgerLazySign', () => ({ bringLedger: h.ledger }));
vi.mock('./splitsLazySign', () => ({ signReportedHours: h.reported }));

// The shared setup mocks localStorage with no memory; the stamp needs one.
const store = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v)
});

const { keepMyLedgers, KEEP_EVERY_MS } = await import('./ledgerKeeper');
const NOW = 1_800_000_000_000;
const keep = (uid = '9', now = NOW) => keepMyLedgers(uid, { now, pauseMs: 0 });

beforeEach(() => {
  store.clear();
  h.ids = ['5', '6', '7'];
  h.on = true;
  h.synced.clear();
  for (const f of [h.bundle, h.sync, h.found, h.ledger, h.reported]) f.mockClear();
});

describe('keepMyLedgers', () => {
  it('keeps the bundle and the chain of every rikma, and founds each', async () => {
    expect(await keep()).toEqual({ kept: 3, total: 3 });
    expect(h.bundle.mock.calls.map((c) => c[0])).toEqual(['5', '6', '7']);
    expect(h.sync.mock.calls.map((c) => c[0])).toEqual(['project:5', 'project:6', 'project:7']);
    expect(h.found.mock.calls.map((c) => [c[1], c[2]])).toEqual([['5', '9'], ['6', '9'], ['7', '9']]);
    expect(h.reported.mock.calls.map((c) => c[0])).toEqual(['5', '6', '7']);
    expect(h.ledger.mock.calls.map((c) => [c[0], c[1]])).toEqual([['5', '9'], ['6', '9'], ['7', '9']]);
  });

  it('runs once in a while per member', async () => {
    await keep();
    expect((await keep('9', NOW + KEEP_EVERY_MS - 1)).skipped).toBe('recent');
    expect((await keep('8', NOW + 1)).kept).toBe(3); // another member on this device
    expect((await keep('8', NOW + 1 + KEEP_EVERY_MS)).kept).toBe(3);
  });

  it('gives up after two failures in a row, and tries again next visit', async () => {
    h.synced.set('project:5', false).set('project:6', false);
    expect(await keep()).toEqual({ kept: 0, total: 3 });
    expect(h.sync).toHaveBeenCalledTimes(2);
    expect(h.found).not.toHaveBeenCalled();
    h.synced.clear();
    expect((await keep()).kept).toBe(3);
  });

  it('one rikma that fails does not stop the rest', async () => {
    h.synced.set('project:6', false);
    expect(await keep()).toEqual({ kept: 2, total: 3 });
  });

  it('a visit that was cut short is continued, not started over', async () => {
    h.sync.mockImplementation((id: string) => {
      if (id === 'project:6') throw new Error('tab closed');
    });
    h.synced.set('project:7', false);
    await keep(); // only 5 was kept
    h.sync.mockReset();
    h.synced.clear();
    expect(await keep('9', NOW + 60_000)).toEqual({ kept: 3, total: 3 });
    expect(h.sync.mock.calls.map((c) => c[0])).toEqual(['project:6', 'project:7']);
  });

  it('with the Space switched off it still keeps the bundles', async () => {
    h.on = false;
    expect((await keep()).kept).toBe(3);
    expect(h.bundle).toHaveBeenCalledTimes(3);
    expect(h.sync).not.toHaveBeenCalled();
  });

  it('an unreadable list keeps nothing and is not stamped', async () => {
    h.ids = null;
    expect((await keep()).skipped).toBe('no-list');
    h.ids = ['5'];
    expect((await keep()).kept).toBe(1);
  });
});
