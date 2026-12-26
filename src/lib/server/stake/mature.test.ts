/**
 * A rikma becomes a partner only after somebody in the rikma it enters said yes.
 * The clock and the late yes are two halves of one rule, so both are here: what
 * silence may complete, and what a yes does once the time already ran out.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const strapi = vi.hoisted(() => ({ exec: null as any }));
vi.mock('$lib/server/archive/exec.js', () => ({ execFromContext: () => (q: string) => strapi.exec(q) }));

import { matureStake } from './mature';
import { counterRikmaStakeConfig, signRikmaStakeConfig } from '$lib/server/actions/configs/rikmaStake';

type Vot = { user: string; order: number };

/** Host H = members 1, 2; the entering rikma P = members 3, 4. */
function fake(over: { vots: Vot[]; rounds?: number; clockDone?: boolean; archived?: boolean }) {
  const mutations: string[] = [];
  const rel = (id: string) => ({ data: { id } });
  const project = (id: string, name: string, members: string[]) => ({
    id,
    attributes: { projectName: name, restime: 'feh', user_1s: { data: members.map((m) => ({ id: m })) } }
  });
  strapi.exec = async (q: string) => {
    if (q.trimStart().startsWith('mutation')) {
      mutations.push(q);
      if (q.includes('createRikmash')) return { data: { createRikmash: { data: { id: '900' } } } };
      if (q.includes('createTimegrama')) return { data: { createTimegrama: { data: { id: '34' } } } };
      return { data: {} };
    }
    if (q.includes('rikmaStakes')) return { data: { rikmaStakes: { data: [] } } };
    if (q.includes('projects(')) return { data: { projects: { data: [project('H', 'Hotel', ['1', '2']), project('P', 'Land', ['3', '4'])] } } };
    return {
      data: {
        decision: {
          data: {
            id: '50',
            attributes: {
              kind: 'rikmaStake',
              archived: over.archived === true,
              decisionName: 'Land → Hotel',
              vots: over.vots.map((v) => ({ what: true, order: v.order, users_permissions_user: rel(v.user) })),
              negoarch: Array.from({ length: over.rounds ?? 1 }, (_, i) => ({ ordern: i + 1, name: `v${i + 1}`, price: 1000, kindOf: 'total' })),
              timegrama: { data: { id: '33', attributes: { done: over.clockDone === true } } },
              rikma_stake: { data: { id: '7', attributes: { status: 'proposed', host: rel('H'), partner: rel('P') } } }
            }
          }
        }
      }
    };
  };
  return mutations;
}

const wrote = (mutations: string[], what: string) => mutations.some((m) => m.includes(what));

describe('the clock of a stake ran out', () => {
  it('only the entering rikma said yes: nothing is written, and the host is who it waits for', async () => {
    const mutations = fake({ vots: [{ user: '3', order: 1 }] });
    expect(await matureStake((q) => strapi.exec(q), '50')).toEqual({
      outcome: 'awaits',
      hostId: 'H',
      decisionName: 'Land → Hotel',
      sides: [{ name: 'Hotel', memberIds: ['1', '2'] }]
    });
    expect(mutations).toEqual([]);
  });

  it('one member of the host said yes: the silence of the rest completes it', async () => {
    const mutations = fake({ vots: [{ user: '3', order: 1 }, { user: '1', order: 1 }] });
    expect(await matureStake((q) => strapi.exec(q), '50')).toMatchObject({ outcome: 'applied', signerIds: ['1', '2', '3', '4'] });
    expect(wrote(mutations, 'status: active')).toBe(true);
  });

  it('a yes to an older version does not count for the one on the table', async () => {
    fake({ rounds: 2, vots: [{ user: '3', order: 1 }, { user: '1', order: 1 }, { user: '3', order: 2 }] });
    expect(await matureStake((q) => strapi.exec(q), '50')).toMatchObject({ outcome: 'awaits', sides: [{ name: 'Hotel' }] });
  });

  it('the host changed the terms: the entering rikma has to say yes to them', async () => {
    fake({ rounds: 2, vots: [{ user: '3', order: 1 }, { user: '1', order: 2 }] });
    expect(await matureStake((q) => strapi.exec(q), '50')).toMatchObject({ outcome: 'awaits', sides: [{ name: 'Land' }] });
  });

  it('a closed decision is left alone', async () => {
    const mutations = fake({ archived: true, vots: [{ user: '3', order: 1 }, { user: '1', order: 1 }] });
    expect(await matureStake((q) => strapi.exec(q), '50')).toEqual({ outcome: 'gone' });
    expect(mutations).toEqual([]);
  });
});

describe('a yes', () => {
  const notify = vi.fn(async (..._: unknown[]) => undefined);
  const sign = (userId: string) =>
    (signRikmaStakeConfig.graphqlOperation as any)({ decisionId: '50' }, { userId, jwt: 'j' }, { notifier: { notify } });
  beforeEach(() => notify.mockClear());

  it('of the host after the time ran out starts the time again and tells those still silent', async () => {
    const mutations = fake({ clockDone: true, vots: [{ user: '3', order: 1 }] });
    const out = await sign('1');
    expect(out.data).toMatchObject({ consensus: false, awaiting: ['2', '4'] });
    expect(wrote(mutations, 'createTimegrama')).toBe(true);
    expect(wrote(mutations, 'createRikmash')).toBe(false);
    expect(notify).toHaveBeenCalledTimes(1);
    expect((notify.mock.calls[0] as any[])[1].recipients).toEqual(['2', '4']);
  });

  it('while the time still runs leaves the clock as it is', async () => {
    const mutations = fake({ vots: [{ user: '3', order: 1 }] });
    await sign('1');
    expect(wrote(mutations, 'createTimegrama')).toBe(false);
  });

  it('of the entering rikma alone, after the time ran out, starts nothing', async () => {
    const mutations = fake({ clockDone: true, vots: [{ user: '3', order: 1 }] });
    await sign('4');
    expect(wrote(mutations, 'createTimegrama')).toBe(false);
    expect(notify).not.toHaveBeenCalled();
  });

  it('is what a counter is: the host proposing other terms counts for the host', async () => {
    const mutations = fake({ vots: [{ user: '3', order: 1 }] });
    await (counterRikmaStakeConfig.graphqlOperation as any)(
      { decisionId: '50', name: 'Land', kindOf: 'total', price: 800 },
      { userId: '1', jwt: 'j' },
      { notifier: { notify } }
    );
    expect(wrote(mutations, 'createTimegrama')).toBe(true);
  });
});
