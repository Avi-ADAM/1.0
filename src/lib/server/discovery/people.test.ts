import { describe, it, expect, beforeEach } from 'vitest';
import { peopleForMe, sendInvite, passPerson, incomingInvites, setIncomingStatus, inviteTargets, resetOutreachReadiness, precheckInvite, invitablePerson, type InviteEngine } from './people';
import type { Exec } from '../opportunities/ingest';

const NOW = Date.parse('2026-12-10T12:00:00Z');
const ago = (h: number) => new Date(NOW - h * 3600_000).toISOString();

function world(over: Partial<Record<string, any>> = {}) {
  const st: Record<string, any> = {
    myMode: 'active',
    mySeeking: 'a mobile developer, react native',
    myOffering: 'product design',
    candidates: [
      { id: '20', mode: 'passive', seeking: 'product design partner', offering: 'mobile apps', skills: ['React Native'] },
      { id: '21', mode: 'active', seeking: 'bakery', offering: 'bread', skills: ['Baking'] },
      { id: '22', mode: 'passive', seeking: '', offering: 'react native freelance', skills: [] }
    ],
    sent: [] as any[],
    toCount: 0,
    recipient: { username: 'dani', email: 'dani@example.com', blocked: false, discovery_pref: { data: { attributes: { mode: 'passive' } } } },
    projects: [{ id: '5', attributes: { projectName: 'Gefen', user_1s: { data: [{ id: '7' }] }, open_missions: { data: [{ id: '50', attributes: { name: 'Mobile app' } }] }, open_mashaabims: { data: [] } } }],
    ...over
  };
  const calls: { qid: string; v: any }[] = [];
  const exec: Exec = async (qid, v) => {
    calls.push({ qid, v });
    switch (qid) {
      case 'outreachSchema': return { data: { outreaches: { data: [] } } };
      case 'opportunityFitProfile': return { data: { usersPermissionsUser: { data: { attributes: { skills: { data: [] }, tafkidims: { data: [] } } } } } };
      case 'discoveryPrefFor': return { data: { discoveryPrefs: { data: [{ id: '1', attributes: { mode: st.myMode, seeking: st.mySeeking, offering: st.myOffering } }] } } };
      case 'discoveryCandidates':
        return { data: { discoveryPrefs: { data: st.candidates.map((c: any) => ({ attributes: { mode: c.mode, seeking: c.seeking, offering: c.offering, user: { data: { id: c.id, attributes: { username: 'u' + c.id, skills: { data: c.skills.map((n: string) => ({ attributes: { skillName: n } })) }, tafkidims: { data: [] } } } } } })) } } };
      case 'outreachSentSince': return { data: { outreaches: { data: st.sent.map((a: any) => ({ attributes: a })) } } };
      case 'outreachToCount': return { data: { outreaches: { meta: { pagination: { total: st.toCount } } } } };
      case 'discoveryRecipient': return { data: { usersPermissionsUser: { data: st.recipient ? { id: v.id, attributes: st.recipient } : null } } };
      case 'discoveryInviteTargets': return { data: { projects: { data: st.projects } } };
      case 'outreachCreate': return { data: { createOutreach: { data: { id: '900' } } } };
      case 'outreachUpdate': return { data: { updateOutreach: { data: { id: v.id } } } };
      case 'outreachIncoming': return { data: { outreaches: { data: st.incoming ?? [] } } };
      case 'outreachOwner': return { data: { outreach: { data: st.owner ? { attributes: st.owner } : null } } };
      case 'outreachQueued': return { data: { outreaches: { data: st.queued ?? [] } } };
      case 'discoveryPerson': {
        const c = st.candidates.find((x: any) => x.id === v.id && x.mode !== 'off');
        return { data: { discoveryPrefs: { data: c ? [{ attributes: { seeking: c.seeking, offering: c.offering, user: { data: { id: c.id, attributes: { username: 'u' + c.id, skills: { data: c.skills.map((n: string) => ({ attributes: { skillName: n } })) }, tafkidims: { data: [] } } } } } }] : [] } } };
      }
    }
    throw new Error('unexpected ' + qid);
  };
  const invited: any[] = [];
  const invite: InviteEngine = async (email, targets, name, meta) => {
    invited.push({ email, targets, name, meta });
    return { result: 'invited', joinUrl: 'https://www.1lev1.com/project/5/join' };
  };
  return { st, exec, calls, invite, invited };
}

beforeEach(() => resetOutreachReadiness());

describe('peopleForMe', () => {
  it('suggests only who brings what I seek, best first, and never says their email', async () => {
    const { exec } = world();
    const r = await peopleForMe('7', exec, NOW);
    expect(r.ok && r.state).toBe('ready');
    const ids = r.ok ? r.people.map((p) => p.id) : [];
    expect(ids[0]).toBe('20'); // two-way fit beats one-way
    expect(ids).not.toContain('21');
    expect(JSON.stringify(r)).not.toMatch(/@/);
  });

  it('shows nothing until I switch to active, and asks for a brief first', async () => {
    expect(await peopleForMe('7', world({ myMode: 'passive' }).exec, NOW)).toEqual({ ok: true, state: 'off', people: [] });
    expect(await peopleForMe('7', world({ mySeeking: '' }).exec, NOW)).toEqual({ ok: true, state: 'needBrief', people: [] });
  });

  it('someone I invited or passed leaves my suggestions', async () => {
    const { exec } = world({ sent: [{ kind: 'pass', to: { data: { id: '20' } }, createdAt: ago(1) }] });
    const r = await peopleForMe('7', exec, NOW);
    expect(r.ok && r.people.map((p) => p.id)).not.toContain('20');
  });
});

describe('sendInvite', () => {
  const input = { personId: '20', projectId: '5', missionIds: ['50'], note: ' Hi <b>Dani</b> ' };

  it('sends through the invite engine and records the outreach', async () => {
    const { exec, calls, invite, invited } = world();
    const r = await sendInvite('7', input, exec, invite, NOW);
    expect(r).toEqual({ ok: true, result: 'invited', joinUrl: 'https://www.1lev1.com/project/5/join' });
    expect(invited[0]).toMatchObject({ email: 'dani@example.com', name: 'Gefen', meta: { invitedBy: '7', projectId: '5' } });
    expect(invited[0].targets.openMissions).toEqual([{ id: '50', name: 'Mobile app' }]);
    const row = calls.find((c) => c.qid === 'outreachCreate')!.v.data;
    expect(row).toMatchObject({ from: '7', to: '20', project: '5', kind: 'invite', status: 'sent', inviteResult: 'invited', openMissionIds: ['50'] });
  });

  it('only to someone who opted in, never to myself', async () => {
    const off = world({ recipient: { email: 'x@y.z', discovery_pref: { data: { attributes: { mode: 'off' } } } } });
    expect(await sendInvite('7', input, off.exec, off.invite, NOW)).toMatchObject({ code: 'NOT_OPEN' });
    expect(off.invited).toHaveLength(0);
    const nopref = world({ recipient: { email: 'x@y.z', discovery_pref: { data: null } } });
    expect(await sendInvite('7', input, nopref.exec, nopref.invite, NOW)).toMatchObject({ code: 'NOT_OPEN' });
    const w = world();
    expect(await sendInvite('7', { ...input, personId: '7' }, w.exec, w.invite, NOW)).toMatchObject({ code: 'NOT_FOUND' });
  });

  it('only to a rikma I belong to, and only what is open in it', async () => {
    const w = world();
    expect(await sendInvite('7', { ...input, projectId: '99' }, w.exec, w.invite, NOW)).toMatchObject({ code: 'NOT_YOUR_RIKMA' });
    expect(await sendInvite('7', { ...input, missionIds: ['51'] }, w.exec, w.invite, NOW)).toMatchObject({ code: 'BAD_ITEMS' });
    expect(w.invited).toHaveLength(0);
  });

  it('respects the caps: same person and the pause', async () => {
    const same = world({ sent: [{ kind: 'invite', status: 'seen', to: { data: { id: '20' } }, createdAt: ago(48) }] });
    expect(await sendInvite('7', input, same.exec, same.invite, NOW)).toMatchObject({ code: 'CAPPED', reason: 'samePerson' });
    const missed = Array.from({ length: 5 }, (_, i) => ({ kind: 'invite', status: i < 3 ? 'notRelevant' : 'seen', to: { data: { id: String(30 + i) } }, createdAt: ago(100) }));
    const paused = world({ sent: missed });
    expect(await sendInvite('7', input, paused.exec, paused.invite, NOW)).toMatchObject({ code: 'CAPPED', reason: 'paused' });
    expect([same, paused].every((w) => w.invited.length === 0)).toBe(true);
  });

  it("a full week queues the invitation: no email, nothing they can see", async () => {
    const full = world({ toCount: 3 });
    expect(await sendInvite('7', input, full.exec, full.invite, NOW)).toEqual({ ok: true, result: 'queued', joinUrl: '' });
    expect(full.invited).toHaveLength(0);
    const row = full.calls.find((c) => c.qid === 'outreachCreate')!.v.data;
    expect(row).toMatchObject({ status: 'queued', openMissionIds: ['50'] });
    expect(row.sentAt).toBeUndefined();
  });

  it('the pause weighs only invitations that reached someone', async () => {
    const waited = Array.from({ length: 5 }, (_, i) => ({ kind: 'invite', status: i < 3 ? 'expired' : 'seen', to: { data: { id: String(30 + i) } }, createdAt: ago(100) }));
    const w = world({ sent: waited });
    expect(await sendInvite('7', input, w.exec, w.invite, NOW)).toMatchObject({ ok: true, result: 'invited' });
  });

  it('a sent invitation carries sentAt, which the recipient cap counts', async () => {
    const w = world();
    await sendInvite('7', input, w.exec, w.invite, NOW);
    expect(w.calls.find((c) => c.qid === 'outreachCreate')!.v.data.sentAt).toBe(new Date(NOW).toISOString());
  });

  it('does not record an invitation the engine did not send', async () => {
    const w = world();
    const r = await sendInvite('7', input, w.exec, async () => ({ result: 'rateLimited', joinUrl: '' }), NOW);
    expect(r).toMatchObject({ code: 'INVITE_FAILED' });
    expect(w.calls.some((c) => c.qid === 'outreachCreate')).toBe(false);
  });
});

describe('the rest', () => {
  it('a pass is a quiet row, never to myself', async () => {
    const w = world();
    expect(await passPerson('7', '20', w.exec, NOW)).toEqual({ ok: true });
    expect(w.calls.at(-1)!.v.data).toEqual({ from: '7', to: '20', kind: 'pass', status: 'sent' });
    expect(await passPerson('7', '7', w.exec, NOW)).toMatchObject({ code: 'NOT_FOUND' });
  });

  it('invite targets never carry member ids to the client', async () => {
    const t = await inviteTargets('7', world().exec);
    expect(t).toEqual([{ id: '5', name: 'Gefen', missions: [{ id: '50', name: 'Mobile app' }], resources: [] }]);
  });

  it('reading my invitations marks the new ones seen', async () => {
    const w = world({ incoming: [{ id: '1', attributes: { status: 'sent', note: 'hi', from: { data: { id: '9', attributes: { username: 'noa' } } }, project: { data: { id: '5', attributes: { projectName: 'Gefen' } } }, openMissionIds: ['50'] } }] });
    const r = await incomingInvites('20', w.exec, NOW);
    expect(r.ok && r.rows[0]).toMatchObject({ from: { username: 'noa' }, project: { name: 'Gefen' }, items: 1, status: 'sent' });
    expect(w.calls.find((c) => c.qid === 'outreachUpdate')!.v).toEqual({ id: '1', data: { status: 'seen' } });
  });

  it('only the recipient labels an invitation', async () => {
    const mine = world({ owner: { kind: 'invite', to: { data: { id: '20' } } } });
    expect(await setIncomingStatus('20', '1', 'notRelevant', mine.exec, NOW)).toEqual({ ok: true, id: '1', status: 'notRelevant' });
    expect(await setIncomingStatus('21', '1', 'notRelevant', mine.exec, NOW)).toMatchObject({ code: 'NOT_FOUND' });
    expect(await setIncomingStatus('20', '1', 'accepted', mine.exec, NOW)).toMatchObject({ code: 'BAD_STATUS' });
  });
});

describe('stage 4b', () => {
  it('precheck answers before anything is created, and a full week is a queue, not a no', async () => {
    expect(await precheckInvite('7', '20', world().exec, NOW)).toEqual({ ok: true, queue: false });
    expect(await precheckInvite('7', '20', world({ toCount: 3 }).exec, NOW)).toEqual({ ok: true, queue: true });
    const off = world({ recipient: { email: 'x@y.z', discovery_pref: { data: { attributes: { mode: 'off' } } } } });
    expect(await precheckInvite('7', '20', off.exec, NOW)).toMatchObject({ code: 'NOT_OPEN' });
    const same = world({ sent: [{ kind: 'invite', status: 'queued', to: { data: { id: '20' } }, createdAt: ago(2) }] });
    expect(await precheckInvite('7', '20', same.exec, NOW)).toMatchObject({ code: 'CAPPED', reason: 'samePerson' });
  });

  it('a prepared link shows only someone open to invitations, and never an email', async () => {
    const r = await invitablePerson('7', '20', world().exec, NOW);
    expect(r).toMatchObject({ ok: true, person: { id: '20', username: 'u20', skills: ['React Native'] } });
    expect(JSON.stringify(r)).not.toMatch(/@/);
    expect(await invitablePerson('7', '99', world().exec, NOW)).toMatchObject({ code: 'NOT_FOUND' });
    expect(await invitablePerson('7', '7', world().exec, NOW)).toMatchObject({ code: 'NOT_FOUND' });
  });
});
