import { describe, expect, it, vi } from 'vitest';
import { isStakeSigner, quorumIds, stakeSigners } from './quorum';

type Stake = { host: string; partner: string; status: string };

/** A fake Strapi over a few rikma-stake rows and rikmas' members. */
function fakeExec(stakes: Stake[], members: Record<string, string[]>, opts: { fail?: string } = {}) {
  return vi.fn(async (query: string) => {
    if (query.includes('rikmaStakes')) {
      if (opts.fail) throw new Error(opts.fail);
      const ids = [...query.matchAll(/in: \[([^\]]*)\]/g)][0][1].split(',').map((s) => JSON.parse(s.trim()));
      const byHost = query.includes('host: { id');
      const active = query.includes('status: { eq: "active" }');
      const rows = stakes
        .map((s, i) => ({ ...s, rowId: String(i + 1) }))
        .filter((s) => ids.includes(byHost ? s.host : s.partner))
        .filter((s) => !active || s.status === 'active')
        .map((s) => ({
          id: s.rowId,
          attributes: { status: s.status, host: { data: { id: s.host } }, partner: { data: { id: s.partner } } }
        }));
      return { data: { rikmaStakes: { data: rows } } };
    }
    if (query.includes('projects(')) {
      const ids = [...query.matchAll(/in: \[([^\]]*)\]/g)][0][1].split(',').map((s) => JSON.parse(s.trim()));
      return {
        data: {
          projects: {
            data: ids.map((id: string) => ({
              id,
              attributes: { projectName: `r${id}`, restime: 'feh', user_1s: { data: (members[id] ?? []).map((u) => ({ id: u })) } }
            }))
          }
        }
      };
    }
    throw new Error('unexpected query: ' + query.slice(0, 80));
  });
}

describe('quorumIds', () => {
  it('a rikma nobody holds a share in: its members, one query', async () => {
    const exec = fakeExec([], {});
    expect(await quorumIds(exec, '1', ['10', '11'], 'pendm')).toEqual(['10', '11']);
    expect(exec).toHaveBeenCalledTimes(1);
  });

  it('a value flow adds every partner member, transitively, each person once', async () => {
    const exec = fakeExec(
      [
        { host: '1', partner: '2', status: 'active' },
        { host: '2', partner: '3', status: 'active' }
      ],
      { '2': ['20', '10'], '3': ['30'] }
    );
    expect(await quorumIds(exec, '1', ['10', '11'], 'finiapruval')).toEqual(['10', '11', '20', '30']);
  });

  it('an internal kind never reads the stakes', async () => {
    const exec = fakeExec([{ host: '1', partner: '2', status: 'active' }], { '2': ['20'] });
    expect(await quorumIds(exec, '1', ['10'], 'pic')).toEqual(['10']);
    expect(exec).not.toHaveBeenCalled();
  });

  it('proposed and ended stakes make no signers', async () => {
    const exec = fakeExec(
      [
        { host: '1', partner: '2', status: 'proposed' },
        { host: '1', partner: '3', status: 'ended' }
      ],
      { '2': ['20'], '3': ['30'] }
    );
    expect(await quorumIds(exec, '1', ['10'], 'editObject')).toEqual(['10']);
  });

  it('a stakes read that fails for another reason fails the vote, never matures it short', async () => {
    const exec = fakeExec([], {}, { fail: 'socket hang up' });
    await expect(quorumIds(exec, '1', ['10'], 'pendm')).rejects.toThrow(/nothing was approved/);
  });

  it('a collection this role cannot read holds no stake it could miss', async () => {
    const exec = fakeExec([], {}, { fail: 'Strapi 403 Forbidden — Forbidden access' });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await quorumIds(exec, '1', ['10'], 'pendm')).toEqual(['10']);
    warn.mockRestore();
  });

  it('no project: the members as given', async () => {
    const exec = fakeExec([], {});
    expect(await quorumIds(exec, null, ['10'], 'pendm')).toEqual(['10']);
    expect(exec).not.toHaveBeenCalled();
  });
});

describe('stakeSigners / isStakeSigner', () => {
  const stakes = [{ host: '1', partner: '2', status: 'active' }];
  const members = { '2': ['20'] };

  it('names the partner rikma each outside signer comes through', async () => {
    const signers = await stakeSigners(fakeExec(stakes, members), '1', ['10']);
    expect(signers).toEqual([
      { userId: '10', via: null, chain: [] },
      { userId: '20', via: '2', chain: ['2'] }
    ]);
  });

  it('admits a partner member and nobody else', async () => {
    expect(await isStakeSigner(fakeExec(stakes, members), '1', '20')).toBe(true);
    expect(await isStakeSigner(fakeExec(stakes, members), '1', '99')).toBe(false);
  });
});
