/**
 * One answer for everyone who asks the same public question.
 *
 * The public directories (/demand, /project, /availableMission, /gift, …), the
 * sitemap and the agents' catalog search read whole collections through the
 * service token, with no variables: every guest and every crawler gets the same
 * list. Each of them used to be a new read, seconds of Strapi's time apiece,
 * and a crawler opening ten pages at once made ten of the same one — while
 * members' own pages waited behind them.
 *
 * Only what is the same for every reader may be here: a service read of a qid
 * named in PUBLIC_READS, with no variables. A member's own read (their JWT) is
 * never kept and never answered from here, so whoever just published something
 * sees it at once.
 *
 * Lives in the memory of one API instance; a restart starts empty.
 */

/** Public lists: the same rows for every guest. Adding one with variables does nothing. */
export const PUBLIC_READS: ReadonlySet<string> = new Set([
  '220mapJoinableRatsons',
  'guestOpenWishes',
  '221mapOpenMissions',
  '222mapOpenMashaabims',
  '223mapMaagadim',
  '269mapProducts',
  '281discoverProjects',
  '282discoverProducts',
  '283discoverMissions',
  '284discoverResources',
  '305loveCountryAgreement'
]);

/** How long an answer is given out without asking again. */
export const FRESH_MS = 60_000;
/** An answer with errors in it (one relation refused, one layer that timed out). */
export const PARTIAL_FRESH_MS = 15_000;
/** How long an older answer may still stand in for one that is slow or failed. */
export const KEEP_MS = 10 * 60_000;
/** How long a reader waits for a new answer when an older one is at hand. */
export const PATIENCE_MS = 1_500;

type Reply = { data?: unknown; errors?: unknown[] } | null | undefined;
interface Entry {
  reply: Reply;
  at: number;
  freshUntil: number;
}

const kept = new Map<string, Entry>();
const asking = new Map<string, Promise<Reply>>();

export function clearPublicReads(): void {
  kept.clear();
  asking.clear();
}

export function isPublicRead(read: { queId?: string | null; isSer: boolean; variables?: Record<string, unknown> | null }): boolean {
  if (!read.isSer || !read.queId || !PUBLIC_READS.has(read.queId)) return false;
  return Object.values(read.variables ?? {}).every((v) => v === undefined || v === null);
}

/** Ask once, however many are waiting, and keep the answer when it is one. */
function ask(queId: string, load: () => Promise<Reply>): Promise<Reply> {
  const running = asking.get(queId);
  if (running) return running;
  const p = (async () => {
    const reply = await load();
    if (reply?.data) {
      const now = Date.now();
      const fresh = reply.errors?.length ? PARTIAL_FRESH_MS : FRESH_MS;
      kept.set(queId, { reply, at: now, freshUntil: now + fresh });
    }
    return reply;
  })().finally(() => {
    if (asking.get(queId) === p) asking.delete(queId);
  });
  asking.set(queId, p);
  return p;
}

/**
 * The answer to a public read: the kept one while it is fresh; otherwise a new
 * one, or the older one when the new is slow, failed or empty. Throws only when
 * there is nothing to stand in.
 */
export async function readPublic(queId: string, load: () => Promise<Reply>): Promise<Reply> {
  const now = Date.now();
  const have = kept.get(queId);
  if (have && now < have.freshUntil) return have.reply;

  const next = ask(queId, load);
  if (!have || now - have.at > KEEP_MS) return next;

  let timer: ReturnType<typeof setTimeout> | undefined;
  const patience = new Promise<Reply>((resolve) => {
    timer = setTimeout(() => resolve(have.reply), PATIENCE_MS);
  });
  try {
    const reply = await Promise.race([next, patience]);
    return reply?.data ? reply : have.reply;
  } catch {
    return have.reply;
  } finally {
    clearTimeout(timer);
    // Past the patience no one awaits this one; its failure is already logged by the caller.
    next.catch(() => {});
  }
}
