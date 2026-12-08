/**
 * Who on this tab is sitting in a rikma's P2P room. The library pilot
 * (`pilot.svelte.ts`) and the rikma bundle room (G3,
 * `$lib/offline/bundle/bundleRoom.svelte.ts`) share one socket room per
 * rikma; `p2p:leave` takes the whole socket out, so only the last holder
 * may send it.
 */

const holders = new Map<string, number>();

export function holdRoom(projectId: string): void {
  holders.set(projectId, (holders.get(projectId) ?? 0) + 1);
}

/** Returns true when this was the last holder — the caller may leave the room. */
export function releaseRoom(projectId: string): boolean {
  const n = (holders.get(projectId) ?? 0) - 1;
  if (n <= 0) {
    holders.delete(projectId);
    return true;
  }
  holders.set(projectId, n);
  return false;
}

export function __resetRoomsForTests(): void {
  holders.clear();
}
