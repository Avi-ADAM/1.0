/**
 * The acceptance Maap — "this member brings this resource to this rikma" — is
 * created once per resource, giver and open state, never once per caller.
 *
 * On 2026-07-15 rikma 52 got seven open maaps (58, 60–65) for one Sp within
 * 250ms: the timegrama cron of that day fired every due clock at once
 * (`Promise.all` over the queue, each handler un-awaited), several clocks
 * pointed at the same askm, and each one read `archived: false` before any of
 * them had written. Nothing on the write side asked whether the maap already
 * existed. The dispatcher has since been made sequential, but the same race is
 * still open between a member's last yes (finalizeAskmAcceptance) and the
 * silence clock (api/timegrama/askm), between two clocks of one askm whose
 * timers fire together, and on a double-submitted card.
 *
 * So the creation itself is idempotent:
 *  - callers in this process with the same key run one after another
 *    (`withKeyLock`), so the second one sees the first one's row;
 *  - the DB is asked first, so a caller in another process, or a re-run after
 *    a crash, gets the existing open maap back instead of a second one.
 *
 * Same resource = the open resource it answers (`open_mashaabim`). A
 * self-proposal has none, so there the key is the Sp + name, and only maaps
 * this helper marked `isAcceptanceMaap` count — a recurring cycle maap of the
 * same Sp is a different thing and must not be mistaken for it.
 */

export type Run = (qid: string, vars: Record<string, unknown>) => Promise<any>;

export type AcceptanceMaapInput = {
  projectId: string | number;
  spId: string | number;
  /** The open resource this acceptance answers; absent for a self-proposal. */
  openMashaabimId?: string | number | null;
  /** A self-proposal's own pmash: where its agreed terms are ($lib/resources/value). */
  pmashId?: string | number | null;
  name: string;
  publishedAt?: string;
};

export type AcceptanceMaapResult = {
  maapId: string | null;
  /** True when an open acceptance maap already existed and none was created. */
  reused: boolean;
};

const chains = new Map<string, Promise<unknown>>();

/**
 * Run `fn` after every earlier call with the same key has settled. A failure
 * of one call never blocks the next.
 */
export async function withKeyLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = chains.get(key) ?? Promise.resolve();
  const next = prev.catch(() => undefined).then(fn);
  const tail = next.catch(() => undefined);
  chains.set(key, tail);
  try {
    return await next;
  } finally {
    if (chains.get(key) === tail) chains.delete(key);
  }
}

export function acceptanceMaapKey(input: Pick<AcceptanceMaapInput, 'projectId' | 'spId' | 'openMashaabimId' | 'name'>): string {
  const om = input.openMashaabimId != null && String(input.openMashaabimId) !== '' ? String(input.openMashaabimId) : null;
  return om
    ? `acceptance-maap:${input.projectId}:om${om}:sp${input.spId}`
    : `acceptance-maap:${input.projectId}:self:sp${input.spId}:${input.name}`;
}

/** The open acceptance maap for this resource and giver, or null. */
export async function findOpenAcceptanceMaap(run: Run, input: AcceptanceMaapInput): Promise<string | null> {
  const om = input.openMashaabimId != null && String(input.openMashaabimId) !== '' ? String(input.openMashaabimId) : null;
  const res = om
    ? await run('mrFindOpenAcceptanceMaap', {
        pid: String(input.projectId),
        spId: String(input.spId),
        omId: om,
      })
    : await run('mrFindOpenSelfAcceptanceMaap', {
        pid: String(input.projectId),
        spId: String(input.spId),
        name: input.name,
      });
  const id = res?.data?.maaps?.data?.[0]?.id;
  return id != null ? String(id) : null;
}

/**
 * Create the acceptance maap unless an open one for the same resource and
 * giver already exists; return its id either way. A failed lookup throws —
 * creating blind is exactly what made the duplicates.
 */
export async function ensureAcceptanceMaap(run: Run, input: AcceptanceMaapInput): Promise<AcceptanceMaapResult> {
  const hasSp = input.spId != null && String(input.spId) !== '';
  return withKeyLock(acceptanceMaapKey(input), async () => {
    // No giver, nothing to key on: the old behaviour, a plain create.
    const existing = hasSp ? await findOpenAcceptanceMaap(run, input) : null;
    if (existing) {
      console.warn(
        `[acceptanceMaap] open maap ${existing} already answers sp ${input.spId}` +
          `${input.openMashaabimId ? ` / open resource ${input.openMashaabimId}` : ''} in rikma ${input.projectId} — not creating another`
      );
      return { maapId: existing, reused: true };
    }
    const om = input.openMashaabimId != null && String(input.openMashaabimId) !== '' ? String(input.openMashaabimId) : null;
    const created = await run('141createMaap', {
      data: {
        project: String(input.projectId),
        name: input.name,
        ...(hasSp ? { sp: String(input.spId) } : {}),
        publishedAt: input.publishedAt ?? new Date().toISOString(),
        isAcceptanceMaap: true,
        ...(om ? { open_mashaabim: om } : {}),
        ...(!om && input.pmashId ? { pmash: String(input.pmashId) } : {}),
      },
    });
    const id = created?.data?.createMaap?.data?.id;
    return { maapId: id != null ? String(id) : null, reused: false };
  });
}
