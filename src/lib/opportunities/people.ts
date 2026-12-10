/**
 * Partner suggestions between members (docs/inprogress/PLAN_DISCOVERY_NETWORK.md
 * §4.1, §5.1 "reciprocity", stage 4), and the caps on inviting.
 *
 * A partnership is two-way, so a person fits when BOTH directions hold some:
 *  - they bring what I seek   (their skills + "I can offer" ← my "I am looking for")
 *  - I bring what they seek   (my skills + "I can offer" ← their "I am looking for")
 * Each direction is scored by the same text scorer the opportunity box uses
 * (fit.ts), so the "why" is the same kind of thing: the words that met.
 *
 * Only people who chose to be found are ever candidates (mode passive or
 * active) — that filter is in the query, not here. Here, a suggestion needs
 * something in the first direction: a person who brings nothing I asked for is
 * not a suggestion, however much they want what I have.
 *
 * Pure.
 */
import { scoreOpportunityFit } from './fit';
import type { Compensation } from './normalize';

export interface PersonSide {
  skills: string[];
  seeking: string;
  offering: string;
  accept: Compensation[];
}

export interface PersonFit {
  score: number;
  /** Words in what they bring that meet what I seek. */
  theyBring: string[];
  /** Words in what I bring that meet what they seek. */
  youBring: string[];
  /** Payment shapes both said suit them. */
  sharedTerms: Compensation[];
}

const FORWARD = 0.6;
const BACK = 0.4;
const SHARED_TERMS_BONUS = 5;

function direction(giver: PersonSide, wanter: PersonSide) {
  const f = scoreOpportunityFit(
    { title: '', summary: giver.offering, skills: giver.skills, compensation: 'unknown', trust: 'self' },
    { skills: [], brief: wanter.seeking, accept: [] }
  );
  return { score: f.score, words: f.reasons.words };
}

export function scorePersonFit(me: PersonSide, them: PersonSide): PersonFit | null {
  const fwd = direction(them, me);
  if (fwd.score <= 0) return null;
  const back = direction(me, them);
  const sharedTerms = me.accept.filter((c) => them.accept.includes(c));
  const score = Math.min(
    100,
    Math.round(FORWARD * fwd.score + BACK * back.score + (sharedTerms.length ? SHARED_TERMS_BONUS : 0))
  );
  return { score, theyBring: fwd.words, youBring: back.words, sharedTerms };
}

/** At most this many people are suggested at a time (§8.1 rule 4). */
export const PEOPLE_SHOWN = 3;

// ── caps (§7: "spam to recipients") ─────────────────────────────────────────

export const OUTREACH_CAPS = {
  /** Invitations one member may send in 24 hours. */
  senderPerDay: 10,
  /** New invitations one person receives in 7 days from people who share no rikma with them. */
  recipientPerWeek: 3,
  /** One invitation to the same person per 30 days. */
  pairDays: 30,
  /** A sender whose recent invitations are mostly marked "not for me" pauses. */
  pauseMinSent: 5,
  pauseShare: 0.6,
  pauseDays: 30
} as const;

export interface OutreachHistory {
  /** Invitations this sender sent in the last 24 hours. */
  sentToday: number;
  /** Whether this sender already invited this person within `pairDays`. */
  invitedThisPerson: boolean;
  /** This sender's invitations in the last `pauseDays`, and how many were marked "not for me". */
  recentSent: number;
  recentNotRelevant: number;
  /** Invitations the recipient received in 7 days. */
  recipientThisWeek: number;
  /** Sender and recipient already share a rikma: they worked together, the weekly cap is not for them. */
  coMembers: boolean;
}

export type OutreachRefusal = 'senderDaily' | 'samePerson' | 'paused' | 'recipientWeekly';

/** Null when the invitation may go; otherwise why not. */
export function outreachRefusal(h: OutreachHistory): OutreachRefusal | null {
  const c = OUTREACH_CAPS;
  if (h.recentSent >= c.pauseMinSent && h.recentNotRelevant / h.recentSent >= c.pauseShare) return 'paused';
  if (h.sentToday >= c.senderPerDay) return 'senderDaily';
  if (h.invitedThisPerson) return 'samePerson';
  if (!h.coMembers && h.recipientThisWeek >= c.recipientPerWeek) return 'recipientWeekly';
  return null;
}
