/**
 * The safety net under "silence is consent" (PLAN_CONVERSION_FUNNEL C1.4).
 *
 * A vote whose clock should have decided it more than a day ago, and is still
 * open, is the one failure nobody sees: the member reads "waiting", the rikma
 * assumes the clock will do its work, and the item sits there for months (the
 * wish proposal of 2026-10-05 that the 2026-12-06 review found). `clockStalled`
 * decides what counts; this writes one line per stuck item to the server log,
 * which Axiom collects — `vps-docker` for the digest run and the MCP tool,
 * `vercel` for the hub page:
 *
 *   ['vps-docker'] | where coalesce(message, msg) contains "[silence-clock] stalled"
 *
 * The same item reaches the log from every member who reads it, so each one is
 * written at most once per `RELOG_MS` per server process. Never throws: a
 * logger must not break the read it watches.
 */

export const STALLED_TAG = '[silence-clock] stalled';
export const RELOG_MS = 6 * 60 * 60 * 1000;

/** What the log line needs — a `Notice` has all of it. */
export interface StalledCandidate {
  subject: string;
  kind: string;
  where: { kind: string; id: string } | null;
  deadline: string | null;
  stalled?: boolean;
}

const lastLogged = new Map<string, number>();

/** Tests only: forget what was logged. */
export function resetStalledLog(): void {
  lastLogged.clear();
}

/**
 * Logs every `stalled` item not logged in the last `RELOG_MS`, as one line
 * each: the tag, then JSON (subject, kind, where, deadline, hours late,
 * source). Returns how many it wrote.
 */
export function reportStalledClocks(
  list: StalledCandidate[] | null | undefined,
  source: string,
  now: number = Date.now(),
  log: (line: string) => void = (line) => console.warn(line)
): number {
  let written = 0;
  try {
    for (const n of list ?? []) {
      if (!n?.stalled || !n.subject) continue;
      const seen = lastLogged.get(n.subject);
      if (seen != null && now - seen < RELOG_MS) continue;
      lastLogged.set(n.subject, now);
      const t = n.deadline ? Date.parse(n.deadline) : NaN;
      log(
        `${STALLED_TAG} ${JSON.stringify({
          subject: n.subject,
          kind: n.kind,
          where: n.where ? `${n.where.kind}:${n.where.id}` : null,
          deadline: n.deadline,
          hoursLate: Number.isFinite(t) ? Math.round((now - t) / 3_600_000) : null,
          source
        })}`
      );
      written++;
    }
    // Keep the memory bounded on a long-lived process.
    if (lastLogged.size > 5000) {
      for (const [key, at] of lastLogged) if (now - at >= RELOG_MS) lastLogged.delete(key);
    }
  } catch {
    // never let the safety net fail the read
  }
  return written;
}
