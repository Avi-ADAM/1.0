import { describe, expect, it } from 'vitest';
import { processSuggestions } from './suggestions';

const row = (id: string, rel: string, matchedOn: unknown, score = 1) => ({
  id,
  attributes: {
    score,
    matchedOn,
    [rel]: { data: { id: '9', attributes: { name: `S${id}`, project: { data: { id: '3', attributes: { projectName: 'Garden' } } } } } }
  }
});

describe('processSuggestions', () => {
  it('says why each was found, only when its row says so', () => {
    const s = processSuggestions({
      data: {
        missionSuggestions: {
          meta: { pagination: { total: 4 } },
          data: [
            row('1', 'open_mission', { skills: ['5', '6'], roles: ['2'], workWays: [] }, 9),
            row('2', 'open_mission', { skills: [], roles: ['2'], workWays: [] }, 8),
            row('3', 'open_mission', null, 3)
          ]
        },
        resourceSuggestions: { data: [row('4', 'open_mashaabim', { mashaabim: '8', spId: '1' }, 7)] }
      }
    });
    expect(s.count).toBe(4);
    expect(s.top.map((x) => [x.id, x.why])).toEqual([
      ['1', { by: 'skills', count: 2 }],
      ['2', { by: 'roles', count: 1 }],
      ['4', { by: 'resource', count: 1 }]
    ]);
    const only = (matchedOn: unknown) =>
      processSuggestions({ data: { missionSuggestions: { data: [row('1', 'open_mission', matchedOn)] } } }).top[0].why;
    expect(only({ invitedBy: '8' })).toEqual({ by: 'invited', count: 1 });
    expect(only({ skills: [], roles: [] })).toBeNull();
    expect(only(null)).toBeNull();
  });
});
