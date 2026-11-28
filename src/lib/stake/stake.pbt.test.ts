import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { stakeClosure, wouldCreateCycle, type StakeEdge } from './stakeGraph';
import { signerIdsOf } from './signers';
import { memberShares } from '$lib/revenue/memberShares';

const RIKMAS = ['A', 'B', 'C', 'D', 'E', 'F'];

/** Build an acyclic stake graph the way the app would: refuse every edge that closes a cycle. */
const acyclicEdges = fc
  .array(
    fc.record({
      host: fc.constantFrom(...RIKMAS),
      partner: fc.constantFrom(...RIKMAS),
      status: fc.constantFrom<StakeEdge['status']>('proposed', 'active', 'ended')
    }),
    { maxLength: 20 }
  )
  .map((cands) => {
    const edges: StakeEdge[] = [];
    for (const c of cands) if (!wouldCreateCycle(edges, c.host, c.partner)) edges.push(c);
    return edges;
  });

const members = fc.dictionary(fc.constantFrom(...RIKMAS), fc.uniqueArray(fc.integer({ min: 1, max: 12 }).map(String), { maxLength: 5 }));

describe('stake graph properties', () => {
  it('a graph built through wouldCreateCycle has no rikma in its own closure', () => {
    fc.assert(
      fc.property(acyclicEdges, (edges) => {
        for (const r of RIKMAS) {
          const allStatuses = edges.map((x) => ({ ...x, status: 'active' as const }));
          expect(stakeClosure(allStatuses, r).some((c) => c.project === r)).toBe(false);
        }
      })
    );
  });

  it('every chain starts at a direct partner and ends at its own project', () => {
    fc.assert(
      fc.property(acyclicEdges, fc.constantFrom(...RIKMAS), (edges, host) => {
        for (const c of stakeClosure(edges, host)) {
          expect(c.chain.at(-1)).toBe(c.project);
          expect(edges.some((x) => x.status === 'active' && x.host === host && x.partner === c.chain[0])).toBe(true);
        }
      })
    );
  });

  it('signers are a union: no duplicates, every host member included', () => {
    fc.assert(
      fc.property(acyclicEdges, members, fc.constantFrom(...RIKMAS), (edges, membersOf, host) => {
        const hostMembers = membersOf[host] ?? [];
        const ids = signerIdsOf({ host, hostMembers, edges, membersOf });
        expect(new Set(ids).size).toBe(ids.length);
        for (const m of hostMembers) expect(ids).toContain(m);
      })
    );
  });
});

describe('memberShares with partner rikmas', () => {
  it('members + partners + others is always the whole value', () => {
    const contribution = fc.record({
      total: fc.integer({ min: 0, max: 10_000 }),
      user: fc.constantFrom('1', '2', '3', '9'),
      owner: fc.option(fc.constantFrom('B', 'C', 'Z'), { nil: null })
    });
    fc.assert(
      fc.property(fc.array(contribution, { maxLength: 15 }), fc.array(contribution, { maxLength: 15 }), (fmi, rik) => {
        const r = memberShares({
          users: ['1', '2', '3'].map((id) => ({ id, attributes: { username: id } })),
          fmiData: fmi.map((c) => ({ attributes: { total: c.total, users_permissions_user: { data: { id: c.user } } } })),
          rikmashes: rik.map((c) => ({
            attributes: {
              total: c.total,
              users_permissions_user: { data: { id: c.user } },
              owner_project: c.owner ? { data: { id: c.owner } } : null
            }
          })),
          partners: ['B', 'C'].map((id) => ({ id, attributes: { projectName: id } }))
        });
        const sum = r.rows.reduce((t, x) => t + x.total, 0) + r.partnerRows.reduce((t, x) => t + x.total, 0) + r.others;
        expect(sum).toBeCloseTo(r.net, 6);
        if (r.net > 0) {
          const pSum = r.rows.reduce((t, x) => t + x.p, 0) + r.partnerRows.reduce((t, x) => t + x.p, 0);
          expect(pSum).toBeLessThanOrEqual(100 + 1e-9);
        }
      })
    );
  });
});
