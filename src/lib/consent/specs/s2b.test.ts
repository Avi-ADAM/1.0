// S2b shadow-spec derivation (HANDOFF T4 step 6) — pure mapping tests,
// no crypto/IDB needed (same approach as shadowSign.test.ts).

import { describe, it, expect } from 'vitest';
import { deriveConsentEventFromAction, type SignableConsentEvent } from '$lib/client/shadowSign';
import { project } from '$lib/consent/projection';
import type { ConsentEvent } from '$lib/consent/event';
import { s2bShadowJobs } from './s2b';

describe('createMission shadow jobs', () => {
  const params = {
    projectId: 'p1', missionName: 'build', nhours: 10, valph: 50
  };

  it('maps the pendm branch to mission.create with branch:pend and the stage id', () => {
    const jobs = s2bShadowJobs.createMission(params, {
      missionId: '77', createdEntityId: '900', createdEntityType: 'pendm'
    });
    expect(jobs).toHaveLength(1);
    const ev = deriveConsentEventFromAction(jobs[0].spec, jobs[0].params);
    expect(ev?.action).toBe('mission.create');
    expect(ev?.subject).toEqual({ type: 'mission', id: '77' });
    expect(ev?.predicate).toMatchObject({
      name: 'build', hours: 10, perhour: 50, branch: 'pend', stageIds: ['900']
    });
  });

  it('maps mesimabetahalich to branch:self and an assigned multi-user to branch:ask', () => {
    const self = s2bShadowJobs.createMission(params, {
      missionId: '77', createdEntityId: '901', createdEntityType: 'mesimabetahalich'
    });
    expect(deriveConsentEventFromAction(self[0].spec, self[0].params)?.predicate)
      .toMatchObject({ branch: 'self' });

    const asked = s2bShadowJobs.createMission({ ...params, assignedUserId: '5' }, {
      missionId: '77', createdEntityId: '902', createdEntityType: 'openMission'
    });
    expect(deriveConsentEventFromAction(asked[0].spec, asked[0].params)?.predicate)
      .toMatchObject({ branch: 'ask', assignee: '5' });
  });

  it('shadow-skips when the server returned no missionId', () => {
    expect(s2bShadowJobs.createMission(params, {})).toEqual([]);
  });
});

describe('completeMission / createChatMessage / createHaluka shadow jobs', () => {
  it('completeMission signs mission.complete with hoursDone + why', () => {
    const jobs = s2bShadowJobs.completeMission(
      { missionId: 'mb-3', hoursdon: '8', why: 'done' }, {}
    );
    const ev = deriveConsentEventFromAction(jobs[0].spec, jobs[0].params);
    expect(ev?.action).toBe('mission.complete');
    expect(ev?.subject).toEqual({ type: 'mission', id: 'mb-3' });
    expect(ev?.predicate).toMatchObject({ hoursDone: 8, why: 'done' });
  });

  it('createChatMessage signs message.post with the message as subject', () => {
    const jobs = s2bShadowJobs.createChatMessage(
      { forumId: 'F1', message: 'hello' }, { messageId: 'm-42' }
    );
    const ev = deriveConsentEventFromAction(jobs[0].spec, jobs[0].params);
    expect(ev?.action).toBe('message.post');
    expect(ev?.subject).toEqual({ type: 'message', id: 'm-42' });
    expect(ev?.predicate).toMatchObject({ forumId: 'F1', body: 'hello' });
    // no messageId → skip, never throw
    expect(s2bShadowJobs.createChatMessage({ forumId: 'F1', message: 'x' }, {})).toEqual([]);
  });

  it('createHaluka signs haluka.create from the GraphQL result shape', () => {
    const jobs = s2bShadowJobs.createHaluka(
      { data: { usersend: '1', userrecive: '2', tosplit: 'T1', amount: 120, matbea: 'ILS' } },
      { createHaluka: { data: { id: 'H9' } } }
    );
    const ev = deriveConsentEventFromAction(jobs[0].spec, jobs[0].params);
    expect(ev?.action).toBe('haluka.create');
    expect(ev?.subject).toEqual({ type: 'haluka', id: 'H9' });
    expect(ev?.predicate).toMatchObject({
      from: '1', to: '2', tosplitId: 'T1', amount: 120, code: 'ILS'
    });
  });
});

// ------------------------------------------------------------- A2: the split
// The events these jobs sign are run through the real reducers: the
// predicate must be exactly what the projection reads, and none of them may
// move a balance (A2 card — Strapi hervachti is per user, not per rikma).

let seq = 0;
function asEvent(t: SignableConsentEvent | null, actor: string, ts: number): ConsentEvent {
  if (!t) throw new Error('template expected');
  return {
    v: 1, id: `e${++seq}`, actor, device: 'd', action: t.action, subject: t.subject,
    predicate: t.predicate, parents: [], ts, nonce: 'n', sig: 's'
  } as ConsentEvent;
}

const derive = (jobs: ReturnType<(typeof s2bShadowJobs)[string]>) =>
  jobs.map((j) => deriveConsentEventFromAction(j.spec, j.params));

describe('createTosplit shadow job', () => {
  const params = {
    data: { project: '45', halukas: ['H1', { id: 'H2' }], sales: [7, 8], hervachti: [{ amount: 100 }] }
  };

  it('signs tosplit.create from the raw GraphQL result, ids only', () => {
    const [t] = derive(s2bShadowJobs.createTosplit(params, { data: { createTosplit: { data: { id: 'T5' } } } }));
    expect(t?.action).toBe('tosplit.create');
    expect(t?.subject).toEqual({ type: 'tosplit', id: 'T5' });
    expect(t?.predicate).toEqual({ halukaIds: ['H1', 'H2'], saleIds: ['7', '8'] });
  });

  it('routes into the rikma from data.project', () => {
    const [job] = s2bShadowJobs.createTosplit(params, { createTosplit: { data: { id: 'T5' } } });
    expect(job.spec.projectIdFromParams?.(job.params)).toBe('45');
  });

  it('shadow-skips a failed create', () => {
    expect(s2bShadowJobs.createTosplit(params, { errors: [{}] })).toEqual([]);
  });
});

describe('approveHaluka shadow job', () => {
  it('one haluka.approve per transfer, with the split it belongs to and no deltas', () => {
    const ts = derive(
      s2bShadowJobs.approveHaluka(
        { tosplitId: 'T5', projectId: '45', halukot: ['H1', { id: 'H2' }], hervachUpdates: [{ userId: '1', amountDelta: 50 }] },
        {}
      )
    );
    expect(ts.map((t) => t?.subject)).toEqual([
      { type: 'haluka', id: 'H1' },
      { type: 'haluka', id: 'H2' }
    ]);
    for (const t of ts) {
      expect(t?.action).toBe('haluka.approve');
      expect(t?.predicate).toEqual({ tosplitId: 'T5' });
    }
  });

  it('a split with nothing to transfer signs nothing', () => {
    expect(s2bShadowJobs.approveHaluka({ tosplitId: 'T5', projectId: '45', halukot: [] }, {})).toEqual([]);
    expect(s2bShadowJobs.approveHaluka({ projectId: '45', halukot: ['H1'] }, {})).toEqual([]);
  });
});

describe('confirmHaluka shadow job', () => {
  it('the receiver signs haluka.confirm', () => {
    const [t] = derive(s2bShadowJobs.confirmHaluka({ halukaId: 'H1', projectId: '45', kind: 'receive' }, {}));
    expect(t?.action).toBe('haluka.confirm');
    expect(t?.subject).toEqual({ type: 'haluka', id: 'H1' });
    expect(t?.predicate).toEqual({});
  });

  it("the sender's confirmation has no chain event", () => {
    expect(s2bShadowJobs.confirmHaluka({ halukaId: 'H1', projectId: '45', kind: 'send' }, {})).toEqual([]);
  });

  it('no project (the deals page passes "") falls back to the mirror path', () => {
    const [job] = s2bShadowJobs.confirmHaluka({ halukaId: 'H1', projectId: '', kind: 'receive' }, {});
    expect(job.params.projectId).toBeUndefined();
  });
});

describe('the split lifecycle through the reducers', () => {
  it('create → haluka.create → approve → confirm: statuses move, balances do not', () => {
    const tosplit = derive(
      s2bShadowJobs.createTosplit({ data: { project: '45', halukas: ['H1'] } }, { data: { createTosplit: { data: { id: 'T5' } } } })
    )[0];
    const haluka = derive(
      s2bShadowJobs.createHaluka(
        { data: { project: '45', usersend: '256', userrecive: '258', tosplit: 'T5', amount: 120, matbea: 'ILS' } },
        { createHaluka: { data: { id: 'H1' } } }
      )
    )[0];
    const approve = derive(s2bShadowJobs.approveHaluka({ tosplitId: 'T5', projectId: '45', halukot: ['H1'] }, {}))[0];
    const confirm = derive(s2bShadowJobs.confirmHaluka({ halukaId: 'H1', projectId: '45', kind: 'receive' }, {}))[0];

    const events = [
      asEvent(tosplit, '256', 1),
      asEvent(haluka, '256', 2),
      asEvent(approve, '261', 3),
      asEvent(confirm, '258', 4)
    ];
    const state = project(events, '45');

    expect(state.tosplits.get('T5')?.predicate).toEqual({ halukaIds: ['H1'], saleIds: [] });
    expect(state.halukas.get('H1')).toMatchObject({ from: '256', to: '258', tosplitId: 'T5', status: 'confirmed' });
    expect(state.balances.size).toBe(0);

    // stop before the receipt: approved, not confirmed
    expect(project(events.slice(0, 3), '45').halukas.get('H1')?.status).toBe('approved');
  });

  it("a confirm signed by anyone but the receiver changes nothing", () => {
    const haluka = derive(
      s2bShadowJobs.createHaluka(
        { data: { usersend: '256', userrecive: '258', tosplit: 'T5', amount: 1 } },
        { createHaluka: { data: { id: 'H1' } } }
      )
    )[0];
    const confirm = derive(s2bShadowJobs.confirmHaluka({ halukaId: 'H1', projectId: '45', kind: 'receive' }, {}))[0];
    const state = project([asEvent(haluka, '256', 1), asEvent(confirm, '261', 2)], '45');
    expect(state.halukas.get('H1')?.status).toBe('pending');
  });
});

describe('timer shadow jobs (time.tick)', () => {
  const t0 = '2026-10-30T09:00:00.000Z';
  const t1 = '2026-10-30T10:30:00.000Z';
  const t2 = '2026-10-30T11:00:00.000Z';
  const t3 = '2026-10-30T11:20:00.000Z';
  const ms = (iso: string) => Date.parse(iso);

  it('a new timer: start on the created id, fresh, ordered by its first interval', () => {
    const [ev] = derive(
      s2bShadowJobs.timerStart(
        { missionId: 'M9', projectId: '45', userId: '256', timerId: '0', start: t0, timers: [{ start: t0 }] },
        { createTimer: { data: { id: '71' } } }
      )
    );
    expect(ev?.action).toBe('time.tick');
    expect(ev?.subject).toEqual({ type: 'timer', id: '71' });
    expect(ev?.predicate).toEqual({ op: 'start', order: ms(t0), sessionMs: undefined, fresh: true, mission: 'M9' });
  });

  it('a resume: start on the existing id, ordered by newStart, not fresh', () => {
    const [ev] = derive(
      s2bShadowJobs.timerStart(
        { missionId: 'M9', projectId: '45', timerId: '71', newStart: t2, timers: [{ start: t0, stop: t1 }, { start: t2 }] },
        {}
      )
    );
    expect(ev?.subject.id).toBe('71');
    expect(ev?.predicate).toMatchObject({ op: 'start', order: ms(t2) });
    expect(ev?.predicate?.fresh).toBeUndefined();
  });

  it('a manual timer, or a start with no id or time, signs nothing', () => {
    expect(s2bShadowJobs.timerStart({ missionId: 'M9', projectId: '45', manual: true }, { createTimer: { data: { id: '72' } } })).toEqual([]);
    expect(s2bShadowJobs.timerStart({ timerId: '0', start: t0 }, {})).toEqual([]);
    expect(s2bShadowJobs.timerStart({ timerId: '71' }, {})).toEqual([]);
  });

  it('a stop declares exactly the interval(s) it closed', () => {
    const [ev] = derive(
      s2bShadowJobs.timerStop(
        { timerId: '71', projectId: '45', isActive: false, timers: [{ start: t0, stop: t1 }, { start: t2, stop: t3 }] },
        {}
      )
    );
    expect(ev?.predicate).toMatchObject({ op: 'stop', order: ms(t3), sessionMs: 20 * 60_000 });
  });

  it('a stop that closed two open intervals at once declares both', () => {
    const closed = s2bShadowJobs.timerStop(
      { timerId: '71', isActive: false, timers: [{ start: t0, stop: t3 }, { start: t2, stop: t3 }] },
      {}
    );
    expect(closed[0].params.sessionMs).toBe(ms(t3) - ms(t0) + (ms(t3) - ms(t2)));
  });

  it('an update that leaves the timer running, or has nothing closed, is not a stop', () => {
    expect(s2bShadowJobs.timerStop({ timerId: '71', isActive: true, timers: [{ start: t0, stop: t1 }] }, {})).toEqual([]);
    expect(s2bShadowJobs.timerStop({ timerId: '71', isActive: false, timers: [{ start: t0 }] }, {})).toEqual([]);
    expect(s2bShadowJobs.timerStop({ timerId: '71', isActive: false }, {})).toEqual([]);
  });

  it('through the reducer: start and stop both count, a repeated stop folds into the first', () => {
    const start = derive(
      s2bShadowJobs.timerStart(
        { missionId: 'M9', projectId: '45', timerId: '0', start: t0 },
        { createTimer: { data: { id: '71' } } }
      )
    )[0];
    const stopParams = { timerId: '71', projectId: '45', isActive: false, timers: [{ start: t0, stop: t1 }] };
    const stop = derive(s2bShadowJobs.timerStop(stopParams, {}))[0];
    const again = derive(s2bShadowJobs.timerStop(stopParams, {}))[0];

    const once = project([asEvent(start, '256', ms(t0)), asEvent(stop, '256', ms(t1))], '45');
    expect(once.timers.get('71')).toEqual({ id: '71', totalMs: 90 * 60_000 });

    const twice = project(
      [asEvent(start, '256', ms(t0)), asEvent(stop, '256', ms(t1)), asEvent(again, '256', ms(t1) + 5_000)],
      '45'
    );
    expect(twice.timers.get('71')?.totalMs).toBe(90 * 60_000);
  });
});

describe('closeFiniapruval shadow jobs (A2 batch 3)', () => {
  const params = { finiapruvalId: 'F9', projectId: '45', vote: true };

  it('a vote that does not close signs mission.approve.vote only, on the standing round', () => {
    const jobs = derive(s2bShadowJobs.closeFiniapruval(params, { success: true, closed: false, round: 2 }));
    expect(jobs).toHaveLength(1);
    expect(jobs[0]?.action).toBe('mission.approve.vote');
    expect(jobs[0]?.subject).toEqual({ type: 'finiapruval', id: 'F9' });
    expect(jobs[0]?.predicate).toMatchObject({ what: true, order: 2 });
  });

  it('the closing yes on a finish approval also signs mission.approve — payee, no amount', () => {
    const jobs = derive(s2bShadowJobs.closeFiniapruval(params, {
      success: true, closed: true, isTimerSave: false, round: 0, missionStageId: 'mb-3', payee: '258'
    }));
    expect(jobs.map((j) => j?.action)).toEqual(['mission.approve.vote', 'mission.approve']);
    expect(jobs[1]?.subject).toEqual({ type: 'mission', id: 'mb-3' });
    expect(jobs[1]?.predicate).toEqual({ payee: '258', finiapruvalId: 'F9' });
    expect((jobs[1]?.predicate as Record<string, unknown>).amount).toBeUndefined();
  });

  it('an hours approval (timer save) closes without mission.approve', () => {
    const jobs = s2bShadowJobs.closeFiniapruval(params, {
      success: true, closed: true, isTimerSave: true, round: 0, missionStageId: 'mb-3', payee: '258'
    });
    expect(jobs.map((j) => j.spec.action)).toEqual(['mission.approve.vote']);
  });

  it('held for the customer, already archived, or failed: no approval, and nothing at all when nothing was recorded', () => {
    const held = s2bShadowJobs.closeFiniapruval(params, { success: true, closed: false, round: 1, isTimerSave: false });
    expect(held.map((j) => j.spec.action)).toEqual(['mission.approve.vote']);
    expect(s2bShadowJobs.closeFiniapruval(params, { success: true, alreadyArchived: true })).toEqual([]);
    expect(s2bShadowJobs.closeFiniapruval(params, {})).toEqual([]);
    expect(s2bShadowJobs.closeFiniapruval({ vote: true }, { success: true, closed: false })).toEqual([]);
  });

  it('through the reducers: the mission is approved, the payee joins, balances do not move', () => {
    const create = derive(s2bShadowJobs.createMission(
      { projectId: '45', missionName: 'build', nhours: 10, valph: 50 },
      { missionId: '77', createdEntityId: 'mb-3', createdEntityType: 'mesimabetahalich' }
    ))[0];
    const complete = derive(s2bShadowJobs.completeMission({ missionId: 'mb-3', hoursdon: 10 }, { projectId: '45' }))[0];
    const [vote258, ] = derive(s2bShadowJobs.closeFiniapruval(params, { success: true, closed: false, round: 0 }));
    const [vote261, approve] = derive(s2bShadowJobs.closeFiniapruval(params, {
      success: true, closed: true, isTimerSave: false, round: 0, missionStageId: 'mb-3', payee: '258'
    }));

    const state = project([
      asEvent(create, '258', 1),
      asEvent(complete, '258', 2),
      asEvent(vote258, '258', 3),
      asEvent(vote261, '261', 4),
      asEvent(approve, '261', 5)
    ], '45');

    expect(state.missions.get('77')).toMatchObject({ state: 'approved', approval: { by: '261', ts: 5 } });
    expect(state.members.has('258')).toBe(true);
    expect(state.balances.size).toBe(0);
    const tally = [...state.stageVotes.values()].find((v) => v.subjectType === 'finiapruval');
    expect(tally?.subjectId).toBe('F9');
    expect([...tally!.votes.keys()].sort()).toEqual(['258', '261']);
  });
});

describe('counterFiniapruval shadow job (F3 batch 2)', () => {
  const params = { finiapruvalId: 'F9', projectId: '45', hours: 6, note: 'two sessions overlap' };
  const result = { success: true, data: { finiapruvalId: 'F9', hours: 6, from: 8, order: 3 } };

  it("signs the proposer's yes on the new round, with the why Strapi stored", () => {
    const [ev] = derive(s2bShadowJobs.counterFiniapruval(params, result));
    expect(ev?.action).toBe('mission.approve.vote');
    expect(ev?.subject).toEqual({ type: 'finiapruval', id: 'F9' });
    expect(ev?.predicate).toEqual({ what: true, why: '⇄ 8→6 | two sessions overlap', order: 3 });
  });

  it('reads the bare handler result too, and signs nothing when the counter failed', () => {
    expect(s2bShadowJobs.counterFiniapruval(params, result.data)).toHaveLength(1);
    expect(s2bShadowJobs.counterFiniapruval(params, { success: false })).toEqual([]);
    expect(s2bShadowJobs.counterFiniapruval(params, { success: true, data: { finiapruvalId: 'F9' } })).toEqual([]);
    expect(s2bShadowJobs.counterFiniapruval({ ...params, note: undefined }, result)).toEqual([]);
  });

  it("through the reducers: the counter is the proposer's vote on the tally, beside the earlier round", () => {
    const [first] = derive(s2bShadowJobs.closeFiniapruval(
      { finiapruvalId: 'F9', projectId: '45', vote: true }, { success: true, closed: false, round: 2 }
    ));
    const [counter] = derive(s2bShadowJobs.counterFiniapruval(params, result));
    const state = project([asEvent(first, '258', 1), asEvent(counter, '261', 2)], '45');
    const tally = [...state.stageVotes.values()].find((v) => v.subjectType === 'finiapruval');
    expect([...tally!.votes.keys()].sort()).toEqual(['258', '261']);
  });
});

describe('vote shadow jobs (A2 batch 4)', () => {
  it('voteOnPendm signs pendm.vote in the exact addVote shape, on the server round', () => {
    const [ev] = derive(s2bShadowJobs.voteOnPendm(
      { pendId: '900', projectId: '45', what: false, why: 'too many hours' },
      { id: '900', consensus: false, order: 2 }
    ));
    expect(ev?.action).toBe('pendm.vote');
    expect(ev?.subject).toEqual({ type: 'pend', id: '900' });
    expect(ev?.predicate).toEqual({ what: false, why: 'too many hours', order: 2 });
    expect(s2bShadowJobs.voteOnPendm({ pendId: '900' }, {})).toEqual([]);
  });

  it('a unanimous pendm.vote yes moves the pend mission to inProgress', () => {
    const create = derive(s2bShadowJobs.createMission(
      { projectId: '45', missionName: 'build' },
      { missionId: '77', createdEntityId: '900', createdEntityType: 'pendm' }
    ))[0];
    const yes = () => derive(s2bShadowJobs.voteOnPendm({ pendId: '900', projectId: '45', what: true }, { order: 0 }))[0];
    const state = project([
      asEvent(create, '256', 1),
      asEvent(yes(), '256', 2),
      asEvent(yes(), '258', 3)
    ], '45');
    // members are empty in this chain, so every vote seen being yes is unanimity
    expect(state.missions.get('77')?.state).toBe('inProgress');
  });

  it('voteOnDecision signs decision.vote yes with the round the server returned', () => {
    const [ev] = derive(s2bShadowJobs.voteOnDecision(
      { decisionId: 'D3', projectId: '45', kind: 'archiveObject' },
      { decisionId: 'D3', kind: 'archiveObject', order: 1, consensus: false }
    ));
    expect(ev?.action).toBe('decision.vote');
    expect(ev?.subject).toEqual({ type: 'decision', id: 'D3' });
    expect(ev?.predicate).toMatchObject({ what: true, order: 1 });

    const [generic] = derive(s2bShadowJobs.voteOnDecision({ decisionId: 'D4', kind: 'pic' }, { consensus: false }));
    expect(generic?.predicate).toMatchObject({ what: true, order: 0 });
  });

  it('voteOnDecision leaves saleClaim to its call site (no double signer)', () => {
    expect(s2bShadowJobs.voteOnDecision({ decisionId: 'D5', kind: 'saleClaim' }, { consensus: false })).toEqual([]);
  });
});

describe('settings shadow jobs (A2b)', () => {
  it('a rikma of one: every amend the edit made is a project.amend', () => {
    const jobs = derive(s2bShadowJobs.updateProjectDetails({ projectId: '45' }, {
      projectName: 'n',
      amends: [{ path: 'name', value: 'n' }, { path: 'restime', value: 'feh' }, { path: 'nope', value: 1 }]
    }));
    expect(jobs.map((j) => j?.predicate)).toEqual([
      { path: 'name', value: 'n', order: 'name#direct' },
      { path: 'restime', value: 'feh', order: 'restime#direct' }
    ]);
    expect(jobs[0]?.subject).toEqual({ type: 'project', id: '45' });
  });

  it('a proposal is decision.create + the proposer yes, and no amend yet', () => {
    const jobs = derive(s2bShadowJobs.updateProjectDetails({ projectId: '45' }, {
      decisionsCreated: 1,
      decisions: [{ kind: 'name', id: 'D1', path: 'name', value: 'הגינה' }],
      amends: []
    }));
    expect(jobs.map((j) => j?.action)).toEqual(['decision.create', 'decision.vote']);
    expect(jobs[0]?.predicate).toEqual({ kind: 'name', ref: 'name', value: 'הגינה' });
    expect(jobs[1]?.predicate).toMatchObject({ what: true, order: 0 });
  });

  it('the yes that closes it signs project.amend with the Decision id', () => {
    const jobs = derive(s2bShadowJobs.voteOnDecision(
      { decisionId: 'D1', projectId: '45', kind: 'name' },
      { decisionId: 'D1', consensus: true, kind: 'name', amend: { path: 'name', value: 'הגינה' } }
    ));
    expect(jobs.map((j) => j?.action)).toEqual(['decision.vote', 'project.amend']);
    expect(jobs[1]?.predicate).toEqual({ path: 'name', value: 'הגינה', decisionId: 'D1', order: 'name#D1' });

    // a vote that does not close it signs the vote only
    expect(s2bShadowJobs.voteOnDecision({ decisionId: 'D1', kind: 'name' }, { consensus: false })).toHaveLength(1);
  });

  it('through the reducers: proposal, votes, amend → the setting', () => {
    const [create, ownYes] = derive(s2bShadowJobs.updateProjectDetails({ projectId: '45' }, {
      decisions: [{ kind: 'name', id: 'D1', path: 'name', value: 'הגינה' }]
    }));
    const [otherYes, amend] = derive(s2bShadowJobs.voteOnDecision(
      { decisionId: 'D1', projectId: '45', kind: 'name' },
      { consensus: true, amend: { path: 'name', value: 'הגינה' } }
    ));
    const state = project(
      [asEvent(create, '256', 1), asEvent(ownYes, '256', 2), asEvent(otherYes, '258', 3), asEvent(amend, '258', 4)],
      '45'
    );
    expect(state.settings.get('name')).toBe('הגינה');
    expect(state.decisions.get('D1')).toMatchObject({ kind: 'name', ref: 'name' });
    expect(state.stageVotes.get('decision:D1')?.approved).toBe(true);
  });
});
