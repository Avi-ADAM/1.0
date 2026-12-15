/**
 * The rikma timeline (docs/inprogress/PLAN_RIKMA_TIMELINE_CHAT.md): what happened
 * to a subject, as cards between the messages of its conversation.
 *
 * Derived at read time from the entities themselves — there is no event log, so
 * a card never claims more than the stored data shows (§2.2 of the plan).
 */
import type { VoteKind } from '$lib/notices/links';

export type SubjectRefKind = 'pendm' | 'openMission' | 'ask' | 'mission' | 'act' | 'fini' | 'decision' | 'forum';

export interface SubjectRef {
  kind: SubjectRefKind;
  id: string;
}

/** Only while something can still be signed. It decides what to show, never what is allowed. */
export interface OpenState {
  voteKind: VoteKind;
  /** The round on the table. */
  round: number;
  signed: string[];
  waitingForMe: boolean;
  /** When the rikma's clock on this round ends, if it is running. */
  deadline: string | null;
}

export const TERM_FIELDS = [
  'mode',
  'name',
  'noofhours',
  'perhour',
  'howMany',
  'sqadualed',
  'dates',
  'descrip',
  'hearotMeyuchadot'
] as const;
export type TermField = (typeof TERM_FIELDS)[number];
export type Terms = Partial<Record<TermField, string | number | null | undefined>>;

/** One changed term between two versions. */
export interface TermDiff {
  field: TermField;
  from: string | number | null;
  to: string | number | null;
}

interface Base {
  /** Stable across reads: dedupe key and tiebreak. */
  key: string;
  /** ISO time the item is ordered by. */
  at: string;
  subject: SubjectRef;
  /** Who did it. Absent when nobody did (silence) or it is not known. */
  actorId?: string;
  open?: OpenState;
}

export type TimelineItem = Base &
  (
    | {
        type: 'message';
        data: {
          text: string;
          /** Who wrote it, for an author the people list does not hold (a former member, a guest). */
          author: { username: string; [nameField: string]: unknown } | null;
          /** The forum a reply goes to; null for the candidacy's inline chat, which is read only here. */
          forumId: string | null;
          source: MessageSource | null;
          pending?: boolean;
        };
      }
    | { type: 'proposal'; data: { name: string; hours: number | null; rate: number | null } }
    | { type: 'round'; data: { of: 'pendm' | 'ask' | 'fini' | 'decision'; round: number; diff: TermDiff[]; why: string | null } }
    | {
        type: 'signatures';
        data: { round: number; signed: string[]; objected: string[]; notes: { userId: string | null; text: string }[] };
      }
    | { type: 'candidacy'; data: { candidateId: string | null; state: CandidacyState; diff: TermDiff[] } }
    | { type: 'published'; data: { name: string; proposed: boolean; approved: ApprovedBy | null } }
    | { type: 'started'; data: { assigneeId: string | null; hours: number | null; rate: number | null } }
    | { type: 'act'; data: { name: string; doers: string[]; done: boolean; confirmed: boolean } }
    | { type: 'timerSession'; data: { hours: number; note: string | null; sessions: number } }
    | {
        type: 'hours';
        data: {
          hours: number | null;
          rate: number | null;
          month: string | null;
          why: string | null;
          state: ClaimState;
          approved: ApprovedBy | null;
        };
      }
    | { type: 'finished'; data: { hours: number | null; rate: number | null; total: number | null } }
    | {
        type: 'change';
        data: {
          decisionKind: 'archiveObject' | 'editObject';
          mode: 'archive' | 'keep';
          why: string | null;
          endsMembership: boolean;
          memberId: string | null;
          diff: TermDiff[];
          closed: boolean;
        };
      }
  );

export type CardType = TimelineItem['type'];
export type ItemOf<T extends CardType> = Extract<TimelineItem, { type: T }>;
export type MessageItem = ItemOf<'message'>;

/** How a version became final, when the data says so; null = no more is known than that it did. */
export type ApprovedBy = 'votes' | 'clock';
export type CandidacyState = 'open' | 'accepted' | 'lapsed' | 'closed';
export type ClaimState = 'open' | 'approved' | 'closed';

/** Where in the subject a message was written. */
export interface MessageSource {
  kind: 'proposal' | 'candidacy' | 'mission' | 'act' | 'hours' | 'change';
  /** The candidate, for a candidacy — their conversation is open to them too. */
  userId?: string | null;
  /** The act's name. */
  name?: string | null;
}

/** A run of closed cards with no message between them, shown as one line. */
export interface TimelineFold {
  type: 'fold';
  key: string;
  at: string;
  items: TimelineItem[];
}
export type StreamEntry = TimelineItem | TimelineFold;

/** A person named anywhere in the stream, sent once. */
export interface TimelinePerson {
  id: string;
  username: string;
  pic: string | null;
  [nameField: string]: unknown;
}

/** What `getSubjectTimeline` answers for the first page. */
export interface SubjectTimeline {
  cards: TimelineItem[];
  messages: MessageItem[];
  /** Cursor of the next page of messages; null when there are no more. */
  nextBefore: string | null;
  /** The conversations merged here, and where each belongs. */
  forums: Record<string, MessageSource>;
  people: TimelinePerson[];
  /** What the rikma's amounts are stored in. */
  currency: string | null;
}
