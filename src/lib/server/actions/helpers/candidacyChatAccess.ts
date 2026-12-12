/**
 * Who may write in a candidacy's conversation (an Ask for a mission, an Askm
 * for a resource): the candidate, and the members of the rikma the candidacy
 * is addressed to. The same two groups `forumAccess` lets read an ask's forum
 * — anyone else signed in was able to post there before this rule.
 */

import type { ActionContext, AuthRule, AuthorizationResult } from '../types.js';
import { execFromContext } from '$lib/server/archive/exec.js';

export type CandidacyKind = 'ask' | 'askm';

export interface CandidacyParties {
  candidateId: string | null;
  projectId: string | null;
  /** The acting user's id when they are a member of the rikma, else empty. */
  memberIds: string[];
}

const ID = /^\d+$/;

/** Pure: may `userId` write in a candidacy with these parties? */
export function mayWriteCandidacyChat(userId: unknown, parties: CandidacyParties | null): boolean {
  const me = userId == null ? '' : String(userId);
  if (!me || !parties) return false;
  if (parties.candidateId != null && String(parties.candidateId) === me) return true;
  return parties.memberIds.some((id) => String(id) === me);
}

/**
 * The candidacy, its candidate, and whether `userId` is among its rikma's
 * members — one query, filtered to the acting user so a large rikma's member
 * list is never paged past.
 */
export function candidacyPartiesQuery(kind: CandidacyKind, id: string, userId: string): string {
  if (!ID.test(id) || !ID.test(userId)) throw new Error('Invalid id');
  return `query { ${kind}(id: "${id}") { data { id attributes {
    users_permissions_user { data { id } }
    project { data { id attributes {
      user_1s(filters: { id: { eq: "${userId}" } }) { data { id } }
    } } }
  } } } }`;
}

export function partiesFromResponse(kind: CandidacyKind, res: any): CandidacyParties | null {
  const attrs = res?.data?.[kind]?.data?.attributes;
  if (!attrs) return null;
  const project = attrs.project?.data;
  return {
    candidateId: attrs.users_permissions_user?.data?.id ?? null,
    projectId: project?.id ?? null,
    memberIds: (project?.attributes?.user_1s?.data ?? []).map((u: any) => String(u?.id)),
  };
}

/** The auth rule for an action writing in a candidacy's conversation. */
export function candidacyChatRule(kind: CandidacyKind, idParam = 'askId'): AuthRule {
  const errorMessage = 'Only the candidate and the rikma members can write in this conversation';
  return {
    type: 'custom',
    errorMessage,
    config: {
      checkFunction: async (
        userId: string,
        params: Record<string, any>,
        context: ActionContext,
      ): Promise<AuthorizationResult> => {
        const id = params?.[idParam] == null ? '' : String(params[idParam]);
        const me = userId == null ? '' : String(userId);
        if (!ID.test(id) || !ID.test(me)) return { authorized: false, reason: errorMessage };
        const res = await execFromContext(context)(candidacyPartiesQuery(kind, id, me));
        const parties = partiesFromResponse(kind, res);
        return mayWriteCandidacyChat(me, parties)
          ? { authorized: true }
          : { authorized: false, reason: errorMessage };
      },
    },
  };
}
