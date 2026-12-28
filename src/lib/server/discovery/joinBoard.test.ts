import { describe, expect, it } from 'vitest';
import { joinBoard } from './joinBoard';

const NOW = Date.parse('2026-12-25T12:00:00Z');
const mission = (id: number, attributes: Record<string, unknown>) => ({ id, attributes: { name: 'Design', ...attributes } });
const missionsOf = (...data: any[]) => joinBoard({ open_missions: { data } }, NOW)!.open_missions!.data as any[];

describe('joinBoard', () => {
  it('shows a description as words: no tags, no escaped tags, no leftover "null"', () => {
    const out = missionsOf(
      mission(1, { name: 'a', descrip: '<p style="text-align: right">Two <b>days</b></p>' }),
      mission(2, { name: 'b', descrip: "\\<p\\>it\\'s ours\\<\\p\\>" }),
      mission(3, { name: 'c', descrip: 'null' }),
      mission(4, { name: 'd', descrip: null })
    );
    expect(out.map((m) => m.attributes.descrip)).toEqual(['Two days', "it's ours", null, null]);
  });

  it('folds identical openings into one card with its places', () => {
    const out = missionsOf(...[281, 280, 279, 278, 276].map((id) => mission(id, { descrip: '<p>Meet the code</p>', noofhours: 10 })));
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ id: '281', seats: 5 });
  });

  it('keeps the same words with other hours apart', () => {
    expect(missionsOf(mission(1, { noofhours: 10 }), mission(2, { noofhours: 1000 }))).toHaveLength(2);
  });

  it('leaves out a mission whose end date passed', () => {
    expect(missionsOf(mission(1, { dates: '2026-12-01' }), mission(2, { dates: '2027-01-01' })).map((m) => m.id)).toEqual(['2']);
  });

  it('is safe with no board, or an empty one', () => {
    expect(joinBoard(null, NOW)).toBeNull();
    expect(joinBoard<{ open_missions?: { data?: any[] } }>({}, NOW)!.open_missions!.data).toEqual([]);
  });
});
