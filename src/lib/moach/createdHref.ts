/**
 * Where a member lands inside the moach right after creating a mission or a
 * resource: on the card of the very thing they created, so the next step (start
 * the timer, share, vote) is in front of them.
 *
 * What was created depends on the rikma, not on the form: one publish button
 * yields a running mission, an open one, or a proposal the rikma votes on. The
 * server reports which; this only turns that report into a page. Pure + tested.
 */
import { cyclesHref, missionHref, voteHref } from '$lib/notices/links';

type Id = string | number;

/** The part of `createMission`'s result this reads. */
export interface CreatedMission {
  createdEntityType?: string | null;
  createdEntityId?: Id | null;
  /** The candidacy opened for a named member; its open mission is archived, so it is on no board. */
  askId?: Id | null;
}

/** The part of `createResource`'s result this reads. */
export interface CreatedResource {
  id?: Id | null;
  createdKind?: string | null;
  /** The offer opened for a named member (its open resource is archived). */
  askmId?: Id | null;
  /** A recurring resource the solo creator provides: its monthly engine. */
  mashabetahalichId?: Id | null;
  /** The solo creator provides it themselves, so it is not looking for anyone. */
  selfProvided?: boolean;
}

/** The anchor of one card on the "open for partners" board. */
export function openCardId(kind: 'mission' | 'resource', id: Id): string {
  return `open-${kind}-${id}`;
}

function openBoardHref(projectId: Id, kind: 'mission' | 'resource', id: Id): string {
  return `/moach/${projectId}/open#${openCardId(kind, id)}`;
}

/** The created mission's card, or null when the result does not say what it is. */
export function createdMissionHref(projectId: Id, md: CreatedMission | null | undefined): string | null {
  const id = md?.createdEntityId;
  if (!id) return null;
  switch (md?.createdEntityType) {
    case 'mesimabetahalich':
      return missionHref(projectId, id);
    case 'pendm':
      return voteHref(projectId, 'pendm', id);
    case 'openMission':
      return md.askId ? voteHref(projectId, 'ask', md.askId) : openBoardHref(projectId, 'mission', id);
    default:
      return null;
  }
}

/** The created resource's card, or null when the result does not say what it is. */
export function createdResourceHref(projectId: Id, r: CreatedResource | null | undefined): string | null {
  const id = r?.id;
  if (!id) return null;
  if (r.createdKind === 'Pmash') return voteHref(projectId, 'pmash', id);
  if (r.createdKind !== 'OpenMashaabim') return null;
  if (r.askmId) return voteHref(projectId, 'askm', r.askmId);
  if (r.mashabetahalichId) return cyclesHref(projectId, r.mashabetahalichId);
  if (r.selfProvided) return `/moach/${projectId}/processes/mash-${id}`;
  return openBoardHref(projectId, 'resource', id);
}
