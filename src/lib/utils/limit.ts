/**
 * At most `max` of the tasks handed to it run at once; the rest wait their
 * turn, first come first served. A failed task frees its place like any other.
 */
export function createLimiter(max: number) {
  let running = 0;
  const waiting: (() => void)[] = [];

  return async function run<T>(task: () => Promise<T>): Promise<T> {
    if (running >= max) await new Promise<void>((resolve) => waiting.push(resolve));
    else running += 1;
    try {
      return await task();
    } finally {
      // Hand the place straight to the next in line, so nobody slips in between.
      const next = waiting.shift();
      if (next) next();
      else running -= 1;
    }
  };
}

/**
 * The small reads each card makes for itself (what a rikma is worth, the past
 * months of an offer). The heart mounts every card of the deck at once: over
 * thirty of these ran beside its main load, and slowed it past the server's
 * limit. Two at a time — the card in front is the first in line.
 */
export const cardRead = createLimiter(2);
