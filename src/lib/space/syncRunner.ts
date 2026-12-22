/**
 * One sync round at a time, without losing news that arrives during one.
 *
 * `run` joins the round in flight. That is enough for "make sure we synced", but
 * not for "something new is on the relay": the round in flight may have pulled
 * before it got there, and the next poll is minutes away. `runFresh` promises a
 * round that starts after the call; any number of calls share one.
 */
export function createSyncRunner(round: () => Promise<boolean>) {
  let current: Promise<boolean> | null = null;
  let queued: Promise<boolean> | null = null;

  function run(): Promise<boolean> {
    current ??= round().finally(() => { current = null; });
    return current;
  }

  function runFresh(): Promise<boolean> {
    if (!current) return run();
    const next = () => { queued = null; return run(); };
    queued ??= current.then(next, next);
    return queued;
  }

  return { run, runFresh };
}

/**
 * Where to pull from. The saved position is good only while the events it
 * stands on are here: sign-out clears a device's chains, and a round in flight
 * at that moment saves its position after the events are gone. Fewer events
 * than it stood on means a hole, so pull everything; ids dedupe the rest.
 */
export function resumeSeq(cursor: { seq: number; held?: number } | undefined, held: number): number {
  if (!cursor) return 0;
  return held < (cursor.held ?? 0) ? 0 : cursor.seq;
}
