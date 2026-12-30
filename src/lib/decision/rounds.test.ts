import { describe, it, expect } from 'vitest';
import {
  standingOrder,
  nextOrder,
  standingVotes,
  standingConsensus,
  standingVerdict,
  myStandingVote,
  withStandingVote
} from './rounds';
import {
  termsFromDecision,
  keepTerms,
  normalizeTerms,
  sameTerms,
  termsToDecisionVars,
  encodeRound,
  decodeRounds,
  negodesInput,
  isCounterable
} from './terms';

const v = (who: string, what: boolean, order: number | null = 0) => ({
  what,
  order,
  users_permissions_user: { data: { id: who } }
});

describe('rounds', () => {
  it('a decision nobody countered is on round 0, and legacy order 1 is not a round', () => {
    expect(standingOrder([v('1', true), v('2', true, 1)])).toBe(0);
    expect(standingOrder([])).toBe(0);
    expect(nextOrder([v('1', true)])).toBe(2);
  });

  it('a counter round is the highest order ≥ 2', () => {
    const vots = [v('1', true), v('2', false), v('2', true, 2)];
    expect(standingOrder(vots)).toBe(2);
    expect(nextOrder(vots)).toBe(3);
    expect(standingVotes(vots).map((x) => x.users_permissions_user.data.id)).toEqual(['2']);
  });

  it('round 0 leaves out the legacy "changed" votes, as the card always did', () => {
    const vots = [v('1', true), v('2', false, 1)];
    expect(standingVerdict(vots)).toBe('apply');
  });

  it('consensus counts only yes on the standing round', () => {
    const vots = [v('1', true), v('2', true), v('2', true, 2)];
    expect(standingConsensus(vots, ['1', '2'])).toBe(false); // 1's yes was to round 0
    expect(standingConsensus([...vots, v('1', true, 2)], ['1', '2'])).toBe(true);
    expect(standingConsensus(vots, [])).toBe(false);
  });

  it('an objection on an earlier round does not stop the standing one', () => {
    expect(standingVerdict([v('1', true), v('2', false)])).toBe('objected');
    expect(standingVerdict([v('1', true), v('2', false), v('2', true, 2)])).toBe('apply');
    expect(standingVerdict([v('1', false, 2), v('1', true)])).toBe('objected');
    expect(standingVerdict([])).toBe('unbacked');
  });

  it("replaces only the voter's own answer on the standing round", () => {
    const vots = [v('1', true), v('2', false), v('2', true, 2)];
    const next = withStandingVote(vots, '1', v('1', true));
    expect(next).toHaveLength(4);
    expect(next[3].order).toBe(2);
    expect(myStandingVote(next, '1')).toBe(true);
    expect(myStandingVote(vots, '1')).toBeNull();
    const again = withStandingVote(next, '1', v('1', true));
    expect(again).toHaveLength(4);
  });
});

describe('terms', () => {
  it('reads the version on the table from the new* fields', () => {
    expect(termsFromDecision('pubdes', { newpubdes: 'hello' })).toEqual({ text: 'hello' });
    expect(termsFromDecision('timtoM', { timtoM: 'sth' })).toEqual({ restime: 'sth' });
    expect(termsFromDecision('vallueadd', { valluesadd: { data: [{ id: '9' }, { id: 3 }] } })).toEqual({ ids: ['3', '9'] });
    expect(termsFromDecision('pic', { newpic: { data: { id: 7 } } })).toEqual({ picId: '7' });
  });

  it('keep = what the rikma has today', () => {
    expect(keepTerms('pubdes', { publicDescription: 'now' })).toEqual({ text: 'now' });
    expect(keepTerms('vallueles', {})).toEqual({ ids: [] });
    expect(keepTerms('timtoM', {})).toEqual({ restime: 'feh' });
    expect(keepTerms('pic', { profilePic: { data: { id: '4' } } })).toEqual({ picId: '4' });
  });

  it('validates a counter per kind', () => {
    expect(normalizeTerms('name', { text: '  New  ' })).toEqual({ text: 'New' });
    expect(normalizeTerms('name', { text: '  ' })).toBeNull();
    expect(normalizeTerms('pubdes', { text: '' })).toEqual({ text: '' });
    expect(normalizeTerms('newWlink', { text: 'javascript:alert(1)' })).toBeNull();
    expect(normalizeTerms('newWlink', { text: 'https://a.b' })).toEqual({ text: 'https://a.b' });
    expect(normalizeTerms('timtoM', { restime: 'year' })).toBeNull();
    expect(normalizeTerms('vallueadd', { ids: ['5', 2] })).toEqual({ ids: ['2', '5'] });
    expect(normalizeTerms('vallueadd', { ids: ['x'] })).toBeNull();
    expect(normalizeTerms('pic', {})).toBeNull();
    expect(normalizeTerms('codeLicense', { license: 'mit' })).toEqual({ license: 'mit', openYears: null });
    expect(normalizeTerms('nameKind', { nameKind: 'auto' })).toEqual({ nameKind: 'auto' });
    expect(normalizeTerms('nameKind', { nameKind: 'x' })).toBeNull();
  });

  it('writes a version back to the same fields it is read from', () => {
    for (const [kind, terms] of [
      ['name', { text: 'x' }],
      ['timtoM', { restime: 'nsh' }],
      ['nameKind', { nameKind: 'brand' }],
      ['vallueles', { ids: ['1'] }]
    ] as const) {
      const vars = termsToDecisionVars(kind, terms as any);
      const back = termsFromDecision(
        kind,
        Object.fromEntries(
          Object.entries(vars).map(([k, val]) => [k, Array.isArray(val) ? { data: val.map((id) => ({ id })) } : val])
        )
      );
      expect(sameTerms(back, terms as any)).toBe(true);
    }
  });

  it('round records survive the negodes round trip, oldest first', () => {
    const r2 = encodeRound('pubdes', { order: 2, by: '5', at: null, terms: { text: 'b' } });
    const r0 = encodeRound('pubdes', { order: 0, by: '1', at: null, terms: { text: 'a' } });
    const recs = decodeRounds([r2, { name: 'legacy', des: 'x' }, r0]);
    expect(recs.map((r) => r.order)).toEqual([0, 2]);
    expect(negodesInput([{ id: '3', name: 'legacy', des: 'x', pic: { data: { id: 8 } } }])).toEqual([
      { name: 'legacy', des: 'x', rechdes: null, newHours: null, pic: '8' }
    ]);
  });

  it('knows which kinds are counterable', () => {
    expect(isCounterable('pubdes')).toBe(true);
    expect(isCounterable('saleClaim')).toBe(false);
  });
});
