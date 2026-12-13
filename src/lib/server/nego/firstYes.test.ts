import { describe, expect, it, vi } from 'vitest';
import { announceRequestFirstYes, shouldAnnounceFirstYes, voteAndOpenClock } from './firstYes';

const base = { voterId: '5', approvable: true };

describe('shouldAnnounceFirstYes', () => {
  it('announces the yes that opened the clock, when silence alone will approve', () => {
    expect(shouldAnnounceFirstYes({ created: true }, base, '9')).toBe(true);
  });
  it('stays quiet on a clock that was already running', () => {
    expect(shouldAnnounceFirstYes({ created: false }, base, '9')).toBe(false);
  });
  it('stays quiet when silence would not approve (an objection, a customer or the candidate still to sign)', () => {
    expect(shouldAnnounceFirstYes({ created: true }, { ...base, approvable: false }, '9')).toBe(false);
  });
  it('stays quiet when everyone already signed — the acceptance is the news', () => {
    expect(shouldAnnounceFirstYes({ created: true }, { ...base, allMembersYes: true }, '9')).toBe(false);
  });
  it('never promises an assigned offer it is approved by silence', () => {
    expect(shouldAnnounceFirstYes({ created: true }, { ...base, assignedOffer: true }, '9')).toBe(false);
  });
  it('never tells someone about their own vote', () => {
    expect(shouldAnnounceFirstYes({ created: true }, { ...base, voterId: '9' }, '9')).toBe(false);
  });
});

function fakeStrapi(opts: { active?: boolean; candidate?: string; isRishon?: boolean }) {
  const calls: string[] = [];
  return {
    calls,
    execute: vi.fn(async (qid: string) => {
      calls.push(qid);
      if (qid === 'getAskProjectRestime') return { data: { ask: { data: { attributes: { project: { data: { attributes: { restime: 'feh' } } } } } } } };
      if (qid === 'getActiveTimegramaForAsk') return { data: { timegramas: { data: opts.active ? [{ id: 'old', attributes: { date: '2026-12-20T00:00:00Z' } }] : [] } } };
      if (qid === '82createTimegramaForAsk') return { data: { createTimegrama: { data: { id: 'tg' } } } };
      if (qid === 'askForWithdrawal') {
        return { data: { ask: { data: { attributes: {
          archived: false,
          users_permissions_user: { data: { id: opts.candidate ?? '9' } },
          project: { data: { attributes: { projectName: 'Bakery' } } },
          open_mission: { data: { attributes: { name: 'Logo', isRishon: opts.isRishon === true } } }
        } } } } };
      }
      return null;
    })
  };
}

const ctx = { fetch: (async () => new Response('{}')) as any, userId: '5' };

describe('voteAndOpenClock', () => {
  it('opens the clock and tells the candidate, once', async () => {
    const strapi = fakeStrapi({});
    const notifier = { notify: vi.fn(async () => {}) };
    const clock = await voteAndOpenClock(strapi, ctx, { side: 'ask', id: '1' }, base, notifier);
    expect(clock).toMatchObject({ id: 'tg', created: true });
    expect(notifier.notify).toHaveBeenCalledTimes(1);
    const [config, , result] = notifier.notify.mock.calls[0] as any[];
    expect(result).toEqual({ recipientIds: ['9'] });
    expect(config.intent).toBe('milestone');
    expect(config.templates.title.en).toContain('Logo');
  });

  it('a running clock is a later yes: nobody is told again', async () => {
    const strapi = fakeStrapi({ active: true });
    const notifier = { notify: vi.fn(async () => {}) };
    const clock = await voteAndOpenClock(strapi, ctx, { side: 'ask', id: '1' }, base, notifier);
    expect(clock).toMatchObject({ id: 'old', created: false, deadline: '2026-12-20T00:00:00Z' });
    expect(notifier.notify).not.toHaveBeenCalled();
    expect(strapi.calls).not.toContain('askForWithdrawal');
  });

  it('an assigned offer read from the DB is not announced even if the caller did not know', async () => {
    const strapi = fakeStrapi({ isRishon: true });
    const notifier = { notify: vi.fn(async () => {}) };
    await voteAndOpenClock(strapi, ctx, { side: 'ask', id: '1' }, base, notifier);
    expect(notifier.notify).not.toHaveBeenCalled();
  });

  it('a failing notice never fails the vote', async () => {
    const strapi = fakeStrapi({});
    const notifier = { notify: vi.fn(async () => { throw new Error('mail down'); }) };
    await expect(voteAndOpenClock(strapi, ctx, { side: 'ask', id: '1' }, base, notifier)).resolves.toMatchObject({ created: true });
  });
});

describe('announceRequestFirstYes', () => {
  it('tells the customer, not a customer voting on their own request', async () => {
    const notifier = { notify: vi.fn(async () => {}) };
    const p = { kind: 'product' as const, customerId: '7', voterId: '3', name: 'Bread', deadline: null, url: '/deals/request/1' };
    await announceRequestFirstYes(p, ctx.fetch, notifier);
    expect(notifier.notify).toHaveBeenCalledTimes(1);
    await announceRequestFirstYes({ ...p, voterId: '7' }, ctx.fetch, notifier);
    expect(notifier.notify).toHaveBeenCalledTimes(1);
  });
});
