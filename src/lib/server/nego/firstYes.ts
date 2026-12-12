/**
 * Tell a candidate their application got its first yes (notifications/firstYesNotice.ts).
 *
 * The vote paths call `voteAndOpenClock` instead of `ensureCandidacyTimegrama`
 * after recording a member's yes: it opens the clock as before, and when this
 * very call opened it — the round's first engagement — and silence alone will
 * now approve the round, the candidate is told. Never throws: the vote is
 * already written, and a notice that failed must not undo it.
 */

import { ensureCandidacyClock, type EnsureTimegramaOpts, type CandidacyClock } from './timegrama.js';
import { candidacyFirstYes, type FirstYesKind } from '$lib/server/notifications/firstYesNotice';
import { tellMatured, type MaturedNotifier } from '$lib/server/notifications/matured';

type StrapiExecutor = {
  execute: (
    queryId: string,
    variables: Record<string, unknown>,
    userJwt?: string,
    fetchFn?: typeof globalThis.fetch
  ) => Promise<any>;
};

type Ctx = { jwt?: string; fetch?: typeof globalThis.fetch; userId?: string | number };

type Id = string | number | null | undefined;

export interface FirstYesFacts {
  /** Who cast the yes — never told about their own vote. */
  voterId: Id;
  /** Silence alone will approve the standing round (`gate.approvable`). */
  approvable: boolean;
  /** Every member already said yes — the acceptance itself is the news, not this. */
  allMembersYes?: boolean;
  /** An assigned offer: the assignee's silence is not consent, so no "approved automatically". */
  assignedOffer?: boolean;
}

/** Should this yes be announced to the candidate? Pure. */
export function shouldAnnounceFirstYes(
  clock: Pick<CandidacyClock, 'created'>,
  facts: FirstYesFacts,
  candidateId: Id
): boolean {
  if (!clock.created) return false;
  if (!facts.approvable || facts.allMembersYes || facts.assignedOffer) return false;
  if (candidateId == null || String(candidateId) === '') return false;
  if (facts.voterId != null && String(facts.voterId) === String(candidateId)) return false;
  return true;
}

/**
 * Read who the candidate is and what they applied for — on the service token:
 * the voter's own token need not see the candidate's profile.
 */
async function candidacyFacts(strapi: StrapiExecutor, side: 'ask' | 'askm', id: string, fetchFn?: typeof globalThis.fetch) {
  const qid = side === 'ask' ? 'askForWithdrawal' : 'askmForWithdrawal';
  const res = await strapi.execute(qid, { id }, undefined, fetchFn).catch(() => null);
  const a = (side === 'ask' ? res?.data?.ask : res?.data?.askm)?.data?.attributes;
  if (!a || a.archived === true) return null;
  const om = side === 'ask' ? a.open_mission?.data?.attributes : a.open_mashaabim?.data?.attributes;
  return {
    candidateId: a.users_permissions_user?.data?.id ?? null,
    name: om?.name ?? null,
    projectName: a.project?.data?.attributes?.projectName ?? null,
    assignedOffer: side === 'ask' && om?.isRishon === true
  };
}

/**
 * Open (or keep) the candidacy clock after a member's yes, and tell the
 * candidate when this yes is the one that started it.
 */
export async function voteAndOpenClock(
  strapi: StrapiExecutor,
  context: Ctx,
  opts: EnsureTimegramaOpts,
  facts: FirstYesFacts,
  notifier?: MaturedNotifier
): Promise<CandidacyClock> {
  const clock = await ensureCandidacyClock(strapi, context, opts);
  if (!clock.created || !facts.approvable || facts.allMembersYes || facts.assignedOffer) return clock;
  try {
    const c = await candidacyFacts(strapi, opts.side, String(opts.id), context.fetch);
    if (!c || !shouldAnnounceFirstYes(clock, { ...facts, assignedOffer: facts.assignedOffer || c.assignedOffer }, c.candidateId)) {
      return clock;
    }
    await tellMatured(
      candidacyFirstYes({
        kind: opts.side,
        candidateId: c.candidateId,
        name: c.name,
        projectName: c.projectName,
        deadline: clock.deadline,
        url: '/lev'
      }),
      context.fetch,
      notifier
    );
  } catch (e) {
    console.warn('[firstYes] candidate notice failed (non-fatal):', e);
  }
  return clock;
}

/** The same notice for a purchase or service request, whose clock lives elsewhere. */
export async function announceRequestFirstYes(
  p: {
    kind: Extract<FirstYesKind, 'product' | 'askwant'>;
    customerId: Id;
    voterId: Id;
    name?: string | null;
    projectName?: string | null;
    deadline: string | null;
    url: string;
  },
  fetchFn: typeof globalThis.fetch | undefined,
  notifier?: MaturedNotifier
): Promise<void> {
  if (p.customerId == null || String(p.customerId) === '') return;
  if (p.voterId != null && String(p.voterId) === String(p.customerId)) return;
  try {
    await tellMatured(
      candidacyFirstYes({
        kind: p.kind,
        candidateId: p.customerId,
        name: p.name,
        projectName: p.projectName,
        deadline: p.deadline,
        url: p.url
      }),
      fetchFn,
      notifier
    );
  } catch (e) {
    console.warn('[firstYes] customer notice failed (non-fatal):', e);
  }
}
