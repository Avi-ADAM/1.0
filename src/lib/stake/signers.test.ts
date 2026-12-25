import { describe, expect, it } from 'vitest';
import { sidesWithoutYes, signerIdsOf, signersOf, stakeEntrySigners, stakeEntryRestimeMs } from './signers';
import type { StakeEdge } from './stakeGraph';

const e = (partner: string, host: string, status: StakeEdge['status'] = 'active'): StakeEdge => ({ host, partner, status });

describe('signersOf', () => {
  it('without stakes the signers are exactly the members', () => {
    expect(signerIdsOf({ host: 'A', hostMembers: [1, 2], edges: [], membersOf: {} })).toEqual(['1', '2']);
  });

  it('members of a partner rikma sign too, attributed to it', () => {
    const s = signersOf({
      host: 'A',
      hostMembers: ['1', '2'],
      edges: [e('B', 'A')],
      membersOf: { B: ['3', '4'] }
    });
    expect(s).toEqual([
      { userId: '1', via: null, chain: [] },
      { userId: '2', via: null, chain: [] },
      { userId: '3', via: 'B', chain: ['B'] },
      { userId: '4', via: 'B', chain: ['B'] }
    ]);
  });

  it('a person in both signs once, as a host member', () => {
    const ids = signerIdsOf({ host: 'A', hostMembers: ['1', '2'], edges: [e('B', 'A')], membersOf: { B: ['2', '3'] } });
    expect(ids).toEqual(['1', '2', '3']);
  });

  it('members of a partner of a partner sign, through the chain', () => {
    const s = signersOf({
      host: 'A',
      hostMembers: ['1'],
      edges: [e('B', 'A'), e('C', 'B')],
      membersOf: { B: ['2'], C: ['3'] }
    });
    expect(s.at(-1)).toEqual({ userId: '3', via: 'C', chain: ['B', 'C'] });
  });

  it('an ended stake leaves the signer count', () => {
    const ids = signerIdsOf({ host: 'A', hostMembers: ['1'], edges: [e('B', 'A', 'ended')], membersOf: { B: ['2'] } });
    expect(ids).toEqual(['1']);
  });
});

describe('stakeEntrySigners', () => {
  it('one decision, two publics', () => {
    const s = stakeEntrySigners({
      host: 'A',
      partner: 'B',
      hostMembers: ['1', '2'],
      partnerMembers: ['2', '3'],
      edges: [],
      membersOf: {}
    });
    expect(s.map((x) => x.userId)).toEqual(['1', '2', '3']);
    expect(s.find((x) => x.userId === '3')).toEqual({ userId: '3', via: 'B', chain: ['B'] });
  });

  it("everyone who already holds in the host, and in the partner, is asked", () => {
    // C already holds in the host A; D holds in the would-be partner B.
    const s = stakeEntrySigners({
      host: 'A',
      partner: 'B',
      hostMembers: ['1'],
      partnerMembers: ['2'],
      edges: [e('C', 'A'), e('D', 'B')],
      membersOf: { C: ['3'], D: ['4'] }
    });
    expect(s).toEqual([
      { userId: '1', via: null, chain: [] },
      { userId: '3', via: 'C', chain: ['C'] },
      { userId: '2', via: 'B', chain: ['B'] },
      { userId: '4', via: 'D', chain: ['B', 'D'] }
    ]);
  });
});

describe('stakeEntryRestimeMs', () => {
  it('takes the longer clock', () => {
    expect(stakeEntryRestimeMs(72, 168)).toBe(168);
    expect(stakeEntryRestimeMs(168, 72)).toBe(168);
    expect(stakeEntryRestimeMs(null, 72)).toBe(72);
  });
});

describe('sidesWithoutYes', () => {
  const host = { id: 'H', memberIds: ['1', '2'] };
  const partner = { id: 'P', memberIds: ['3', '4'] };

  it('the proposer alone does not speak for the rikma they want to enter', () => {
    expect(sidesWithoutYes({ signed: ['3'], host, partner })).toEqual(['H']);
    expect(sidesWithoutYes({ signed: ['3', '4'], host, partner })).toEqual(['H']);
  });

  it('one yes from each side is enough, whatever the type of the ids', () => {
    expect(sidesWithoutYes({ signed: [2, 3], host, partner })).toEqual([]);
  });

  it('a version the host put on the table waits for a yes of the entering rikma', () => {
    expect(sidesWithoutYes({ signed: ['1'], host, partner })).toEqual(['P']);
  });

  it('someone who signs only through a share in one of the two is not its member', () => {
    expect(sidesWithoutYes({ signed: ['9'], host, partner })).toEqual(['H', 'P']);
  });

  it('a member of both speaks for both', () => {
    expect(sidesWithoutYes({ signed: ['2'], host, partner: { id: 'P', memberIds: ['2'] } })).toEqual([]);
  });
});
