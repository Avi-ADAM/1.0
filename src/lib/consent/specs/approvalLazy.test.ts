// F3 batch 2 — a finish approval the server closed by silence gets its
// signatures from the first member's client: consensus.timeout, then
// mission.approve on the stage (payee, no amount). The acceptance test runs
// the chain the client paths already sign plus the planned events through
// project().

import { describe, it, expect } from 'vitest';
import { deriveConsentEventFromAction, type SignableConsentEvent } from '$lib/client/shadowSign';
import { project } from '../projection';
import type { ConsentEvent } from '../event';
import { s2bShadowJobs, approveMissionConsentSpec } from './s2b';
import { planLazyApprovalSigns, approvalTimeoutConsentSpec, type MaturedApprovalRow, planReportedHoursSigns } from './approvalLazy';
import type { LazySignJob } from './splitLazy';

let seq = 0;
function asEvent(t: SignableConsentEvent | null, actor: string, ts: number): ConsentEvent {
  if (!t) throw new Error('template expected');
  return {
    v: 1, id: `e${++seq}`, actor, device: 'd', action: t.action, subject: t.subject,
    predicate: t.predicate, parents: [], ts, nonce: 'n', sig: 's'
  } as ConsentEvent;
}
const derive = (jobs: LazySignJob[]) => jobs.map((j) => deriveConsentEventFromAction(j.spec, j.params));

// What the client paths already put on the chain: the mission, its completion, one vote.
const create = derive(s2bShadowJobs.createMission(
  { projectId: '45', missionName: 'build', nhours: 10, valph: 50 },
  { missionId: '77', createdEntityId: 'mb-3', createdEntityType: 'mesimabetahalich' }
))[0];
const complete = derive(s2bShadowJobs.completeMission({ missionId: 'mb-3', hoursdon: 10 }, { projectId: '45' }))[0];
const vote = derive(s2bShadowJobs.closeFiniapruval(
  { finiapruvalId: 'F9', projectId: '45', vote: true }, { success: true, closed: false, round: 0 }
))[0];
const chain = [asEvent(create, '258', 1), asEvent(complete, '258', 2), asEvent(vote, '256', 3)];

const silent: MaturedApprovalRow = {
  finiapruvalId: 'F9', kind: 'finish', stageId: 'mb-3', payee: '258', maturedBy: 'silence',
  closingRound: 0, roundStart: 1000, maturedAt: 5000, expectedEnd: 4000, counted: ['256']
};

describe('planLazyApprovalSigns', () => {
  it('a finish approval closed by silence: the timeout, then mission.approve without amount', () => {
    const jobs = planLazyApprovalSigns([silent], chain, '45', 9000);
    expect(jobs.map((j) => [j.spec, j.params])).toEqual([
      [approvalTimeoutConsentSpec, {
        projectId: '45', finiapruvalId: 'F9', closingRound: 0, roundStart: 1000,
        expectedEnd: 4000, counted: ['256'], attestedNow: 9000
      }],
      [approveMissionConsentSpec, { projectId: '45', missionId: 'mb-3', payee: '258', finiapruvalId: 'F9' }]
    ]);
    const [, approve] = derive(jobs);
    expect(approve?.predicate).toEqual({ payee: '258', finiapruvalId: 'F9' });
  });

  it('an hours approval gets the timeout only; a full vote gets no timeout', () => {
    expect(planLazyApprovalSigns([{ ...silent, kind: 'hours' }], chain, '45', 9000).map((j) => j.spec.action))
      .toEqual(['consensus.timeout']);
    expect(planLazyApprovalSigns([{ ...silent, maturedBy: 'vote' }], chain, '45', 9000).map((j) => j.spec.action))
      .toEqual(['mission.approve']);
    expect(planLazyApprovalSigns([{ ...silent, kind: 'hours', maturedBy: 'vote' }], chain, '45', 9000)).toEqual([]);
    expect(planLazyApprovalSigns([{ ...silent, expectedEnd: null }], chain, '45', 9000).map((j) => j.spec.action))
      .toEqual(['mission.approve']);
    expect(planLazyApprovalSigns([{ ...silent, stageId: null }], chain, '45', 9000).map((j) => j.spec.action))
      .toEqual(['consensus.timeout']);
  });

  it('skips an approval the chain never voted on, and one already settled', () => {
    expect(planLazyApprovalSigns([{ ...silent, finiapruvalId: 'F1' }], chain, '45', 9000)).toEqual([]);
    const settled = [...chain, ...derive(planLazyApprovalSigns([silent], chain, '45', 9000)).map((t, i) => asEvent(t, '256', 10 + i))];
    expect(planLazyApprovalSigns([silent], settled, '45', 9500)).toEqual([]);
    expect(planLazyApprovalSigns([silent, silent], chain, '45', 9000)).toHaveLength(2);
  });

  describe('nobody answered, so no vote is on the chain', () => {
    const genesis = asEvent({ action: 'snapshot.commit', subject: { type: 'project', id: '45' }, predicate: { upTo: 'genesis' } }, '258', 500);
    const noVote = [genesis, ...chain.slice(0, 2)];
    const actions = (row: Partial<MaturedApprovalRow>, events = noVote) =>
      planLazyApprovalSigns([{ ...silent, ...row }], events, '45', 9000).map((j) => j.spec.action);

    it('an approval opened after the opening state is signed', () => {
      expect(actions({ kind: 'hours' })).toEqual(['consensus.timeout']);
      expect(actions({})).toEqual(['consensus.timeout', 'mission.approve']);
      const signed = derive(planLazyApprovalSigns([silent], noVote, '45', 9000)).map((t, i) => asEvent(t, '256', 600 + i));
      expect(project([...noVote, ...signed], '45').missions.get('77')?.state).toBe('approved');
      expect(planLazyApprovalSigns([silent], [...noVote, ...signed], '45', 9500)).toEqual([]);
    });

    it('one from before it, or of unknown age, is not', () => {
      expect(actions({ roundStart: 400 })).toEqual([]);
      expect(actions({ roundStart: null })).toEqual([]);
      expect(actions({}, chain.slice(0, 2))).toEqual([]);
    });

    it('a finish whose mission the chain never saw gets no mission.approve', () => {
      expect(actions({}, [genesis])).toEqual(['consensus.timeout']);
    });
  });

  it('acceptance: the mission is approved, the payee joins, balances do not move', () => {
    const before = project(chain, '45');
    expect(before.missions.get('77')?.state).not.toBe('approved');
    const signed = derive(planLazyApprovalSigns([silent], chain, '45', 9000)).map((t, i) => asEvent(t, '256', 10 + i));
    const after = project([...chain, ...signed], '45');
    expect(after.missions.get('77')).toMatchObject({ state: 'approved' });
    expect(after.members.has('258')).toBe(true);
    expect(after.balances.size).toBe(0);
  });
});

describe('planReportedHoursSigns', () => {
  const rows = [
    { finiapruvalId: '5', reporter: '258', recorded: { hours: 2.5, perhour: 120 } },
    { finiapruvalId: '6', reporter: '258', recorded: { hours: 1, perhour: 120 } }
  ];
  const vote = (actor: string, id: string) => ({ actor, action: 'mission.approve.vote', subject: { type: 'finiapruval', id } });

  it('signs the reporter’s own yes with its numbers, and says the device did it', () => {
    const jobs = planReportedHoursSigns(rows, [vote('258', '6'), vote('256', '5')], '43');
    expect(jobs).toHaveLength(1);
    const { spec, params } = jobs[0];
    expect(params).toMatchObject({ projectId: '43', finiapruvalId: '5' });
    expect(spec.predicateFromParams!(params)).toEqual({
      what: true, order: 0, why: 'device-match', terms: { minutes: 150, perhour: 120, amount: '30000' }
    });
  });
});
