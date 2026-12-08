import { describe, it, expect } from 'vitest';
import { leavePlan, leaveMeetingConfig } from './leaveMeeting';

const pu = (id: string, userId: string) => ({
  id,
  attributes: { users_permissions_user: { data: { id: userId } } }
});
const pend = (id: string, approved = false) => ({ id, attributes: { approved } });

function meeting(users: any[], pends: any[] = [], extra: Record<string, unknown> = {}) {
  return {
    id: '31',
    attributes: { name: 'M', pgishausers: { data: users }, pgishauserpends: { data: pends }, ...extra }
  };
}

describe('leavePlan', () => {
  it('archives a meeting I am alone in, withdrawing my open invitations', () => {
    expect(leavePlan(meeting([pu('10', '1')], [pend('7'), pend('8', true)]), '1')).toEqual({
      mode: 'archive',
      mineId: '10',
      otherUserIds: [],
      pendIds: ['7']
    });
  });

  it('only leaves a meeting others are in', () => {
    const plan = leavePlan(meeting([pu('10', '1'), pu('11', '2')]), '1');
    expect(plan?.mode).toBe('leave');
    expect(plan?.mineId).toBe('10');
    expect(plan?.otherUserIds).toEqual(['2']);
  });

  it('is null for someone who is not on the meeting', () => {
    expect(leavePlan(meeting([pu('11', '2')]), '1')).toBeNull();
  });
});

describe('leaveMeeting', () => {
  async function run(m: any) {
    const calls: { qid: string; vars: any }[] = [];
    const strapi = {
      execute: async (qid: string, vars: any) => {
        calls.push({ qid, vars });
        if (qid === '59GetMeetingDetails') return { data: { pgisha: { data: m } } };
        return { data: {} };
      }
    };
    const notified: any[] = [];
    const notifier = { notify: async (_n: any, p: any) => void notified.push(p) };
    const result = await (leaveMeetingConfig.graphqlOperation as any)(
      { pgishaId: '31' },
      { userId: '1', jwt: 'x', lang: 'en' } as any,
      { strapi, notifier } as any
    );
    return { calls: calls.map((c) => c.qid), vars: calls, notified, result };
  }

  it('archives without telling anyone when I am alone', async () => {
    const { calls, notified, result } = await run(meeting([pu('10', '1')], [pend('7')]));
    expect(calls).toEqual(['59GetMeetingDetails', '488archiveMeeting', '489withdrawMeetingInvite']);
    expect(notified).toEqual([]);
    expect(result.data.mode).toBe('archive');
  });

  it('unlinks only my own row and tells the others', async () => {
    const { calls, vars, notified } = await run(meeting([pu('11', '2'), pu('10', '1')]));
    expect(calls).toEqual(['59GetMeetingDetails', '490leaveMeeting']);
    expect(vars[1].vars).toEqual({ id: '10' });
    expect(notified[0].others).toEqual(['2']);
  });

  it('refuses a live meeting', async () => {
    await expect(run(meeting([pu('10', '1')], [], { isLive: true }))).rejects.toThrow();
  });

  it('refuses someone who is not on the meeting', async () => {
    await expect(run(meeting([pu('11', '2')]))).rejects.toThrow();
  });
});
