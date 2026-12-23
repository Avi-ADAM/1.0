// Test fixture for spaceShadow.svelte.test.ts: a replica with the shape the
// session reads (state, hydrate, projectFor), reactive like the real one.
import { vi } from 'vitest';

export function fakeReplica(spaceId: string, chainAgorot: bigint) {
  const state = $state({
    status: 'local' as 'idle' | 'hydrating' | 'local' | 'syncing' | 'synced' | 'error',
    eventsById: new Map<string, any>()
  });
  let n = 0;
  return {
    spaceId,
    state,
    hydrate: vi.fn(async () => {}),
    projectFor(_pid: string) {
      return {
        members: new Set(['7']),
        balances: new Map([['7', chainAgorot]]),
        timers: new Map(),
        settings: new Map(),
        ledger: new Map(),
        snapshots: [],
        stageVotes: new Map(),
        events: state.eventsById.size
      } as any;
    },
    addEvent() {
      n++;
      const next = new Map(state.eventsById);
      next.set('e' + n, { id: 'e' + n, action: 'mission.create', subject: { type: 'mission', id: String(n) } });
      state.eventsById = next;
    }
  };
}
