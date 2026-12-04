import { describe, expect, it } from 'vitest';
import { memberBacked, outsiderNoAllowed } from './outsiderNo';

const OUT = '9';
const MEM = '3';
const vote = (u: string, what: boolean, order = 0) => ({ what, order, users_permissions_user: { data: { id: u } } });

describe('outsider "no" (N5)', () => {
  it('stays while nobody inside backed the proposal', () => {
    expect(outsiderNoAllowed({ vots: [], memberIds: [MEM], outsiderId: OUT })).toBe(true);
    // The outsider's own yes is not backing.
    expect(outsiderNoAllowed({ vots: [vote(OUT, true)], memberIds: [MEM], outsiderId: OUT })).toBe(true);
    // A member's objection is not backing either.
    expect(outsiderNoAllowed({ vots: [vote(MEM, false)], memberIds: [MEM], outsiderId: OUT })).toBe(true);
    // A round the candidate wrote is theirs.
    expect(outsiderNoAllowed({ rounds: [{ ordern: 2, proposedBy: 'candidate' }], memberIds: [MEM], outsiderId: OUT })).toBe(true);
  });

  it('is gone once a member said yes — on any round', () => {
    expect(memberBacked({ vots: [vote(MEM, true, 0)], memberIds: [MEM], outsiderId: OUT })).toBe(true);
    expect(memberBacked({ vots: [vote(MEM, true, 1), vote(MEM, false, 2)], memberIds: [MEM], outsiderId: OUT })).toBe(true);
  });

  it('is gone once the rikma put a version of its own on the table', () => {
    expect(memberBacked({ rounds: [{ attributes: { ordern: 1, proposedBy: 'project' } }], outsiderId: OUT })).toBe(true);
  });

  it('without a member list, every voter but the outsider counts as a member', () => {
    expect(memberBacked({ vots: [vote(MEM, true)], outsiderId: OUT })).toBe(true);
    expect(memberBacked({ vots: [vote(OUT, true)], outsiderId: OUT })).toBe(false);
  });

  it('a yes from someone outside the member list is not backing', () => {
    expect(memberBacked({ vots: [vote('77', true)], memberIds: [MEM], outsiderId: OUT })).toBe(false);
  });
});
