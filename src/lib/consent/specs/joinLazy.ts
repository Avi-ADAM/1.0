// F3 batch 4 (PLAN_S2_SUPPORTED_SERVER), option B — the joiner signs their
// own project.join, lazily.
//
// finalizeJoinAcceptance runs at the member who APPROVES, while the
// project.join reducer adds `ev.actor` to the rikma: signed there, it would
// add the approver. Rather than change the format (a `predicate.member`, plus
// a dedupe key that would fold every join one member approved into one), the
// new member's own client signs the join the first time they open the rikma
// and the chain does not count them yet. No format change: the action, its
// reducer and its vectors stay exactly as they are.
//
// Signed only when all of these hold:
//   - the server says they are a member now (the moach layout's memberIds —
//     a non-member gets a 403 there and never reaches this);
//   - the genesis has matured — before it, the genesis itself imports every
//     member from Strapi, so a join would be redundant at best;
//   - the chain does not count them;
//   - they never signed a project.join in this rikma. A member who left and
//     came back cannot rejoin this way: the dedupe key
//     (actor|project:<id>|project.join|0) would fold the new join into the old
//     one. That case needs the format change of option A and is left open.
//
// The policy wants a QuorumProof on project.join; in 'available' mode its
// absence is a warning, as for mission.approve (policy.ts).

import type { ConsentSpec } from '$lib/server/actions/types';
import type { LazySignJob } from './splitLazy';

export const projectJoinConsentSpec: ConsentSpec = {
  action: 'project.join',
  subjectType: 'project',
  subjectIdParam: 'projectId',
  requireConsensus: false,
  predicateFromParams: () => ({})
};

type ChainEvent = { action: string; actor: string; subject: { type: string; id: string } };

export type LazyJoinInput = {
  projectId: string;
  myId: string | null;
  /** the rikma's members as the server holds them now */
  memberIds: readonly string[];
  /** the chain's members (projection.members) */
  chainMembers: ReadonlySet<string>;
  genesisMatured: boolean;
  events: Iterable<ChainEvent>;
};

export function planLazyJoin(input: LazyJoinInput): LazySignJob | null {
  const { projectId, myId, memberIds, chainMembers, genesisMatured, events } = input;
  if (!myId || !projectId || !genesisMatured) return null;
  if (!memberIds.includes(myId) || chainMembers.has(myId)) return null;
  for (const e of events) {
    if (e.action === 'project.join' && e.actor === myId && e.subject.type === 'project' && e.subject.id === projectId) {
      return null;
    }
  }
  return { spec: projectJoinConsentSpec, params: { projectId } };
}
