import { describe, it, expect } from 'vitest';
import { lastTwoMonths, shiftActOf, shiftByMonth } from './agentShift';

describe('agent shift metrics', () => {
  it('names the previous and current month, across a year boundary', () => {
    expect(lastTwoMonths(new Date('2026-01-15T00:00:00Z'))).toEqual(['2025-12', '2026-01']);
    expect(lastTwoMonths(new Date('2026-11-26T00:00:00Z'))).toEqual(['2026-10', '2026-11']);
  });

  it('counts done, through an agent, validated, returned and the median', () => {
    const acts = [
      // agent done, returned, done again by agent, validated after 10h
      {
        createdAt: '2026-11-01T00:00:00Z',
        updatedAt: '2026-11-01T10:00:00Z',
        validated: true,
        handoffs: [
          { phase: 'done', via: 'agent', at: '2026-11-01T05:00:00Z' },
          { phase: 'return', via: 'site', at: '2026-11-01T06:00:00Z' },
          { phase: 'done', via: 'agent', at: '2026-11-01T08:00:00Z' }
        ]
      },
      // done on the site, validated after 30h
      {
        createdAt: '2026-11-02T00:00:00Z',
        updatedAt: '2026-11-03T06:00:00Z',
        validated: true,
        handoffs: [{ phase: 'done', via: 'site', at: '2026-11-02T12:00:00Z' }]
      },
      // last month
      { createdAt: '2026-10-01T00:00:00Z', updatedAt: '2026-10-02T00:00:00Z', validated: true, handoffs: [{ phase: 'done', via: 'agent', at: '2026-10-01T10:00:00Z' }] },
      // no log at all (before AW3)
      { createdAt: '2026-11-05T00:00:00Z', updatedAt: '2026-11-05T01:00:00Z', validated: false, handoffs: null }
    ];
    const [oct, nov] = shiftByMonth(acts, ['2026-10', '2026-11']);
    expect(nov).toEqual({ month: '2026-11', done: 2, doneThroughAgent: 1, validated: 2, returned: 1, medianHoursToValidation: 20 });
    expect(oct).toMatchObject({ done: 1, doneThroughAgent: 1, validated: 1, medianHoursToValidation: 24 });
  });

  it('an empty month has no median', () => {
    expect(shiftByMonth([], ['2026-11'])[0]).toEqual({ month: '2026-11', done: 0, doneThroughAgent: 0, validated: 0, returned: 0, medianHoursToValidation: null });
  });

  it('reads a query row', () => {
    expect(shiftActOf({ attributes: { createdAt: 'a', updatedAt: 'b', valiIshur: true, handoffs: [] } })).toEqual({
      createdAt: 'a',
      updatedAt: 'b',
      validated: true,
      handoffs: []
    });
  });
});
