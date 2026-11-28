import { describe, expect, it } from 'vitest';
import { applyStandingStake, StakeCycleError } from './apply';
import type { StakeDecision } from './decision';

/** A fake Strapi: answers the stake-graph read, records every mutation. */
function fakeExec(stakeRows: Array<{ id: string; host: string; partner: string; status: string }> = []) {
  const mutations: string[] = [];
  const exec = async (q: string) => {
    if (q.trimStart().startsWith('mutation')) {
      mutations.push(q);
      if (q.includes('createRikmash')) return { data: { createRikmash: { data: { id: '900' } } } };
      return { data: {} };
    }
    if (q.includes('rikmaStakes')) {
      const ids = [...q.matchAll(/in: \[([^\]]*)\]/g)][0]?.[1] ?? '';
      const wanted = new Set(ids.split(',').map((x) => x.trim().replace(/"/g, '')));
      const byPartner = q.includes('partner: { id: { in');
      const rows = stakeRows
        .filter((r) => wanted.has(byPartner ? r.partner : r.host))
        .map((r) => ({
          id: r.id,
          attributes: { status: r.status, host: { data: { id: r.host } }, partner: { data: { id: r.partner } } }
        }));
      return { data: { rikmaStakes: { data: rows } } };
    }
    return { data: {} };
  };
  return { exec, mutations };
}

const decision = (over: Partial<StakeDecision> = {}): StakeDecision => ({
  decisionId: '50',
  archived: false,
  decisionName: 'land → hotel',
  stakeId: '7',
  stakeStatus: 'proposed',
  hostId: 'H',
  partnerId: 'P',
  rounds: [
    { name: 'Land', kindOf: 'total', price: 1_000_000, ordern: 1 },
    { name: 'Land (countered)', kindOf: 'total', price: 600_000, ordern: 2 }
  ],
  vots: [{ userId: '1', order: 2, what: true }],
  timegramaId: '33',
  timegramaDone: false,
  ...over
});

describe('applyStandingStake', () => {
  it('records the standing round as a resource of the partner rikma, owned by no person', async () => {
    const { exec, mutations } = fakeExec();
    const applied = await applyStandingStake(exec, decision());
    expect(applied).toEqual({ stakeId: '7', rikmashId: '900', total: 600_000, ordern: 2 });

    const rikmash = mutations.find((m) => m.includes('createRikmash'))!;
    expect(rikmash).toContain('owner_project: "P"');
    expect(rikmash).toContain('project: "H"');
    expect(rikmash).toContain('total: 600000');
    expect(rikmash).toContain('"Land (countered)"');
    expect(rikmash).not.toContain('users_permissions_user');

    expect(mutations.some((m) => m.includes('updateRikmaStake') && m.includes('status: active'))).toBe(true);
    expect(mutations.some((m) => m.includes('updateDecision') && m.includes('archived: true'))).toBe(true);
    expect(mutations.some((m) => m.includes('updateTimegrama') && m.includes('done: true'))).toBe(true);
  });

  it('refuses when the reverse stake matured meanwhile, and writes nothing', async () => {
    // H already holds in P — P holding in H would be a cycle.
    const { exec, mutations } = fakeExec([{ id: '1', host: 'P', partner: 'H', status: 'active' }]);
    await expect(applyStandingStake(exec, decision())).rejects.toBeInstanceOf(StakeCycleError);
    expect(mutations).toEqual([]);
  });

  it('does not count its own proposed row as a cycle', async () => {
    const { exec } = fakeExec([{ id: '7', host: 'H', partner: 'P', status: 'proposed' }]);
    await expect(applyStandingStake(exec, decision())).resolves.toMatchObject({ stakeId: '7' });
  });
});
