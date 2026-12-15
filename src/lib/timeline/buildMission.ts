/**
 * A mission's whole story as timeline cards (PLAN_RIKMA_TIMELINE_CHAT §3.2, §4):
 * the proposal and its rounds → the open offer → candidacies and their rounds →
 * the work (tasks, timers, hour approvals) → proposals to remove or change it.
 *
 * Pure: takes the rows the `timelineMissionBy*` qids return. It holds no message
 * bodies except the candidacy's inline chat (`Ask.chat`), and names the forums
 * met on the way so the caller can read them — after checking each one against
 * the reader.
 */
import type { VoteKind } from '$lib/notices/links';
import {
  allSigned,
  counterHistory,
  hasAnswered,
  parseCounter,
  roundOf,
  standingOrder,
  voterId,
  type RoundVot
} from '$lib/finiapruval/rounds';
import { applyRound, diffRound } from './diffRound';
import { mergeItems } from './stream';
import type {
  ApprovedBy,
  CandidacyState,
  ClaimState,
  MessageItem,
  MessageSource,
  OpenState,
  SubjectRef,
  Terms,
  TimelineItem
} from './types';

export interface MissionGraph {
  pendm: any | null;
  openMissions: any[];
  missions: any[];
}

export interface BuildContext {
  memberIds: string[];
  readerId: string;
}

export interface BuiltTimeline {
  cards: TimelineItem[];
  /** `Ask.chat` — messages kept on the candidacy row itself. */
  inlineMessages: MessageItem[];
  /** Forum id → where in the subject it belongs. */
  forums: Record<string, MessageSource>;
}

const rows = (relation: any): any[] =>
  Array.isArray(relation?.data) ? relation.data.filter((r: any) => r?.id) : [];
const list = (value: any): any[] => (Array.isArray(value) ? value.filter(Boolean) : []);
const relId = (relation: any): string | null => (relation?.data?.id == null ? null : String(relation.data.id));
const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const uniq = (ids: (string | null)[]): string[] => [...new Set(ids.filter((i): i is string => !!i))];
const byId = (items: any[]): any[] => [...new Map(items.map((i) => [String(i.id), i])).values()];
const by = (id: string | null | undefined) => (id ? { actorId: id } : {});

const missionTerms = (a: any): Terms => ({
  name: a?.name,
  noofhours: a?.noofhours,
  perhour: a?.perhour,
  howMany: a?.howMeny ?? a?.howMany,
  sqadualed: a?.sqadualed ?? a?.date,
  dates: a?.dates,
  descrip: a?.descrip,
  hearotMeyuchadot: a?.hearotMeyuchadot
});

/** A removal/change round spells the same terms its own way (`negoarch`). */
const archiveTerms = (r: any): Terms => ({
  mode: r?.mode,
  name: r?.name,
  noofhours: r?.hm,
  perhour: r?.price,
  howMany: r?.howMany,
  sqadualed: r?.sqadualed,
  dates: r?.sqadualedf,
  descrip: r?.descrip
});

/** Only a running clock has a deadline; a closed one is history. */
const deadlineOf = (a: any): string | null => {
  const t = a?.timegrama?.data?.attributes;
  return t && t.done !== true ? (t.date ?? null) : null;
};

function openState(
  voteKind: VoteKind,
  round: number,
  vots: RoundVot[],
  deadline: string | null,
  ctx: BuildContext
): OpenState {
  const standing = vots.filter((v) => roundOf(v) === round);
  return {
    voteKind,
    round,
    signed: uniq(standing.filter((v) => v.what === true).map(voterId)),
    waitingForMe: ctx.memberIds.includes(ctx.readerId) && !hasAnswered(standing, ctx.readerId),
    deadline
  };
}

/**
 * How it was approved — said only when the rows show it: everyone signed the
 * last version, or the moment came after the clock's own date. Otherwise null.
 */
function approvedBy(vots: RoundVot[], at: string, clock: any, memberIds: string[]): ApprovedBy | null {
  if (allSigned(vots, memberIds)) return 'votes';
  const date = Date.parse(clock?.data?.attributes?.date ?? '');
  return Number.isFinite(date) && Date.parse(at) >= date ? 'clock' : null;
}

/** One card per round that somebody other than its author answered. */
function signatureCards(
  subject: SubjectRef,
  vots: RoundVot[],
  authorOf: (round: number) => string | null,
  fallbackAt: string
): TimelineItem[] {
  const rounds = new Map<number, RoundVot[]>();
  for (const v of vots) rounds.set(roundOf(v), [...(rounds.get(roundOf(v)) ?? []), v]);
  const out: TimelineItem[] = [];
  for (const [round, votes] of rounds) {
    const author = authorOf(round);
    const others = votes.filter((v) => voterId(v) !== author);
    if (!others.length) continue;
    const times = others.map((v) => v.zman).filter((z): z is string => !!z && !Number.isNaN(Date.parse(z)));
    out.push({
      key: `signatures:${subject.kind}-${subject.id}:${round}`,
      at: times.length ? times.reduce((a, b) => (Date.parse(a) >= Date.parse(b) ? a : b)) : fallbackAt,
      type: 'signatures',
      subject,
      data: {
        round,
        signed: uniq(others.filter((v) => v.what === true).map(voterId)),
        objected: uniq(others.filter((v) => v.what === false).map(voterId)),
        notes: others
          .filter((v) => v.why?.trim() && !parseCounter(v.why))
          .map((v) => ({ userId: voterId(v), text: String(v.why).trim() }))
      }
    });
  }
  return out;
}

export function buildMissionTimeline(graph: MissionGraph, ctx: BuildContext): BuiltTimeline {
  const cards: TimelineItem[] = [];
  const inlineMessages: MessageItem[] = [];
  const forums: Record<string, MessageSource> = {};
  /** Note a stage's conversations. A forum shared by two stages keeps the first. */
  const meet = (relation: any, source: MessageSource) => {
    const found = Array.isArray(relation?.data) ? rows(relation) : relation?.data?.id ? [relation.data] : [];
    for (const f of found) forums[String(f.id)] ??= source;
  };

  const { pendm } = graph;
  const openMissions = byId(graph.openMissions);
  const missions = byId(graph.missions);
  const assignees = new Set(missions.map((m) => relId(m.attributes?.users_permissions_user)));

  if (pendm) addProposal();
  for (const om of openMissions) addOffer(om);
  for (const m of missions) addMission(m);
  for (const act of byId([pendm, ...openMissions, ...missions].flatMap((s) => rows(s?.attributes?.acts)))) addAct(act);
  for (const target of [...openMissions, ...missions]) {
    for (const d of rows(target.attributes?.archive_decisions)) addChange(d, target.attributes);
  }

  // `mergeItems` also drops the second copy of a decision linked at two stages.
  return {
    cards: mergeItems(cards.filter((c) => !!c.at)),
    inlineMessages: mergeItems(inlineMessages.filter((m) => !!m.at)),
    forums
  };

  function addProposal() {
    const a = pendm.attributes ?? {};
    const id = String(pendm.id);
    const subject: SubjectRef = { kind: 'pendm', id };
    const vots: RoundVot[] = list(a.users);
    // A counter on a proposal rewrites the proposal itself, and keeps what it
    // said *before* in a snapshot signed by whoever countered (submitNegoMission).
    const snapshots = rows(a.negopendmissions).sort(
      (x, y) => Date.parse(x.attributes?.createdAt) - Date.parse(y.attributes?.createdAt)
    );
    const versions: Terms[] = [...snapshots.map((s) => missionTerms(s.attributes)), missionTerms(a)];
    const first = applyRound(missionTerms(a), versions[0]);
    const author = relId(a.rishon) ?? voterId(vots.find((v) => roundOf(v) === 0) ?? {});
    const live = a.archived !== true && !a.open_mission?.data && !openMissions.length && !missions.length;
    const open = live ? openState('pendm', standingOrder(vots), vots, deadlineOf(a), ctx) : undefined;

    cards.push({
      key: `proposal:pendm-${id}`,
      at: a.createdAt,
      type: 'proposal',
      subject,
      ...by(author),
      ...(open && !snapshots.length ? { open } : {}),
      data: { name: String(first.name ?? ''), hours: num(first.noofhours), rate: num(first.perhour) }
    });
    snapshots.forEach((s, i) => {
      cards.push({
        key: `round:pendm-${id}:${s.id}`,
        at: s.attributes?.createdAt,
        type: 'round',
        subject,
        ...by(relId(s.attributes?.users_permissions_user)),
        ...(open && i === snapshots.length - 1 ? { open } : {}),
        data: {
          of: 'pendm',
          round: i + 1,
          diff: diffRound(versions[i], versions[i + 1], { unknownPrevious: 'skip' }),
          why: null
        }
      });
    });
    const authorOf = (r: number) => (r === 0 ? author : relId(snapshots[r - 1]?.attributes?.users_permissions_user));
    cards.push(...signatureCards(subject, vots, authorOf, a.createdAt));
    meet(a.forums, { kind: 'proposal' });
  }

  function addOffer(om: any) {
    const a = om.attributes ?? {};
    const id = String(om.id);
    cards.push({
      key: `published:om-${id}`,
      at: a.createdAt,
      type: 'published',
      subject: { kind: 'openMission', id },
      data: {
        name: a.name ?? '',
        proposed: !!pendm,
        approved: pendm
          ? approvedBy(list(pendm.attributes?.users), a.createdAt, pendm.attributes?.timegrama, ctx.memberIds)
          : null
      }
    });
    for (const ask of rows(a.asks)) addCandidacy(ask, a);
  }

  function addCandidacy(ask: any, offer: any) {
    const a = ask.attributes ?? {};
    const id = String(ask.id);
    const subject: SubjectRef = { kind: 'ask', id };
    const candidateId = relId(a.users_permissions_user);
    const vots: RoundVot[] = list(a.vots);
    const order = (r: any) => num(r.attributes?.ordern) ?? 0;
    const rounds = rows(a.negopendmissions).sort(
      (x, y) => order(x) - order(y) || Date.parse(x.attributes?.createdAt) - Date.parse(y.attributes?.createdAt)
    );
    const opening = rounds.filter((r) => order(r) === 0);
    const counters = rounds.filter((r) => order(r) > 0);
    const state: CandidacyState =
      candidateId && assignees.has(candidateId)
        ? 'accepted'
        : a.lapsedAt
          ? 'lapsed'
          : a.archived === true || offer.archived === true || offer.lifecycle === 'archived'
            ? 'closed'
            : 'open';
    const standing = Math.max(standingOrder(vots), counters.length ? order(counters[counters.length - 1]) : 0);
    const open = state === 'open' ? openState('ask', standing, vots, deadlineOf(a), ctx) : undefined;

    const offered = missionTerms(offer);
    let terms = opening.reduce((t, r) => applyRound(t, missionTerms(r.attributes)), offered);
    cards.push({
      key: `candidacy:ask-${id}`,
      at: a.createdAt,
      type: 'candidacy',
      subject,
      ...by(candidateId),
      ...(open && !counters.length ? { open } : {}),
      data: { candidateId, state, diff: diffRound(offered, terms) }
    });
    counters.forEach((r, i) => {
      const proposed = missionTerms(r.attributes);
      cards.push({
        key: `round:ask-${id}:${r.id}`,
        at: r.attributes?.createdAt,
        type: 'round',
        subject,
        ...by(relId(r.attributes?.users_permissions_user)),
        ...(open && i === counters.length - 1 ? { open } : {}),
        data: { of: 'ask', round: order(r), diff: diffRound(terms, proposed), why: null }
      });
      terms = applyRound(terms, proposed);
    });
    const authorOf = (round: number) =>
      round === 0
        ? candidateId
        : relId(counters.find((r) => order(r) === round)?.attributes?.users_permissions_user);
    cards.push(...signatureCards(subject, vots, authorOf, a.createdAt));

    const source: MessageSource = { kind: 'candidacy', userId: candidateId };
    list(a.chat).forEach((c, i) => {
      if (!String(c.why ?? '').trim()) return;
      inlineMessages.push({
        key: `askchat:${id}:${c.id ?? i}`,
        at: c.zman ?? a.createdAt,
        type: 'message',
        subject,
        ...by(voterId(c)),
        data: { text: String(c.why), author: null, forumId: null, source }
      });
    });
    meet(a.forums, source);
  }

  function addMission(m: any) {
    const a = m.attributes ?? {};
    const subject: SubjectRef = { kind: 'mission', id: String(m.id) };
    const assigneeId = relId(a.users_permissions_user);
    cards.push({
      key: `started:bm-${m.id}`,
      at: a.createdAt,
      type: 'started',
      subject,
      data: { assigneeId, hours: num(a.hoursassinged), rate: num(a.perhour) }
    });
    meet(a.forums, { kind: 'mission' });
    for (const timer of rows(a.timers)) addTimer(timer, subject, assigneeId);
    for (const f of rows(a.finiapruvals)) addHours(f);
    for (const f of rows(a.finnished_missions)) {
      const fa = f.attributes ?? {};
      cards.push({
        key: `finished:fm-${f.id}`,
        at: fa.createdAt,
        type: 'finished',
        subject,
        ...by(relId(fa.users_permissions_user)),
        data: { hours: num(fa.noofhours), rate: num(fa.perhour), total: num(fa.total) }
      });
    }
  }

  function addTimer(timer: any, subject: SubjectRef, assigneeId: string | null) {
    const a = timer.attributes ?? {};
    const closed = list(a.timers).filter((s) => Date.parse(s.stop) > Date.parse(s.start));
    closed.forEach((s, i) => {
      cards.push({
        key: `timer:${timer.id}:${s.id ?? i}`,
        at: s.stop,
        type: 'timerSession',
        subject,
        ...by(relId(a.users_permissions_user) ?? assigneeId),
        data: {
          hours: (Date.parse(s.stop) - Date.parse(s.start)) / 3_600_000,
          sessions: 1,
          // What was written when the timer was saved belongs to its last session.
          note: i === closed.length - 1 ? a.saveText?.trim() || null : null
        }
      });
    });
  }

  function addHours(f: any) {
    const a = f.attributes ?? {};
    const id = String(f.id);
    const subject: SubjectRef = { kind: 'fini', id };
    const vots: RoundVot[] = list(a.vots);
    const counters = counterHistory(vots);
    const claimant = relId(a.users_permissions_user);
    // A resolved claim is archived; a legacy "no" still standing is the one way it was not approved.
    const standing = standingOrder(vots);
    const refused = vots.some((v) => roundOf(v) === standing && v.what === false);
    const state: ClaimState = a.archived !== true ? 'open' : refused ? 'closed' : 'approved';
    const open = state === 'open' ? openState('fini', standing, vots, deadlineOf(a), ctx) : undefined;
    const banked: string = a.finnished_mission?.data?.attributes?.createdAt ?? '';

    cards.push({
      key: `hours:fini-${id}`,
      at: a.createdAt,
      type: 'hours',
      subject,
      ...by(claimant),
      ...(open && !counters.length ? { open } : {}),
      data: {
        hours: counters.length ? counters[0].from : num(a.noofhours),
        rate: num(a.perhour),
        month: a.month ?? null,
        why: a.why?.trim() || null,
        state,
        approved: state === 'approved' ? approvedBy(vots, banked, a.timegrama, ctx.memberIds) : null
      }
    });
    counters.forEach((c, i) => {
      const vote = vots.find((v) => roundOf(v) === c.round && voterId(v) === c.userId && parseCounter(v.why));
      cards.push({
        key: `round:fini-${id}:${c.round}`,
        at: vote?.zman ?? a.createdAt,
        type: 'round',
        subject,
        ...by(c.userId),
        ...(open && i === counters.length - 1 ? { open } : {}),
        data: {
          of: 'fini',
          round: c.round,
          diff: diffRound({ noofhours: c.from }, { noofhours: c.to }),
          why: c.note || null
        }
      });
    });
    const authorOf = (r: number) => (r === 0 ? claimant : (counters.find((c) => c.round === r)?.userId ?? null));
    cards.push(...signatureCards(subject, vots, authorOf, a.createdAt));
    meet(a.forum, { kind: 'hours' });
  }

  function addAct(act: any) {
    const a = act.attributes ?? {};
    const id = String(act.id);
    // No "done at": the status flags carry no time (§2.2), so the card shows how it stands now.
    cards.push({
      key: `act:${id}`,
      at: a.createdAt,
      type: 'act',
      subject: { kind: 'act', id },
      data: {
        name: a.shem ?? '',
        doers: rows(a.my).map((u) => String(u.id)),
        done: a.naasa === true || a.myIshur === true,
        confirmed: a.valiIshur === true
      }
    });
    meet(a.forums, { kind: 'act', name: a.shem ?? null });
  }

  function addChange(d: any, target: any) {
    const a = d.attributes ?? {};
    // Other kinds may be private to their two sides; only these two are always the rikma's.
    if (a.kind !== 'archiveObject' && a.kind !== 'editObject') return;
    const id = String(d.id);
    const subject: SubjectRef = { kind: 'decision', id };
    const vots: RoundVot[] = list(a.vots);
    // These rounds count from 1.
    const order = (r: any) => num(r?.ordern) ?? 1;
    const rounds = [...list(a.negoarch)].sort((x, y) => order(x) - order(y));
    const [first, ...counters] = rounds;
    const standing = rounds.length ? order(rounds[rounds.length - 1]) : 1;
    const open = a.archived !== true ? openState('decision', standing, vots, deadlineOf(a), ctx) : undefined;
    const mode = first?.mode ?? (a.kind === 'editObject' ? 'keep' : 'archive');
    const today: Terms = { ...missionTerms(target), noofhours: target?.hoursassinged ?? target?.noofhours };

    cards.push({
      key: `change:decision-${id}`,
      at: a.createdAt,
      type: 'change',
      subject,
      ...by(relId(first?.proposedBy)),
      ...(open && !counters.length ? { open } : {}),
      data: {
        decisionKind: a.kind,
        mode,
        why: first?.why || a.archWhy || null,
        endsMembership: a.archEndsMembership === true,
        memberId: relId(a.archMember),
        // Once closed, the mission may already hold the new terms: comparing
        // with today would then say that nothing was asked for.
        diff: open && mode === 'keep' ? diffRound(today, { ...archiveTerms(first), mode: null }) : [],
        closed: !open
      }
    });
    let terms = archiveTerms(first);
    counters.forEach((r, i) => {
      const proposed = archiveTerms(r);
      cards.push({
        key: `round:decision-${id}:${order(r)}`,
        at: r.zman ?? a.createdAt,
        type: 'round',
        subject,
        ...by(relId(r.proposedBy)),
        ...(open && i === counters.length - 1 ? { open } : {}),
        data: { of: 'decision', round: order(r), diff: diffRound(terms, proposed), why: r.why || null }
      });
      terms = applyRound(terms, proposed);
    });
    const authorOf = (round: number) => relId(rounds.find((r) => order(r) === round)?.proposedBy);
    cards.push(...signatureCards(subject, vots, authorOf, a.createdAt));
    meet(a.forums, { kind: 'change' });
  }
}
