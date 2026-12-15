import { describe, expect, it } from 'vitest';
import { encodeCounter } from '$lib/finiapruval/rounds';
import { buildMissionTimeline, type MissionGraph } from './buildMission';
import { diffRound } from './diffRound';
import { forumSubjectOf, parseMissionRef } from './subject';
import { pinnedOf } from './stream';

const e = (id: string | number, attributes: Record<string, any> = {}) => ({ id: String(id), attributes });
const one = (id: string | number, attributes?: Record<string, any>) => ({ data: e(id, attributes) });
const many = (...data: any[]) => ({ data });
const vote = (user: string, order: number, zman: string, what = true, why?: string) => ({
  what,
  order,
  zman,
  why,
  users_permissions_user: one(user)
});
const day = (n: number, h = 8) => `2026-03-${String(n).padStart(2, '0')}T${String(h).padStart(2, '0')}:00:00.000Z`;

/** Members 1, 2, 3; candidate 9. */
const ctx = { memberIds: ['1', '2', '3'], readerId: '3' };
const run = (g: Partial<MissionGraph>, c = ctx) =>
  buildMissionTimeline({ pendm: null, openMissions: [], missions: [], ...g }, c);

const pendm = (over: Record<string, any> = {}) =>
  e(10, {
    name: 'Garden',
    noofhours: 10,
    perhour: 120,
    createdAt: day(1),
    rishon: one('1'),
    users: [vote('1', 0, day(1)), vote('2', 1, day(2))],
    negopendmissions: many(
      e(50, { createdAt: day(2), name: 'Garden', noofhours: 8, perhour: 120, users_permissions_user: one('2') })
    ),
    timegrama: one(5, { date: day(5), done: false }),
    forums: many(e(100)),
    ...over
  });

describe('a proposal', () => {
  it('reads the first version from the snapshot and the counter as what it changed', () => {
    const { cards, forums } = run({ pendm: pendm() });
    expect(cards.map((c) => c.type)).toEqual(['proposal', 'round']);
    expect(cards[0]).toMatchObject({ actorId: '1', data: { hours: 8, rate: 120 } });
    expect(cards[1]).toMatchObject({ actorId: '2', data: { diff: [{ field: 'noofhours', from: 8, to: 10 }] } });
    expect(forums).toEqual({ '100': { kind: 'proposal' } });
  });

  it('only the version on the table is open, with its clock and who still has to sign', () => {
    const { cards } = run({ pendm: pendm() });
    expect(cards[0].open).toBeUndefined();
    expect(cards[1].open).toEqual({ voteKind: 'pendm', round: 1, signed: ['2'], waitingForMe: true, deadline: day(5) });
    expect(pinnedOf(cards)).toHaveLength(1);
    expect(pinnedOf(run({ pendm: pendm() }, { ...ctx, readerId: '2' }).cards)).toHaveLength(0);
    // Somebody who is not a member has nothing to sign.
    expect(pinnedOf(run({ pendm: pendm() }, { ...ctx, readerId: '9' }).cards)).toHaveLength(0);
  });

  it('says how it was approved only when the rows show it', () => {
    const published = (p: any, at: string) =>
      run({ pendm: p, openMissions: [e(20, { name: 'Garden', createdAt: at })] }).cards.find((c) => c.type === 'published')
        ?.data;
    expect(published(pendm(), day(5, 9))).toMatchObject({ proposed: true, approved: 'clock' });
    expect(published(pendm(), day(4))).toMatchObject({ proposed: true, approved: null });
    const everyone = pendm({ users: [vote('1', 1, day(3)), vote('2', 1, day(2)), vote('3', 1, day(3))] });
    expect(published(everyone, day(5, 9))).toMatchObject({ approved: 'votes' });
    expect(published(null, day(4))).toMatchObject({ proposed: false, approved: null });
  });
});

describe('a candidacy', () => {
  const offer = (ask: Record<string, any>, over: Record<string, any> = {}) =>
    e(20, {
      name: 'Garden',
      noofhours: 10,
      perhour: 120,
      createdAt: day(5),
      asks: many(e(30, { createdAt: day(6), users_permissions_user: one('9'), ...ask })),
      ...over
    });
  const rounds = many(
    e(62, { ordern: 2, perhour: 110, createdAt: day(8), users_permissions_user: one('9') }),
    e(61, { ordern: 1, noofhours: 6, createdAt: day(7), users_permissions_user: one('1') }),
    e(60, { ordern: 0, noofhours: 12, createdAt: day(6), users_permissions_user: one('9') })
  );

  it('compares each round with the version before it; a term left empty was not touched', () => {
    const { cards } = run({ openMissions: [offer({ negopendmissions: rounds })] });
    expect(cards.filter((c) => c.type === 'candidacy' || c.type === 'round').map((c: any) => c.data.diff)).toEqual([
      [{ field: 'noofhours', from: 10, to: 12 }],
      [{ field: 'noofhours', from: 12, to: 6 }],
      [{ field: 'perhour', from: 120, to: 110 }]
    ]);
  });

  it('signatures on an older round do not answer the new one', () => {
    const vots = [vote('3', 0, day(6)), vote('1', 1, day(7))];
    const { cards } = run({ openMissions: [offer({ negopendmissions: rounds, vots })] });
    expect(cards.at(-1)?.open).toMatchObject({ round: 2, signed: [], waitingForMe: true });
  });

  it('tells lapsed, closed and accepted apart', () => {
    const state = (g: Partial<MissionGraph>) => (run(g).cards.find((c) => c.type === 'candidacy') as any).data.state;
    const taken = e(40, { createdAt: day(9), users_permissions_user: one('9') });
    expect(state({ openMissions: [offer({})] })).toBe('open');
    expect(state({ openMissions: [offer({ lapsedAt: day(9), archived: true })] })).toBe('lapsed');
    expect(state({ openMissions: [offer({ archived: true })] })).toBe('closed');
    expect(state({ openMissions: [offer({}, { archived: true })] })).toBe('closed');
    expect(state({ openMissions: [offer({ archived: true })], missions: [taken] })).toBe('accepted');
  });

  it('reads the inline chat as messages that cannot be answered here', () => {
    const chat = [
      { id: '1', why: 'hello', zman: day(6, 10), users_permissions_user: one('9') },
      { id: '2', why: '  ' }
    ];
    const { inlineMessages } = run({ openMissions: [offer({ chat })] });
    expect(inlineMessages).toHaveLength(1);
    expect(inlineMessages[0]).toMatchObject({
      actorId: '9',
      data: { text: 'hello', forumId: null, source: { kind: 'candidacy', userId: '9' } }
    });
  });
});

describe('the work', () => {
  const mission = (over: Record<string, any>) =>
    e(40, { createdAt: day(9), users_permissions_user: one('2'), hoursassinged: 10, ...over });

  it('counts closed timer segments only, with the note on the last', () => {
    const timer = e(70, {
      saveText: 'planted',
      timers: [
        { id: '1', start: day(10, 8), stop: day(10, 10) },
        { id: '2', start: day(11, 8), stop: day(11, 9) },
        { id: '3', start: day(12, 8), stop: null }
      ]
    });
    const sessions = run({ missions: [mission({ timers: many(timer) })] }).cards.filter((c) => c.type === 'timerSession');
    expect(sessions.map((s: any) => [s.actorId, s.subject.id, s.data.hours, s.data.note])).toEqual([
      ['2', '40', 2, null],
      ['2', '40', 1, 'planted']
    ]);
  });

  it('an hours claim keeps what was asked first; the counter is a round', () => {
    const vots = [
      vote('2', 0, day(12)),
      vote('1', 1, day(13), true, encodeCounter({ from: 5, to: 3, note: 'three is what I saw' }))
    ];
    const claim = e(80, { createdAt: day(12), noofhours: 3, vots, users_permissions_user: one('2'), forum: one(101) });
    const { cards, forums } = run({ missions: [mission({ finiapruvals: many(claim) })] });
    expect(cards.find((c) => c.type === 'hours')).toMatchObject({ data: { hours: 5, state: 'open' } });
    expect(cards.find((c) => c.type === 'round')).toMatchObject({
      actorId: '1',
      at: day(13),
      open: { voteKind: 'fini', round: 1, waitingForMe: true },
      data: { why: 'three is what I saw', diff: [{ field: 'noofhours', from: 5, to: 3 }] }
    });
    expect(forums['101']).toEqual({ kind: 'hours' });
  });

  it('a task met at two stages is one card', () => {
    const act = e(90, { shem: 'dig', createdAt: day(3), my: many(e('2')), forums: many(e(102)) });
    const { cards, forums } = run({ pendm: pendm({ acts: many(act) }), missions: [mission({ acts: many(act) })] });
    expect(cards.filter((c) => c.type === 'act')).toHaveLength(1);
    expect(forums['102']).toEqual({ kind: 'act', name: 'dig' });
  });

  it('never shows a decision of another kind, nor names its conversation', () => {
    const { cards, forums } = run({
      missions: [
        mission({
          archive_decisions: many(
            e(95, { kind: 'saleClaim', createdAt: day(14), forums: many(e(103)) }),
            e(96, {
              kind: 'editObject',
              createdAt: day(15),
              forums: many(e(104)),
              vots: [vote('1', 1, day(15))],
              negoarch: [{ ordern: 1, mode: 'keep', hm: 14, zman: day(15), proposedBy: one('1') }]
            })
          )
        })
      ]
    });
    expect(Object.keys(forums)).toEqual(['104']);
    expect(cards.filter((c) => c.subject.kind === 'decision')).toHaveLength(1);
    expect(cards.at(-1)).toMatchObject({
      type: 'change',
      open: { voteKind: 'decision', round: 1, waitingForMe: true },
      data: { diff: [{ field: 'noofhours', from: 10, to: 14 }] }
    });
  });
});

describe('diffRound', () => {
  it('does not call another spelling of the same value a change', () => {
    const before = { noofhours: '8', dates: '2026-01-01T00:00:00Z' };
    expect(diffRound(before, { noofhours: 8, dates: '2026-01-01T00:00:00.000Z' })).toEqual([]);
  });
  it('zero is a value', () => {
    expect(diffRound({ noofhours: 5 }, { noofhours: 0 })).toEqual([{ field: 'noofhours', from: 5, to: 0 }]);
  });
  it('can leave out what the version before did not record', () => {
    expect(diffRound({}, { name: 'x' }, { unknownPrevious: 'skip' })).toEqual([]);
    expect(diffRound({}, { name: 'x' })).toEqual([{ field: 'name', from: null, to: 'x' }]);
  });
});

describe('which subject a conversation is about', () => {
  it('finds the mission from any of its stages', () => {
    expect(forumSubjectOf({ mesimabetahaliches: many(e(4)) })).toEqual({ kind: 'mission', id: 'bm-4' });
    expect(forumSubjectOf({ asks: many(e(3, { open_mission: one(7) })) })).toEqual({ kind: 'mission', id: 'om-7' });
    expect(forumSubjectOf({ pendms: many(e(5)) })).toEqual({ kind: 'mission', id: 'pendm-5' });
  });
  it('leaves every other conversation as it is', () => {
    for (const attrs of [null, {}, { subject: 'RIKMA::1' }, { acts: many(e(1)) }, { asks: many(e(3)) }]) {
      expect(forumSubjectOf(attrs)).toBeNull();
    }
  });
  it('accepts only its own spelling of an anchor', () => {
    expect(parseMissionRef('om-12')).toEqual({ stage: 'om', id: '12' });
    for (const bad of ['12', 'om-', 'om-0', 'ask-3', 'om-1 OR 1', null]) expect(parseMissionRef(bad)).toBeNull();
  });
});
