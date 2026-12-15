/**
 * What a timeline listens to: its conversations, the stages of its mission, and
 * whatever is still open for signing. Pure.
 *
 * Not the whole rikma — that would re-read this page on every act of anyone in it.
 */
import { decisionScope, scope, scopeList, type DecisionKind } from '$lib/realtime/scopes';
import type { VoteKind } from '$lib/notices/links';
import type { SubjectTimeline } from './types';

/** The vote page and the live channel name an hours claim differently. */
const DECISION_OF: Partial<Record<VoteKind, DecisionKind>> = {
  pendm: 'pendm',
  ask: 'ask',
  fini: 'finiapruval',
  decision: 'decision'
};

export function timelinePatterns({ cards, forums }: Pick<SubjectTimeline, 'cards' | 'forums'>): string[] {
  return scopeList([
    ...Object.keys(forums).map((id) => scope('forum', id)),
    ...cards.map(({ subject }) =>
      subject.kind === 'mission' || subject.kind === 'openMission' ? scope('mission', subject.id) : null
    ),
    ...cards.map(({ open, subject }) => {
      const kind = open && DECISION_OF[open.voteKind];
      return kind ? decisionScope(kind, subject.id) : null;
    })
  ]);
}
