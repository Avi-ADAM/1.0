/**
 * Which "your allotted hours are running out" warning a running timer is at.
 *
 * The clock ticks in milliseconds, so a warning is a line that was crossed,
 * never a value that was hit: comparing with `==` skips past it.
 */
export type NearEndStage = '10pct' | '5pct' | '5min' | '1min';

const MINUTE = 60_000;

/** The closest line already crossed, or null before the first and after the end. */
export function nearEndStage(elapsedMs: number, totalMs: number): NearEndStage | null {
  const left = totalMs - elapsedMs;
  if (!(totalMs > 0) || !(left > 0)) return null;
  const lines: [NearEndStage, number][] = [
    ['10pct', totalMs * 0.1],
    ['5pct', totalMs * 0.05],
    ['5min', 5 * MINUTE],
    ['1min', MINUTE]
  ];
  const crossed = lines.filter(([, at]) => at < totalMs && left <= at);
  if (crossed.length === 0) return null;
  return crossed.reduce((a, b) => (b[1] < a[1] ? b : a))[0];
}
