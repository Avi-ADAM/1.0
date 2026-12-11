import { describe, it, expect, vi, beforeEach } from 'vitest';

const h = vi.hoisted(() => ({
  pre: vi.fn(),
  send: vi.fn(),
  weave: vi.fn(),
  mission: vi.fn()
}));

vi.mock('$env/dynamic/private', () => ({ env: {} }));
vi.mock('$lib/server/opportunities/strapi', () => ({ strapiExec: () => async () => ({}) }));
vi.mock('$lib/server/matching/engine', () => ({ invitePartnerToOpenEntities: vi.fn() }));
vi.mock('./createWeave.js', () => ({ createWeaveConfig: { graphqlOperation: h.weave } }));
vi.mock('./createMission.js', () => ({ createMissionConfig: { graphqlOperation: h.mission } }));
vi.mock('$lib/server/discovery/people', () => ({
  precheckInvite: h.pre,
  sendInvite: h.send,
  peopleForMe: vi.fn(),
  passPerson: vi.fn(),
  inviteTargets: vi.fn(),
  incomingInvites: vi.fn(),
  setIncomingStatus: vi.fn(),
  draftContext: vi.fn(),
  outreachReady: vi.fn(),
  invitablePerson: vi.fn(),
  NOTE_MAX: 1000
}));

import { foundRikmaWithPartnerConfig } from './discoveryActions';

const ctx: any = { userId: '7', lang: 'he', fetch: globalThis.fetch, jwt: 'j' };
const run = (p: Record<string, any>) =>
  (foundRikmaWithPartnerConfig.graphqlOperation as any)(
    { personId: '20', projectName: 'Studio', missionName: 'UX', nhours: 10, valph: 100, note: 'hi', ...p },
    ctx,
    { strapi: {} }
  );

beforeEach(() => {
  for (const f of Object.values(h)) f.mockReset();
  h.weave.mockResolvedValue({ data: { projectId: '5' } });
  h.mission.mockResolvedValue({ data: { createdEntityType: 'openMission', createdEntityId: '50' } });
});

describe('foundRikmaWithPartner', () => {
  it('a refusal leaves no rikma behind', async () => {
    h.pre.mockResolvedValue({ ok: false, code: 'CAPPED', reason: 'samePerson', message: '' });
    const r = await run({});
    expect(r.data).toMatchObject({ sent: false, code: 'CAPPED', reason: 'samePerson' });
    expect(h.weave).not.toHaveBeenCalled();
    expect(h.mission).not.toHaveBeenCalled();
  });

  it('founds a rikma of mine, opens one mission, and invites to exactly it', async () => {
    h.pre.mockResolvedValue({ ok: true, queue: false });
    h.send.mockResolvedValue({ ok: true, result: 'invited', joinUrl: '' });
    const r = await run({});
    expect(h.weave.mock.calls[0][0]).toMatchObject({ projectName: 'Studio' });
    expect(h.mission.mock.calls[0][0]).toMatchObject({ projectId: '5', missionName: 'UX', nhours: 10, valph: 100 });
    // No assignee: the person offers themselves through the ordinary candidacy.
    expect(h.mission.mock.calls[0][0].assignedUserId).toBeUndefined();
    expect(h.send.mock.calls[0][1]).toMatchObject({ personId: '20', projectId: '5', missionIds: ['50'], note: 'hi' });
    expect(r.data).toEqual({ ready: true, sent: true, result: 'invited', projectId: '5', openMissionId: '50' });
  });

  it('says so when the mission did not open, and keeps the rikma', async () => {
    h.pre.mockResolvedValue({ ok: true, queue: false });
    h.mission.mockRejectedValue(new Error('boom'));
    const r = await run({});
    expect(r.data).toMatchObject({ sent: false, code: 'MISSION_FAILED', projectId: '5' });
    expect(h.send).not.toHaveBeenCalled();
  });
});
