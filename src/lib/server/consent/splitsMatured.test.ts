import { describe, it, expect } from 'vitest';
import { maturedSplitsFromRest, membersFromProject, splitsMaturedQuery } from './splitsMatured';

const project = { data: { id: 45, attributes: { user_1s: { data: [{ id: 256 }, { id: 258 }] } } } };
const vote = (id: number, what = true, order = 0) => ({ what, order, users_permissions_user: { data: { id } } });
const halukas = (...rows: Array<[number, boolean]>) => ({
  data: rows.map(([id, ushar]) => ({ id, attributes: { ushar } }))
});
const row = (id: number, attributes: Record<string, unknown>) => ({
  id,
  attributes: { createdAt: '2026-11-01T00:00:00.000Z', updatedAt: '2026-11-03T00:00:00.000Z', ...attributes }
});
const T1 = Date.parse('2026-11-01T00:00:00.000Z');
const T3 = Date.parse('2026-11-03T00:00:00.000Z');
const members = membersFromProject(project);

describe('maturedSplitsFromRest', () => {
  it('reads the members', () => {
    expect(members).toEqual(['256', '258']);
    expect(membersFromProject({})).toEqual([]);
  });

  it('tells silence from a full vote, and lists only the owed transfers', () => {
    const out = maturedSplitsFromRest(
      {
        data: [
          row(7, {
            vots: [vote(256)],
            halukas: halukas([12, true], [11, true], [13, false]),
            timegrama: { data: { attributes: { date: '2026-11-03T00:00:00.000Z' } } }
          }),
          row(8, { vots: [vote(256), vote(258)], halukas: { data: [] } })
        ]
      },
      members
    );
    expect(out).toEqual([
      {
        tosplitId: '7', halukaIds: ['11', '12'], maturedBy: 'silence', closingRound: 0,
        roundStart: T1, maturedAt: T3, expectedEnd: T3, counted: ['256']
      },
      {
        tosplitId: '8', halukaIds: [], maturedBy: 'vote', closingRound: 0,
        roundStart: T1, maturedAt: T3, expectedEnd: null, counted: ['256', '258']
      }
    ]);
  });

  it('counts only the closing round: a yes on an older version is not consent', () => {
    const [r] = maturedSplitsFromRest(
      { data: [row(9, { vots: [vote(256, true, 0), vote(258, true, 0), vote(256, true, 1)] })] },
      members
    );
    expect(r).toMatchObject({ closingRound: 1, maturedBy: 'silence', counted: ['256'] });
  });

  it('accepts a vote keyed by ide, ignores a no, and survives junk', () => {
    const [r] = maturedSplitsFromRest(
      { data: [row(10, { vots: [{ what: true, ide: 256 }, vote(258, false)] }), { id: 11 }, null] },
      members
    );
    expect(r).toMatchObject({ maturedBy: 'silence', counted: ['256'] });
    expect(maturedSplitsFromRest({}, members)).toEqual([]);
    expect(maturedSplitsFromRest({ data: [row(12, {})] }, [])[0].maturedBy).toBe('silence');
  });

  it('asks only for finished splits of this rikma, newest first', () => {
    const q = splitsMaturedQuery('45');
    expect(q).toMatch(/^\/api\/tosplits\?/);
    expect(q).toContain('filters[project][id][$eq]=45');
    expect(q).toContain('filters[finished][$eq]=true');
    expect(q).toContain('sort[0]=updatedAt:desc');
  });
});
