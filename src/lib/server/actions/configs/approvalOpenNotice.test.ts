/**
 * Act 146: whoever votes on a finished mission or on a saved timer's hours
 * hears about it by email and push when the vote OPENS, with a link to it —
 * not only once silence has already approved it.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('$lib/server/archive/exec.js', () => ({ execFromContext: () => vi.fn() }));
vi.mock('$lib/server/archive/dormancyClock.js', () => ({ touchDormancy: vi.fn(async () => null) }));
// Member 9 signs through a partner rikma.
vi.mock('$lib/server/stake/quorum', () => ({
  quorumIds: vi.fn(async (_e: unknown, _p: unknown, members: string[]) => [...members, '9'])
}));

import { quorumIds } from '$lib/server/stake/quorum';
import { NotificationOrchestrator } from '$lib/server/notifications/NotificationOrchestrator';
import { timerSaveConfig } from './timerSave.js';
import { completeMissionConfig } from './completeMission.js';

const context = { userId: '7', jwt: 'jwt', lang: 'he', fetch: vi.fn() } as any;

const mission = (members: string[]) => ({
  data: {
    mesimabetahalich: {
      data: {
        id: '42',
        attributes: {
          name: 'Logo',
          perhour: 100,
          howmanyhoursalready: 2,
          project: {
            data: { id: '3', attributes: { projectName: 'Gefen', restime: 'feh', user_1s: { data: members.map((id) => ({ id })) } } }
          },
          users_permissions_user: { data: { id: '7', attributes: { username: 'Dana' } } },
          mission: { data: { id: '5' } },
          finnished_missions: { data: [] },
          finiapruvals: { data: [] }
        }
      }
    }
  }
});

/** The real orchestrator over a fake Strapi; everyone has mail, a device and telegram. */
function setup(members = ['7', '8']) {
  const strapi: any = {
    execute: vi.fn(async (qid: string, vars: any) => {
      if (qid === '110getMissionForTimerSave' || qid === '102getMesimabetahalichForFinish') return mission(members);
      if (qid === '111createFiniapruvalForTimer' || qid === '104createFiniapruval')
        return { data: { createFiniapruval: { data: { id: '77' } } } };
      if (qid === '24userJSONQue')
        return {
          data: {
            usersPermissionsUser: {
              data: {
                id: vars.uid,
                attributes: { username: `u${vars.uid}`, email: `${vars.uid}@x`, lang: 'he', telegramId: `t${vars.uid}`, machshirs: { data: [{ id: 'd', attributes: { jsoni: '{}' } }] } }
              }
            }
          }
        };
      return { data: {} };
    })
  };
  const notifier = new NotificationOrchestrator(strapi, 'http://socket.test');
  const sent: Record<'email' | 'push', { to: string[]; url: string; links: string[] }[]> = { email: [], push: [] };
  const record = (ch: 'email' | 'push') => async (users: any, n: any) => {
    sent[ch].push({ to: users.map((u: any) => u.id), url: n.metadata.url, links: n.links.map((l: any) => l.href) });
  };
  vi.spyOn(notifier.getSocketIOServer(), 'broadcastToUsers').mockResolvedValue(undefined as any);
  vi.spyOn(notifier.getTelegramService(), 'sendBulk').mockResolvedValue(undefined as any);
  vi.spyOn(notifier.getEmailService(), 'sendBulk').mockImplementation(record('email') as any);
  vi.spyOn(notifier.getPushService(), 'sendBulk').mockImplementation(record('push') as any);
  return { strapi, notifier, sent };
}

async function saveTimer(s: ReturnType<typeof setup>) {
  const params = { missionId: '42', projectId: '3', userId: '7', sessionHoursTotal: 2 };
  const result = await (timerSaveConfig.graphqlOperation as any)(params, context, s);
  await s.notifier.notify(timerSaveConfig.notification!, params, result, context);
}
const finish = (s: ReturnType<typeof setup>) =>
  (completeMissionConfig.graphqlOperation as any)({ missionId: '42', why: 'done' }, context, s);

const VOTE = '/moach/3/votes/fini/77';

describe.each([
  ['a saved timer', saveTimer],
  ['a finished mission', finish]
])('%s opens a vote', (_name, run) => {
  beforeEach(() => {
    vi.mocked(quorumIds).mockClear();
  });

  it('emails and pushes every voter but the one who opened it, with a link to the vote', async () => {
    const s = setup();
    await run(s);
    for (const ch of ['email', 'push'] as const) {
      expect(s.sent[ch]).toHaveLength(1);
      expect(s.sent[ch][0].to).toEqual(['8', '9']);
      expect(s.sent[ch][0].url).toBe(VOTE);
      expect(s.sent[ch][0].links).toContain(VOTE);
    }
  });

  it('still tells the rikma when the partner shares cannot be read', async () => {
    vi.mocked(quorumIds).mockRejectedValueOnce(new Error('ETIMEDOUT'));
    const s = setup();
    await run(s);
    expect(s.sent.email[0].to).toEqual(['8']);
    expect(s.sent.push[0].to).toEqual(['8']);
  });

  it('a rikma of one has no vote, so nothing leaves the site', async () => {
    const s = setup(['7']);
    await run(s);
    expect(s.sent).toEqual({ email: [], push: [] });
  });
});
