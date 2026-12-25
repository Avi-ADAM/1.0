import { describe, expect, it } from 'vitest';
import { HIDDEN_PROJECT_IDS } from './hiddenProjects';
import { LISTING_FIELDS, listingCounts, missionListing } from './listings';
import { qids } from '../../../routes/api/send/qids.js';

const HIDDEN = HIDDEN_PROJECT_IDS[0];
/** A row as the light read answers it: nothing but `LISTING_FIELDS`. */
const row = (id: number, project: string | null, attributes: Record<string, unknown> = {}) => ({
  id,
  attributes: { name: 'Sand', project: { data: project ? { id: project } : null }, ...attributes }
});
const rikma = (id: string) => ({ id, attributes: { projectName: `r${id}` } });

describe('missionListing', () => {
  it('lists what a stranger can apply to: no test rikma, nothing past its end, copies as one', () => {
    const { missions, nodes } = missionListing(
      [row(1, '7'), row(2, '7'), row(3, HIDDEN), row(4, '7', { name: 'Old', dates: '2026-01-01' })],
      Date.parse('2026-12-25')
    );
    expect(missions.map((m) => [m.id, m.seats])).toEqual([['1', 2]]);
    expect(nodes).toHaveLength(2);
  });
});

describe('listingCounts', () => {
  it('counts the cards the directories show, not the rows behind them', () => {
    expect(
      listingCounts({
        projects: { data: [rikma('7'), rikma(HIDDEN)] },
        openMissions: { data: [row(1, '7'), row(2, '7'), row(3, HIDDEN), row(4, null, { name: 'A wish' })] },
        openMashaabims: { data: [row(9, '7')] }
      })
    ).toEqual({ projects: 1, openMissions: 2, openResources: 1 });
  });

  it('is 0 for a part that did not arrive, so no door is offered', () => {
    expect(listingCounts({ projects: null })).toEqual({ projects: 0, openMissions: 0, openResources: 0 });
  });

  it('reads the rows the directories read: the same filters and limits', () => {
    const args = (query: string, field: string) =>
      (query.match(new RegExp(`${field}\\(([\\s\\S]*?limit: \\d+ \\})`)) ?? [])[1]?.replace(/\s+/g, '');
    const all = qids as unknown as Record<string, string>;
    expect(args(LISTING_FIELDS, 'openMissions')).toBe(args(all['283discoverMissions'], 'openMissions')?.replace(/\}pagination/, '},pagination'));
    expect(args(LISTING_FIELDS, 'openMashaabims')).toBe(args(all['284discoverResources'], 'openMashaabims')?.replace(/\}pagination/, '},pagination'));
    expect(args(LISTING_FIELDS, 'projects')).toBe(args(all['281discoverProjects'], 'projects'));
  });
});
