// V1 of PLAN_VALUE_LEDGER: a yes on work hours signs the hours, the value of an
// hour and the amount — and only the ones the member's own screen showed.
import { describe, expect, it } from 'vitest';
import { deriveConsentEventFromAction } from '$lib/client/shadowSign';
import { canonicalize } from '$lib/crypto/canonical';
import { workValue } from '$lib/timers/precision';
import { s2bShadowJobs } from './s2b';
import { agreedTerms, finishTerms, workTerms } from './workTerms';

const sign = (key: string, params: any, result: any, shown?: any) =>
  s2bShadowJobs[key](params, result, shown).map((j) => deriveConsentEventFromAction(j.spec, j.params));

describe('workTerms', () => {
  it('whole minutes, and the amount the books will hold — in agorot', () => {
    expect(workTerms(1.5, 80)).toEqual({ minutes: 90, perhour: 80, amount: '12000' });
    expect(workTerms(0.333333, 100)).toEqual({ minutes: 20, perhour: 100, amount: '3333' });
    // the seconds of a legacy approval are no one's claim (precision.ts)
    expect(workTerms(15.0013, 150)).toEqual({ minutes: 900, perhour: 150, amount: '225000' });
    for (const [h, r] of [[7.25, 62.5], [0.016667, 119.9], [173.483333, 57.142857]]) {
      expect(Number(workTerms(h, r)!.amount)).toBe(Math.round(workValue(h, r) * 100));
    }
  });

  it('zero is a number; a missing one is not', () => {
    expect(workTerms(0, 80)).toEqual({ minutes: 0, perhour: 80, amount: '0' });
    expect(workTerms(2, 0)).toEqual({ minutes: 120, perhour: 0, amount: '0' });
    for (const bad of [undefined, null, '', NaN, -1, 'x']) {
      expect(workTerms(bad, 80)).toBeNull();
      expect(workTerms(2, bad)).toBeNull();
    }
  });

  it('a finish signs the remainder, never more than the member reported', () => {
    const shown = { hours: 10, perhour: 80 };
    expect(finishTerms(shown, { hours: 0, perhour: 80 })?.minutes).toBe(0);
    expect(finishTerms(shown, { hours: 4, perhour: 80 })?.amount).toBe('32000');
    expect(finishTerms(shown, { hours: 11, perhour: 80 })).toBeUndefined();
    expect(finishTerms(shown, { hours: 4, perhour: 90 })).toBeUndefined();
    expect(agreedTerms(shown, { hours: 4, perhour: 80 })).toBeUndefined();
  });
});

describe('what each action signs', () => {
  const terms = { minutes: 300, perhour: 100, amount: '50000' };
  const params = { finiapruvalId: 'F9', projectId: '45', vote: true };
  const recorded = { success: true, closed: false, round: 1, terms: { hours: 5, perhour: 100 } };

  it('a vote signs the numbers on the card', () => {
    const [ev] = sign('closeFiniapruval', params, recorded, { hours: 5, perhour: 100 });
    expect(ev?.predicate).toMatchObject({ what: true, order: 1, terms });
  });

  it('the version changed under the card: the vote is signed, the number is not', () => {
    const [ev] = sign('closeFiniapruval', params, recorded, { hours: 8, perhour: 100 });
    expect(ev?.predicate).toMatchObject({ what: true, order: 1 });
    expect(ev?.predicate?.terms).toBeUndefined();
  });

  it('without terms the signed bytes are exactly those of a vote from before V1', () => {
    const [ev] = sign('closeFiniapruval', params, { success: true, closed: false, round: 1 });
    expect(canonicalize(ev!.predicate as any)).toBe('{"order":1,"what":true}');
  });

  it('a counter signs the hours its writer typed, at the value on the card', () => {
    const data = { finiapruvalId: 'F9', hours: 5, from: 8, order: 2, terms: { hours: 5, perhour: 100 } };
    const p = { finiapruvalId: 'F9', projectId: '45', hours: 5, note: 'two sessions overlap' };
    expect(sign('counterFiniapruval', p, { success: true, data }, { perhour: 100 })[0]?.predicate).toMatchObject({ order: 2, terms });
    expect(sign('counterFiniapruval', p, { success: true, data })[0]?.predicate?.terms).toBeUndefined();
  });

  it.each([
    ['timerSave', { projectId: '45', timerId: '7' }, {}],
    ['logShiftHours', { assignmentId: '3' }, { projectId: '45' }],
    ['claimGithubWork', { projectId: '45' }, {}]
  ])('%s: the reporter says yes to their own report, on round 0', (key, p, extra) => {
    const result = { ...extra, finiapruvalId: 'F9', terms: { hours: 5, perhour: 100 } };
    const jobs = s2bShadowJobs[key](p, result, { hours: 5, perhour: 100 });
    expect(jobs.map((j) => j.params.projectId)).toEqual(['45']);
    const [ev] = sign(key, p, result, { hours: 5, perhour: 100 });
    expect(ev).toMatchObject({
      action: 'mission.approve.vote',
      subject: { type: 'finiapruval', id: 'F9' },
      predicate: { what: true, order: 0, terms }
    });
    // a rikma of one, or a timer that was already saved: no approval was opened
    expect(sign(key, p, { ...extra, finiapruvalId: null, terms: result.terms })).toEqual([]);
  });

  it('completeMission: the completion, and the yes on the approval it opened', () => {
    const base = { projectId: '45', createdId: 'F9', terms: { hours: 0, perhour: 100 } };
    const p = { missionId: 'mb-3', hoursdon: 5, why: 'done' };
    const evs = sign('completeMission', p, { ...base, createdType: 'finiapruval' }, { hours: 5, perhour: 100 });
    expect(evs.map((e) => e?.action)).toEqual(['mission.complete', 'mission.approve.vote']);
    expect(evs[1]?.predicate).toMatchObject({ order: 0, terms: { minutes: 0, perhour: 100, amount: '0' } });
    expect(sign('completeMission', p, { ...base, createdType: 'finnishedMission' })).toHaveLength(1);
  });
});
