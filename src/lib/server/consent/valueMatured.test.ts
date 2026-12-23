import { describe, it, expect } from 'vitest';
import { silentResourcesQuery, silentStipendsQuery, silentValueRows } from './valueMatured';

const DAY = 86_400_000;
const END = Date.parse('2026-12-01T00:00:00.000Z');
const iso = (t: number) => new Date(t).toISOString();
const clock = (t: number) => ({ data: { id: 1, attributes: { date: iso(t) } } });
const vot = (id: string, order = 0) => ({ what: true, order, users_permissions_user: { data: { id } } });
const month = (id: number, over: any = {}) => ({ id, attributes: { updatedAt: iso(END + DAY), timegrama: clock(END), vots: [vot('1')], ...over } });
const rows = (resources: any[], stipends: any[] = []) => silentValueRows({ data: resources }, { data: stipends }, ['1', '2']);

describe('silentValueRows', () => {
  it('lists a month its clock closed, on its standing round', () => {
    expect(rows([month(9, { vots: [vot('1'), vot('2'), vot('2', 1)] })])).toEqual([
      { subjectType: 'maap', subjectId: '9', order: 1, expectedEnd: END }
    ]);
  });

  it('not one everybody signed, closed before its time, or with no clock', () => {
    expect(rows([
      month(9, { vots: [vot('1'), vot('2')] }),
      month(10, { updatedAt: iso(END - DAY) }),
      month(11, { timegrama: { data: null } })
    ])).toEqual([]);
  });

  it('lists a payment nobody answered about', () => {
    expect(rows([], [{ id: 4, attributes: { confirmedAt: iso(END + DAY), timegrama: clock(END) } }])).toEqual([
      { subjectType: 'stipend-payment', subjectId: '4', order: 0, expectedEnd: END }
    ]);
    expect(silentStipendsQuery('3')).toContain('filters[confirmedBy][$eq]=silence');
    expect(silentResourcesQuery('3')).toContain('filters[rikmash][id][$notNull]=true');
  });

  it('a refused read lists nothing', () => {
    expect(silentValueRows(null, { error: {} }, [])).toEqual([]);
  });
});
