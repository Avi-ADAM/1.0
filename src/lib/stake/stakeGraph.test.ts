import { describe, expect, it } from 'vitest';
import { stakeClosure, wouldCreateCycle, type StakeEdge } from './stakeGraph';

const e = (partner: string | number, host: string | number, status: StakeEdge['status'] = 'active'): StakeEdge => ({
  host,
  partner,
  status
});

describe('wouldCreateCycle', () => {
  it('a rikma cannot hold a stake in itself', () => {
    expect(wouldCreateCycle([], 1, 1)).toBe(true);
    expect(wouldCreateCycle([], '1', 1)).toBe(true);
  });

  it('a first stake between two rikmas is fine', () => {
    expect(wouldCreateCycle([], 'host', 'partner')).toBe(false);
  });

  it('the reverse of an existing stake is a cycle', () => {
    // A holds in B ⇒ B cannot hold in A.
    expect(wouldCreateCycle([e('A', 'B')], 'A', 'B')).toBe(true);
  });

  it('a cycle through a chain is caught', () => {
    // A holds in B, B holds in C ⇒ C cannot hold in A.
    const edges = [e('A', 'B'), e('B', 'C')];
    expect(wouldCreateCycle(edges, 'A', 'C')).toBe(true);
    // …but D can hold in A.
    expect(wouldCreateCycle(edges, 'A', 'D')).toBe(false);
  });

  it('proposed and ended stakes still block a cycle', () => {
    expect(wouldCreateCycle([e('A', 'B', 'proposed')], 'A', 'B')).toBe(true);
    expect(wouldCreateCycle([e('A', 'B', 'ended')], 'A', 'B')).toBe(true);
  });

  it('a diamond is not a cycle', () => {
    // B and C both hold in A, D holds in both B and C.
    const edges = [e('B', 'A'), e('C', 'A'), e('D', 'B')];
    expect(wouldCreateCycle(edges, 'C', 'D')).toBe(false);
  });
});

describe('stakeClosure', () => {
  it('no stakes, no extra rikmas', () => {
    expect(stakeClosure([], 'A')).toEqual([]);
  });

  it('direct partners, then theirs, nearest first, with the chain', () => {
    // B holds in A; C holds in B; D holds in A.
    const edges = [e('B', 'A'), e('C', 'B'), e('D', 'A')];
    expect(stakeClosure(edges, 'A')).toEqual([
      { project: 'B', chain: ['B'] },
      { project: 'D', chain: ['D'] },
      { project: 'C', chain: ['B', 'C'] }
    ]);
  });

  it('only active stakes make signers', () => {
    const edges = [e('B', 'A', 'proposed'), e('C', 'A', 'ended'), e('D', 'A')];
    expect(stakeClosure(edges, 'A').map((x) => x.project)).toEqual(['D']);
  });

  it('a rikma reached twice appears once, by its shortest chain', () => {
    // B and C hold in A; D holds in B and in C; E holds in D.
    const edges = [e('B', 'A'), e('C', 'A'), e('D', 'B'), e('D', 'C'), e('E', 'D')];
    const c = stakeClosure(edges, 'A');
    expect(c.map((x) => x.project)).toEqual(['B', 'C', 'D', 'E']);
    expect(c.find((x) => x.project === 'D')?.chain).toEqual(['B', 'D']);
    expect(c.find((x) => x.project === 'E')?.chain).toEqual(['B', 'D', 'E']);
  });

  it('does not hang on a cycle that slipped into the data', () => {
    const edges = [e('B', 'A'), e('A', 'B')];
    expect(stakeClosure(edges, 'A')).toEqual([{ project: 'B', chain: ['B'] }]);
  });

  it('there is no depth limit', () => {
    const edges = Array.from({ length: 10 }, (_, i) => e(`R${i + 1}`, i === 0 ? 'host' : `R${i}`));
    const c = stakeClosure(edges, 'host');
    expect(c).toHaveLength(10);
    expect(c[9].chain).toHaveLength(10);
  });
});
