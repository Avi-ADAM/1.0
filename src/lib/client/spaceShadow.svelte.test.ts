import { describe, it, expect, vi, beforeEach } from 'vitest';
import { flushSync } from 'svelte';

/**
 * F1 (PLAN_S2_SUPPORTED_SERVER): the rikma's Space session lives in one module
 * that the moach layout starts, so every page of the rikma syncs. Off for a
 * rikma ⇒ no replica and no request; on ⇒ one session per rikma per tab, the
 * comparison against Strapi re-read as the log grows, one telemetry line per
 * distinct snapshot.
 */

const h = vi.hoisted(() => ({
  enabled: true,
  stop: vi.fn(),
  startAutoSync: vi.fn(),
  openSpace: vi.fn(),
  replicas: new Map<string, any>(),
  exportCalls: 0,
  balance: 10, // shekels in Strapi's export
  report: vi.fn(),
  signSettings: vi.fn(async () => 0),
  signSplits: vi.fn(async () => 0),
  signApprovals: vi.fn(async () => 0),
  signSettled: vi.fn(async () => 0),
  signReported: vi.fn(async () => 0),
  signSilent: vi.fn(async () => 0),
  ledger: vi.fn(async (..._a: any[]): Promise<any> => null),
  genesisMatured: false,
  signJoin: vi.fn(async (_spec: any, _params: any) => ({ ok: true })),
  restimeMs: null as number | null,
  genesisClock: [] as any[],
  outcome: 'done' as string,
  found: vi.fn()
}));

vi.mock('$app/env', () => ({ browser: true }));
vi.mock('$lib/space/spaceStore.svelte', () => ({
  spaceSyncEnabled: () => h.enabled,
  openSpace: (id: string) => {
    h.openSpace(id);
    return h.replicas.get(id);
  },
  startAutoSync: (r: unknown) => {
    h.startAutoSync(r);
    return h.stop;
  }
}));
vi.mock('$lib/space/genesis', () => ({
  fetchGenesisExport: async () => {
    h.exportCalls++;
    return { ok: true, members: [{ id: 7, hervachti: h.balance }], restimeMs: h.restimeMs };
  },
  genesisStatus: (_p: unknown, clock: any) => {
    h.genesisClock.push(clock);
    return h.genesisMatured ? { matured: true } : null;
  }
}));
vi.mock('./founding', () => ({
  foundRikma: async (_replica: unknown, pid: string, uid: string) => {
    h.found(pid, uid);
    return h.outcome;
  }
}));
vi.mock('./shadowSign', () => ({ shadowSignFromCookie: h.signJoin }));
vi.mock('./shadowTelemetry', () => ({ sendShadowReport: h.report }));
vi.mock('./settingsLazySign', () => ({ signMaturedSettings: h.signSettings }));
vi.mock('./splitsLazySign', () => ({
  signMaturedSplits: h.signSplits,
  signMaturedApprovals: h.signApprovals,
  signReportedHours: h.signReported,
  signSilentValue: h.signSilent
}));
vi.mock('./ledgerLazySign', () => ({ bringLedger: h.ledger }));
vi.mock('./settleLazySign', () => ({ signSettledSplits: h.signSettled }));

const { fakeReplica } = await import('./spaceShadow.fixture.svelte');
const { acquireSpaceShadow, spaceShadowFor, _resetSpaceShadows } = await import('./spaceShadow.svelte');

const fetchMock = vi.fn(async () => ({ ok: false, json: async () => ({}) }));
vi.stubGlobal('fetch', fetchMock);

async function settle() {
  flushSync();
  for (let i = 0; i < 5; i++) await Promise.resolve();
  await new Promise((r) => setTimeout(r, 0));
  flushSync();
}

beforeEach(() => {
  _resetSpaceShadows();
  h.enabled = true;
  h.balance = 10;
  h.genesisMatured = false;
  h.restimeMs = null;
  h.genesisClock = [];
  h.outcome = 'done';
  h.exportCalls = 0;
  h.replicas.clear();
  h.replicas.set('project:5', fakeReplica('project:5', 1000n));
  for (const f of [h.stop, h.startAutoSync, h.openSpace, h.report, h.signSettings, h.signSplits, h.signApprovals, h.signSettled, h.signReported, h.signSilent, h.ledger, h.signJoin, h.found, fetchMock]) f.mockClear();
});

describe('acquireSpaceShadow', () => {
  it('switched off: no replica, no request', async () => {
    h.enabled = false;
    expect(acquireSpaceShadow('5')).toBeNull();
    await settle();
    expect(h.openSpace).not.toHaveBeenCalled();
    expect(h.startAutoSync).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(h.exportCalls).toBe(0);
    expect(spaceShadowFor('5')).toBeNull();
  });

  it('starts one session per rikma, shared, stopped by the last release', async () => {
    const a = acquireSpaceShadow('5')!;
    const b = acquireSpaceShadow(5)!;
    await settle();
    expect(a.session).toBe(b.session);
    expect(h.openSpace).toHaveBeenCalledTimes(1);
    expect(h.startAutoSync).toHaveBeenCalledTimes(1);
    expect(a.session.replica.hydrate).toHaveBeenCalledTimes(1);
    expect(spaceShadowFor('5')).toBe(a.session);

    a.release();
    a.release(); // idempotent
    expect(h.stop).not.toHaveBeenCalled();
    b.release();
    expect(h.stop).toHaveBeenCalledTimes(1);
    expect(spaceShadowFor('5')).toBeNull();
  });

  it('compares only once synced, and reports each snapshot once', async () => {
    const { session } = acquireSpaceShadow('5')!;
    const r = session.replica as unknown as ReturnType<typeof fakeReplica>;
    r.addEvent();
    await settle();
    expect(h.exportCalls).toBe(0); // 'local' — a half-pulled log is not compared
    expect(h.report).not.toHaveBeenCalled();

    r.state.status = 'synced';
    await settle();
    expect(h.exportCalls).toBe(1);
    expect(h.signSettings).toHaveBeenCalledWith('5', expect.anything());
    expect(h.signSplits).toHaveBeenCalledWith('5', expect.anything());
    expect(h.signApprovals).toHaveBeenCalledWith('5', expect.anything());
    expect(session.comparison.status).toBe('signed');
    expect(h.report).toHaveBeenCalledTimes(1);
    expect(h.report.mock.calls[0][0]).toMatchObject({ v: 1, pid: '5', events: 1, compared: 1, mismatches: [] });

    // Nothing changed: no second read, no second line.
    await settle();
    expect(h.exportCalls).toBe(1);
    expect(h.report).toHaveBeenCalledTimes(1);

    // The log grows and Strapi now disagrees: re-read, report the mismatch.
    h.balance = 11;
    r.addEvent();
    await settle();
    expect(h.exportCalls).toBe(2);
    expect(session.comparison.status).toBe('unverified');
    expect(h.report).toHaveBeenCalledTimes(2);
    expect(h.report.mock.calls[1][0]).toMatchObject({
      events: 2,
      mismatches: [{ kind: 'balance', member: '7', chain: '1000', strapi: '1100' }]
    });
  });

  it('an unread log is not a difference: the gap shows only once Strapi was read for it', async () => {
    const { session } = acquireSpaceShadow('5')!;
    const r = session.replica as unknown as ReturnType<typeof fakeReplica>;
    r.addEvent();
    r.state.status = 'synced';
    await settle();
    expect(session.comparisonIsCurrent).toBe(true);

    // Offline: a signature lands in the local log, Strapi cannot be asked.
    r.state.status = 'error';
    r.addEvent();
    await settle();
    expect(session.comparisonIsCurrent).toBe(false);
    expect(h.report).toHaveBeenCalledTimes(1);

    r.state.status = 'synced';
    await settle();
    expect(session.comparisonIsCurrent).toBe(true);
  });

  it('compares the value ledger only when nothing was left to sign, and reports no sum', async () => {
    const { session } = acquireSpaceShadow('5')!;
    const r = session.replica as unknown as ReturnType<typeof fakeReplica>;
    const rows = [{ account: 'value/user:7', source: 'rikmash:1', amount: '900' }];
    r.projectFor = (() => {
      const base = r.projectFor;
      return (pid: string) => ({ ...base(pid), ledger: new Map([['value/user:7', new Map([['rikmash:1', 500n]])]]) });
    })();
    h.ledger.mockResolvedValueOnce({ rows, signed: 1 });
    r.addEvent();
    r.state.status = 'synced';
    await settle();
    expect(h.ledger).toHaveBeenCalledTimes(1);
    expect(session.comparison.mismatches).toEqual([]); // just signed: the gap is lag

    h.ledger.mockResolvedValueOnce({ rows, signed: 0 });
    r.addEvent();
    await settle();
    expect(session.comparison.mismatches).toEqual([{ kind: 'value', member: '7', chain: '500', strapi: '900' }]);
    expect(h.report.mock.calls.at(-1)![0].mismatches).toEqual([{ kind: 'value', member: '7', chain: '0', strapi: '1' }]);
  });

  it('signs the split money only when the balances disagree, once per log size', async () => {
    const { session } = acquireSpaceShadow('5')!;
    const r = session.replica as unknown as ReturnType<typeof fakeReplica>;
    r.addEvent();
    r.state.status = 'synced';
    await settle();
    expect(h.signSettled).not.toHaveBeenCalled();

    h.balance = 11;
    r.addEvent();
    await settle();
    await settle();
    expect(h.signSettled).toHaveBeenCalledTimes(1);
    expect(h.signSettled).toHaveBeenCalledWith('5', expect.any(Function));
  });

  it('never reports Strapi numbers read for an older log', async () => {
    const { session } = acquireSpaceShadow('5')!;
    const r = session.replica as unknown as ReturnType<typeof fakeReplica>;
    r.addEvent();
    r.state.status = 'synced';
    flushSync();
    // The read for 1 event is in flight; the log grows before it lands.
    r.addEvent();
    flushSync();
    await settle();
    for (const [rep] of h.report.mock.calls) expect(rep.events).toBe(session.strapiForEvents);
    expect(session.strapiForEvents).toBe(2);
  });

  it("signs the member's own project.join once the genesis matured, if the chain does not count them", async () => {
    document.cookie = 'id=9';
    const { session } = acquireSpaceShadow('5', { memberIds: () => ['7', '9'] })!;
    const r = session.replica as unknown as ReturnType<typeof fakeReplica>;
    r.addEvent();
    r.state.status = 'synced';
    await settle();
    expect(h.signJoin).not.toHaveBeenCalled(); // no genesis yet: it will import them

    h.genesisMatured = true;
    r.addEvent();
    await settle();
    expect(h.signJoin).toHaveBeenCalledTimes(1);
    expect(h.signJoin.mock.calls[0][0]).toMatchObject({ action: 'project.join' });
    expect(h.signJoin.mock.calls[0][1]).toEqual({ projectId: '5' });

    r.addEvent();
    await settle();
    expect(h.signJoin).toHaveBeenCalledTimes(1); // once per session
  });

  it('founds the chain once synced; a failed try goes again, a settled one does not', async () => {
    document.cookie = 'id=7';
    h.outcome = 'not-now';
    const { session } = acquireSpaceShadow('5')!;
    const r = session.replica as unknown as ReturnType<typeof fakeReplica>;
    await settle();
    expect(h.found).not.toHaveBeenCalled(); // a half-pulled log only looks unfounded

    r.state.status = 'synced';
    await settle();
    expect(h.found).toHaveBeenCalledTimes(1);
    expect(h.found).toHaveBeenCalledWith('5', '7');

    h.outcome = 'proposed';
    r.addEvent();
    await settle();
    expect(h.found).toHaveBeenCalledTimes(2);

    r.addEvent();
    await settle();
    expect(h.found).toHaveBeenCalledTimes(2);
  });

  it("reads the rikma's restime for the founding clock", async () => {
    h.restimeMs = 5000;
    const { session } = acquireSpaceShadow('5')!;
    const r = session.replica as unknown as ReturnType<typeof fakeReplica>;
    r.addEvent();
    r.state.status = 'synced';
    await settle();
    expect(session.restimeMs).toBe(5000);
    void session.genesis;
    expect(h.genesisClock.at(-1)).toEqual({ restimeMs: 5000 });
  });

  it('never signs a join for someone the server does not list', async () => {
    document.cookie = 'id=9';
    h.genesisMatured = true;
    const { session } = acquireSpaceShadow('5', { memberIds: () => ['7'] })!;
    const r = session.replica as unknown as ReturnType<typeof fakeReplica>;
    r.addEvent();
    r.state.status = 'synced';
    await settle();
    expect(h.signJoin).not.toHaveBeenCalled();
  });
});
