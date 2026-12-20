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
