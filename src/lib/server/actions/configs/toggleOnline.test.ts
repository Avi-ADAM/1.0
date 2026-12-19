import { describe, it, expect } from 'vitest';
import { availableUntilFrom, DEFAULT_AVAILABLE_MINUTES, MAX_AVAILABLE_MINUTES } from './toggleOnline';

const NOW = Date.UTC(2026, 9, 26, 9, 0, 0);
const minutesFromNow = (iso: string) => (Date.parse(iso) - NOW) / 60_000;

describe('availableUntilFrom', () => {
  it('defaults to an hour when no duration is given', () => {
    expect(minutesFromNow(availableUntilFrom(undefined, NOW))).toBe(DEFAULT_AVAILABLE_MINUTES);
    expect(DEFAULT_AVAILABLE_MINUTES).toBe(60);
  });

  it('uses the chosen duration', () => {
    expect(minutesFromNow(availableUntilFrom(240, NOW))).toBe(240);
  });

  it('never goes past 20 hours', () => {
    expect(MAX_AVAILABLE_MINUTES).toBe(1200);
    expect(minutesFromNow(availableUntilFrom(5000, NOW))).toBe(1200);
  });

  it('falls back to the default for nonsense, and floors tiny values', () => {
    expect(minutesFromNow(availableUntilFrom('abc', NOW))).toBe(60);
    expect(minutesFromNow(availableUntilFrom(-3, NOW))).toBe(60);
    expect(minutesFromNow(availableUntilFrom(1, NOW))).toBe(5);
  });
});

describe('toggleOnline meeting availability', () => {
  // A meeting as 23myUserMeeting returns it: the caller's pgishauser row,
  // linked to one meeting whose participants are `others` plus the caller.
  function setup(others: { id: string; available: boolean }[]) {
    const me = { id: 'pu-me', attributes: { available: false, users_permissions_user: { data: { id: '1', attributes: { username: 'host' } } } } };
    const participants = [
      me,
      ...others.map((o, i) => ({ id: `pu-${i}`, attributes: { available: o.available, users_permissions_user: { data: { id: o.id } } } }))
    ];
    const meeting = { id: '31', attributes: { name: 'M', available: false, pgishausers: { data: participants } } };
    const calls: { qid: string; vars: any }[] = [];
    const strapi = {
      execute: async (qid: string, vars: any) => {
        calls.push({ qid, vars });
        if (qid === '23myUserMeeting') {
          return { data: { pgishausers: { data: [{ ...me, attributes: { ...me.attributes, pgishas: { data: [meeting] } } }] } } };
        }
        return { data: {} };
      }
    };
    const notified: any[] = [];
    const notifier = { notify: async (n: any, p: any) => { notified.push({ type: n.metadata?.type, p }); } };
    return { strapi, notifier, calls, notified };
  }

  const run = async (others: { id: string; available: boolean }[]) => {
    const { toggleOnlineConfig } = await import('./toggleOnline');
    const env = setup(others);
    await (toggleOnlineConfig.graphqlOperation as any)(
      { status: true, meetingId: '31' },
      { userId: '1', jwt: 'x', lang: 'he' } as any,
      { strapi: env.strapi, notifier: env.notifier } as any
    );
    const availability = env.calls.find((c) => c.qid === 'updateMeetingAvailability');
    return { ...env, available: availability?.vars.available };
  };

  it('a host alone (with guests, who are not participants) makes the meeting available', async () => {
    const { available, notified } = await run([]);
    expect(available).toBe(true);
    // ...without telling the host "everyone is ready" about their own switch.
    expect(notified.map((n) => n.type)).not.toContain('meetingReady');
  });

  it('two participants still need both to be available', async () => {
    expect((await run([{ id: '2', available: false }])).available).toBeUndefined();
    const both = await run([{ id: '2', available: true }]);
    expect(both.available).toBe(true);
    expect(both.notified.map((n) => n.type)).toContain('meetingReady');
  });
});
