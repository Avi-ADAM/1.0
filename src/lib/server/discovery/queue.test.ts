import { describe, it, expect, beforeEach } from 'vitest';
import { deliverQueuedInvites, QUEUE_DAYS } from './queue';
import { resetOutreachReadiness, type InviteEngine } from './people';
import type { Exec } from '../opportunities/ingest';

const NOW = Date.parse('2026-12-10T12:00:00Z');
const ago = (d: number) => new Date(NOW - d * 86400_000).toISOString();

function row(id: string, over: Record<string, any> = {}) {
  return {
    id,
    attributes: {
      createdAt: ago(2),
      openMissionIds: ['50'],
      openMashaabimIds: [],
      from: { data: { id: '7' } },
      to: { data: { id: '20' } },
      project: { data: { id: '5' } },
      ...over
    }
  };
}

function world(over: Record<string, any> = {}) {
  const st: Record<string, any> = {
    queued: [row('1')],
    toCount: 0,
    mode: 'passive',
    members: ['7'],
    missions: [{ id: '50', attributes: { name: 'Mobile app' } }],
    ...over
  };
  const updates: { id: string; data: any }[] = [];
  const exec: Exec = async (qid, v) => {
    switch (qid) {
      case 'outreachSchema': return { data: { outreaches: { data: [] } } };
      case 'outreachQueued': return { data: { outreaches: { data: st.queued } } };
      case 'outreachToCount': return { data: { outreaches: { meta: { pagination: { total: st.toCount } } } } };
      case 'discoveryRecipient':
        return { data: { usersPermissionsUser: { data: { id: v.id, attributes: { email: 'dani@example.com', lang: 'en', blocked: false, discovery_pref: { data: { attributes: { mode: st.mode } } } } } } } };
      case 'discoveryInviteTargets':
        return { data: { projects: { data: [{ id: '5', attributes: { projectName: 'Gefen', user_1s: { data: st.members.map((id: string) => ({ id })) }, open_missions: { data: st.missions }, open_mashaabims: { data: [] } } }] } } };
      case 'outreachUpdate': updates.push(v as any); return { data: { updateOutreach: { data: { id: v.id } } } };
    }
    throw new Error('unexpected ' + qid);
  };
  const sent: any[] = [];
  const langs: (string | null)[] = [];
  const engineFor = (r: { lang: string | null }): InviteEngine => {
    langs.push(r.lang);
    return async (email, targets, name, meta) => {
      sent.push({ email, targets, name, meta });
      return { result: st.engineResult ?? 'invited', joinUrl: '' };
    };
  };
  return { exec, engineFor, updates, sent, langs, st };
}

beforeEach(() => resetOutreachReadiness());

describe('deliverQueuedInvites', () => {
  it("delivers when the week has room, in the recipient's language, and stamps sentAt", async () => {
    const w = world();
    expect(await deliverQueuedInvites(w.exec, w.engineFor, NOW)).toEqual({ ready: true, delivered: 1, waiting: 0, expired: 0 });
    expect(w.sent[0]).toMatchObject({ email: 'dani@example.com', name: 'Gefen', meta: { invitedBy: '7', projectId: '5' } });
    expect(w.langs).toEqual(['en']);
    expect(w.updates[0]).toEqual({
      id: '1',
      data: { status: 'sent', sentAt: new Date(NOW).toISOString(), inviteResult: 'invited', openMissionIds: ['50'], openMashaabimIds: [] }
    });
  });

  it('waits while the week is still full, and never delivers past it in one run', async () => {
    expect(await deliverQueuedInvites(world({ toCount: 3 }).exec, world({ toCount: 3 }).engineFor, NOW)).toMatchObject({ delivered: 0, waiting: 1 });
    const w = world({ toCount: 2, queued: [row('1'), row('2', { from: { data: { id: '8' } } })] });
    const r = await deliverQueuedInvites(w.exec, w.engineFor, NOW);
    expect(r).toMatchObject({ delivered: 1, waiting: 1 });
  });

  it('expires what can no longer go: too old, closed, joined, taken, or the sender left', async () => {
    const cases = [
      world({ queued: [row('1', { createdAt: ago(QUEUE_DAYS + 1) })] }),
      world({ mode: 'off' }),
      world({ members: ['7', '20'] }),
      world({ missions: [] }),
      // the sender is no longer in rikma 6 (their targets list does not have it)
      world({ queued: [row('1', { project: { data: { id: '6' } } })] })
    ];
    for (const w of cases) {
      expect(await deliverQueuedInvites(w.exec, w.engineFor, NOW)).toMatchObject({ delivered: 0, expired: 1 });
      expect(w.sent).toHaveLength(0);
      expect(w.updates[0].data).toEqual({ status: 'expired' });
    }
  });

  it('sends only what is still open', async () => {
    const w = world({ queued: [row('1', { openMissionIds: ['50', '51'] })] });
    await deliverQueuedInvites(w.exec, w.engineFor, NOW);
    expect(w.sent[0].targets.openMissions).toEqual([{ id: '50', name: 'Mobile app' }]);
    expect(w.updates[0].data.openMissionIds).toEqual(['50']);
  });

  it('a rate-limited engine leaves it queued', async () => {
    const w = world({ engineResult: 'rateLimited' });
    expect(await deliverQueuedInvites(w.exec, w.engineFor, NOW)).toMatchObject({ delivered: 0, waiting: 1, expired: 0 });
    expect(w.updates).toHaveLength(0);
  });
});
