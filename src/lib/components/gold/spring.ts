/** What moves the gold: a value, and how fast it is going. */
export type Spring = { v: number; d: number };

export const spring = (v = 0): Spring => ({ v, d: 0 });

/**
 * Moves a spring towards `to`; true while it is still on its way. `still` — a
 * member who asked for less motion — puts it there at once.
 */
export function step(s: Spring, to: number, dt: number, still: boolean, k = 120, c = 15): boolean {
  if (still) {
    s.v = to;
    s.d = 0;
    return false;
  }
  s.d += ((to - s.v) * k - s.d * c) * dt;
  s.v += s.d * dt;
  if (Math.abs(to - s.v) < 0.0008 && Math.abs(s.d) < 0.004) {
    s.v = to;
    s.d = 0;
    return false;
  }
  return true;
}

/** Lub-dub: two soft bumps, both in the first second. `s` is seconds into the beat. */
export const pulse = (s: number) =>
  Math.exp(-(((s - 0.16) / 0.09) ** 2)) + 0.6 * Math.exp(-(((s - 0.46) / 0.12) ** 2));

export const BEAT_EVERY = 5200;
export const BEAT_MS = 1150;
