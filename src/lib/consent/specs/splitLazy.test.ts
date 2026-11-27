// F3 batch 1 — a split the server applied by silence gets its signatures
// from the first member's client: consensus.timeout, then haluka.approve per
// transfer. The acceptance test runs the planned events through project().

import { describe, it, expect } from 'vitest';
import { project } from '../projection';
import type { ConsentEvent } from '../event';
import { planLazySplitSigns, splitTimeoutConsentSpec, type MaturedSplitRow, type LazySignJob } from './splitLazy';
import { approveHalukaConsentSpec } from './s2b';

function ev(p: Partial<ConsentEvent> & { id: string; action: string }): ConsentEvent {
  return {
    v: 1,
    id: p.id,
    actor: p.actor ?? 'A',
    device: 'd',
    action: p.action as ConsentEvent['action'],
    subject: p.subject ?? { type: 'project', id: 'p1' },
    predicate: p.predicate,
    parents: [],
    ts: p.ts ?? 0,
    nonce: 'n',
    sig: 's'
  } as ConsentEvent;
}

/** The event a job would sign, minus the signature. */
function eventOf(job: LazySignJob, i: number, actor = 'A'): ConsentEvent {
  const st = job.spec.subjectType;
  const type = typeof st === 'function' ? st(job.params) : st;
  return ev({
    id: `lazy${i}`,
    actor,
    action: String(job.spec.action) as ConsentEvent['action'],
    subject: { type: String(type), id: String(job.params[job.spec.subjectIdParam as string]) },
    predicate: job.spec.predicateFromParams?.(job.params) as Record<string, unknown>,
    ts: 100 + i
  });
}

const chain = [
  ev({ id: 'jA', actor: 'A', action: 'project.join', ts: 1 }),
  ev({ id: 'jB', actor: 'B', action: 'project.join', ts: 2 }),
  ev({ id: 't1', action: 'tosplit.create', subject: { type: 'tosplit', id: 'S1' },
       predicate: { halukaIds: ['H1', 'H2'], saleIds: [] }, ts: 3 }),
  ev({ id: 'h1', action: 'haluka.create', subject: { type: 'haluka', id: 'H1' },
       predicate: { from: 'A', to: 'B', tosplitId: 'S1', amount: 10 }, ts: 4 }),
  ev({ id: 'h2', action: 'haluka.create', subject: { type: 'haluka', id: 'H2' },
       predicate: { from: 'B', to: 'A', tosplitId: 'S1', amount: 5 }, ts: 5 })
];

const silent: MaturedSplitRow = {
  tosplitId: 'S1',
  halukaIds: ['H1', 'H2'],
  maturedBy: 'silence',
  closingRound: 0,
  roundStart: 1000,
  maturedAt: 5000,
  expectedEnd: 4000,
  counted: ['A']
};

describe('planLazySplitSigns', () => {
  it('signs the timeout first, then each owed transfer', () => {
    const jobs = planLazySplitSigns([silent], chain, 'p1', 9000);
    expect(jobs.map((j) => [j.spec, j.params])).toEqual([
      [splitTimeoutConsentSpec, {
        projectId: 'p1', tosplitId: 'S1', closingRound: 0, roundStart: 1000,
        expectedEnd: 4000, counted: ['A'], attestedNow: 9000
      }],
      [approveHalukaConsentSpec, { projectId: 'p1', tosplitId: 'S1', halukaId: 'H1' }],
      [approveHalukaConsentSpec, { projectId: 'p1', tosplitId: 'S1', halukaId: 'H2' }]
    ]);
    expect(splitTimeoutConsentSpec.predicateFromParams!(jobs[0].params)).toEqual({
      closingRound: 0, roundStart: 1000, expectedEnd: 4000, roundDuration: 3000,
      counted: ['A'], attestedNow: 9000, decision: 'approve'
    });
  });

  it('a full vote needs no timeout; a missing deadline signs no timeout', () => {
    const vote = planLazySplitSigns([{ ...silent, maturedBy: 'vote' }], chain, 'p1', 9000);
    expect(vote.map((j) => j.spec.action)).toEqual(['haluka.approve', 'haluka.approve']);
    const noClock = planLazySplitSigns([{ ...silent, expectedEnd: null }], chain, 'p1', 9000);
    expect(noClock.map((j) => j.spec.action)).toEqual(['haluka.approve', 'haluka.approve']);
  });

  it('skips what the chain never saw or already settled', () => {
    expect(planLazySplitSigns([{ ...silent, tosplitId: 'S9' }], chain, 'p1', 9000)).toEqual([]);
    const settled = [
      ...chain,
      ev({ id: 'to', action: 'consensus.timeout', subject: { type: 'tosplit', id: 'S1' }, ts: 6 }),
      ev({ id: 'a1', action: 'haluka.approve', subject: { type: 'haluka', id: 'H1' }, ts: 7 })
    ];
    const jobs = planLazySplitSigns([{ ...silent, halukaIds: ['H1', 'H2', 'H3'] }], settled, 'p1', 9000);
    expect(jobs.map((j) => j.params.halukaId)).toEqual(['H2']); // H3 was never created on the chain
  });

  it('reports each split once even if listed twice', () => {
    expect(planLazySplitSigns([silent, silent], chain, 'p1', 9000)).toHaveLength(3);
  });

  it('acceptance: the signed events move the transfers to approved', () => {
    const before = project(chain, 'p1');
    expect(before.halukas.get('H1')?.status).toBe('pending');
    const jobs = planLazySplitSigns([silent], chain, 'p1', 9000);
    const after = project([...chain, ...jobs.map((j, i) => eventOf(j, i))], 'p1');
    expect(after.halukas.get('H1')?.status).toBe('approved');
    expect(after.halukas.get('H2')?.status).toBe('approved');
    // Status only: no balance moved.
    expect([...after.balances]).toEqual([...before.balances]);
    // A second member's client planning after the first one's events: nothing left.
    expect(planLazySplitSigns([silent], [...chain, ...jobs.map((j, i) => eventOf(j, i))], 'p1', 9500)).toEqual([]);
  });
});
