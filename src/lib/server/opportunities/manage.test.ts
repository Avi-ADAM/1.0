import { describe, it, expect, beforeEach } from 'vitest';
import { setOpportunityStatus, saveDiscoveryPrefs, getDiscoveryPrefs, setOpportunityFeedback } from './manage';
import { resetReadiness, type Exec } from './ingest';

function fakeExec(owner: string | null, prefs: any = null) {
  const calls: { qid: string; v: any }[] = [];
  const exec: Exec = async (qid, v) => {
    calls.push({ qid, v });
    if (qid === 'opportunitiesSchema') return { data: { opportunities: { data: [] } } };
    if (qid === 'opportunityOwner')
      return { data: { opportunity: { data: owner == null ? null : { id: v.id, attributes: { importedBy: { data: { id: owner } } } } } } };
    if (qid === 'opportunityUpdate') return { data: { updateOpportunity: { data: { id: v.id } } } };
    if (qid === 'discoveryPrefFor') return { data: { discoveryPrefs: { data: prefs ? [prefs] : [] } } };
    if (qid === 'discoveryPrefCreate') return { data: { createDiscoveryPref: { data: { id: '9' } } } };
    if (qid === 'discoveryPrefUpdate') return { data: { updateDiscoveryPref: { data: { id: v.id } } } };
    throw new Error('unexpected ' + qid);
  };
  return { exec, calls };
}

beforeEach(() => resetReadiness());

describe('setOpportunityStatus', () => {
  it('moves the owner\'s own item', async () => {
    const { exec, calls } = fakeExec('7');
    const r = await setOpportunityStatus('7', '12', 'saved', exec);
    expect(r).toEqual({ ok: true, id: '12', status: 'saved' });
    expect(calls.find((c) => c.qid === 'opportunityUpdate')?.v).toEqual({ id: '12', data: { status: 'saved' } });
  });

  it('someone else\'s item reads as not found and nothing is written', async () => {
    const { exec, calls } = fakeExec('8');
    const r = await setOpportunityStatus('7', '12', 'archived', exec);
    expect(r).toMatchObject({ ok: false, code: 'NOT_FOUND' });
    expect(calls.some((c) => c.qid === 'opportunityUpdate')).toBe(false);
  });

  it('a missing item and a malformed id read the same', async () => {
    expect(await setOpportunityStatus('7', '12', 'saved', fakeExec(null).exec)).toMatchObject({ code: 'NOT_FOUND' });
    expect(await setOpportunityStatus('7', '12 or 1=1', 'saved', fakeExec('7').exec)).toMatchObject({ code: 'NOT_FOUND' });
  });

  it('converted is not the member\'s to set by hand', async () => {
    const { exec, calls } = fakeExec('7');
    expect(await setOpportunityStatus('7', '12', 'converted', exec)).toMatchObject({ ok: false, code: 'BAD_STATUS' });
    expect(calls).toHaveLength(0);
  });
});

describe('discovery prefs', () => {
  it('creates a row for the caller the first time, cleaned', async () => {
    const { exec, calls } = fakeExec(null);
    const r = await saveDiscoveryPrefs('7', { mode: 'passive', seeking: ' UX work ', compensationAccept: ['equity', 'x'] }, exec);
    expect(r.ok).toBe(true);
    const create = calls.find((c) => c.qid === 'discoveryPrefCreate');
    expect(create?.v.data).toMatchObject({ user: '7', mode: 'passive', seeking: 'UX work', compensationAccept: ['equity'] });
  });

  it('updates the existing row and never re-points it at another user', async () => {
    const { exec, calls } = fakeExec(null, { id: '3', attributes: { mode: 'off' } });
    await saveDiscoveryPrefs('7', { mode: 'active' }, exec);
    const upd = calls.find((c) => c.qid === 'discoveryPrefUpdate');
    expect(upd?.v.id).toBe('3');
    expect(upd?.v.data.user).toBeUndefined();
    expect(calls.some((c) => c.qid === 'discoveryPrefCreate')).toBe(false);
  });

  it('reads null before anything was saved', async () => {
    expect(await getDiscoveryPrefs('7', fakeExec(null).exec)).toEqual({ ok: true, prefs: null });
  });
});

describe('setOpportunityFeedback', () => {
  it('records the owner\'s rating with its time, and takes it back with null', async () => {
    const { exec, calls } = fakeExec('7');
    expect(await setOpportunityFeedback('7', '12', 'notRelevant', exec, 1000)).toEqual({ ok: true, id: '12', feedback: 'notRelevant' });
    expect(calls.at(-1)?.v).toEqual({ id: '12', data: { feedback: 'notRelevant', feedbackAt: new Date(1000).toISOString() } });
    await setOpportunityFeedback('7', '12', null, exec);
    expect(calls.at(-1)?.v.data).toEqual({ feedback: null, feedbackAt: null });
  });

  it('cannot rate someone else\'s item, or with an unknown value', async () => {
    expect(await setOpportunityFeedback('7', '12', 'relevant', fakeExec('8').exec)).toMatchObject({ code: 'NOT_FOUND' });
    expect(await setOpportunityFeedback('7', '12', 'spam', fakeExec('7').exec)).toMatchObject({ code: 'BAD_STATUS' });
  });
});
