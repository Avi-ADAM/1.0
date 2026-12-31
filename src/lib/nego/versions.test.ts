import { describe, expect, it } from 'vitest';
import {
  MISSION_FIELDS,
  MISSION_KIND,
  RESOURCE_KIND,
  bidsOf,
  missionRound,
  sameTerm,
  versionsFromRounds,
  versionsFromSnapshots
} from './versions';

const user = (id: string) => ({ users_permissions_user: { data: { id, attributes: { username: `u${id}` } } } });
const day = (d: number) => `2026-12-0${d}T10:00:00.000Z`;
const yes = (id: string, order: number) => ({ what: true, order, ide: Number(id) });
const field = (key: string) => MISSION_FIELDS.find((f) => f.key === key);

describe("a rikma's own proposal: rounds keep what was replaced", () => {
  // Noa proposed 40 h at 180; Amir cut it to 30; Noa answered 34 at 190.
  const versions = versionsFromSnapshots(MISSION_KIND, {
    terms: { name: 'Page', hours: 34, perhour: 190, baseRate: null },
    rounds: [
      { attributes: { ...user('1'), createdAt: day(4), noofhours: 30, perhour: 180 } },
      { attributes: { ...user('2'), createdAt: day(2), noofhours: 40 } }
    ],
    first: { by: 1, at: day(1) },
    votes: [yes('1', 0), yes('2', 1), yes('3', 1), yes('1', 2)]
  });

  it('gives every version whole, under whoever proposed it', () => {
    expect(versions.map((v) => [v.n, v.by, v.terms.hours, v.terms.perhour, v.at])).toEqual([
      [1, '1', 40, 180, day(1)],
      [2, '2', 30, 180, day(2)],
      [3, '1', 34, 190, day(4)]
    ]);
    expect(versions.map((v) => v.onTable)).toEqual([false, false, true]);
  });

  it('says what each one changed from the one before it', () => {
    expect(versions.map((v) => v.changed)).toEqual([[], ['hours', 'total'], ['hours', 'perhour', 'total']]);
  });

  it('says who agreed to each', () => {
    expect(versions.map((v) => v.signed)).toEqual([['1'], ['2', '3'], ['1']]);
  });

  it('when votes and rounds do not line up, only the last version is signed by votes', () => {
    const raced = versionsFromSnapshots(MISSION_KIND, {
      terms: { hours: 1 },
      rounds: [
        { attributes: { ...user('1'), createdAt: day(2), noofhours: 2 } },
        { attributes: { ...user('2'), createdAt: day(3), noofhours: 3 } }
      ],
      votes: [yes('5', 1)]
    });
    expect(raced.map((v) => v.signed)).toEqual([[], ['1'], ['2', '5']]);
  });

  it('the numbers line: each once, under whoever last put it there', () => {
    expect(bidsOf(field('hours'), versions).map((b) => [b.value, b.by, b.onTable])).toEqual([
      [30, '2', false],
      [34, '1', true],
      [40, '1', false]
    ]);
    // Amir left the rate alone, so 180 stays Noa's.
    expect(bidsOf(field('perhour'), versions).map((b) => [b.value, b.by])).toEqual([
      [180, '1'],
      [190, '1']
    ]);
  });

  it('a premium moved by its base, or left where it was', () => {
    const back = (terms: any, round: any) =>
      versionsFromSnapshots(MISSION_KIND, { terms, rounds: [{ attributes: { createdAt: day(2), ...round } }] })[0].terms;
    expect(back({ perhour: 120, baseRate: 90 }, { baseRate: 100 })).toMatchObject({ perhour: 120, baseRate: 100 });
    expect(back({ perhour: 120, baseRate: 90 }, { perhour: 100 })).toMatchObject({ perhour: 100, baseRate: 70 });
    // The first round had no premium: its base was the whole rate.
    expect(back({ perhour: 120, baseRate: 90 }, { perhour: 100, baseRate: 100 })).toMatchObject({ perhour: 100, baseRate: null });
  });

  it('a checklist is always the whole list, so an empty one was empty', () => {
    const act = (id: string, shem: string) => ({ id, attributes: { shem } });
    const [first, second] = versionsFromSnapshots(MISSION_KIND, {
      terms: { acts: [act('1', 'draw')] },
      rounds: [{ attributes: { createdAt: day(2), acts: { data: [] }, skills: { data: [] } } }]
    });
    expect(first.terms.acts).toEqual([]);
    expect(second.changed).toEqual(['acts']);
  });
});

describe('a candidacy: rounds keep what is asked for', () => {
  const versions = versionsFromRounds(MISSION_KIND, {
    listing: { name: 'Page', hours: 40, perhour: 180, baseRate: null, acts: [] },
    rounds: [
      { attributes: { ordern: 1, proposedBy: 'project', createdAt: day(3), perhour: 185 } },
      { attributes: { ordern: 0, proposedBy: 'candidate', createdAt: day(2), noofhours: 50, perhour: 200, acts: { data: [{ id: '9', attributes: { shem: 'test' } }] } } }
    ],
    candidate: { id: '7' },
    votes: [yes('7', 0), yes('2', 1), yes('3', 1)]
  });

  it('starts with the listing, and every round stands over it', () => {
    expect(versions.map((v) => [v.side, v.by, v.terms.hours, v.terms.perhour])).toEqual([
      ['project', null, 40, 180],
      ['candidate', '7', 50, 200],
      // The rikma's answer said nothing about hours, so they are the listing's.
      ['project', '2', 40, 185]
    ]);
  });

  it('keeps the last checklist anyone wrote', () => {
    expect(versions[2].terms.acts).toHaveLength(1);
  });

  it('says who agreed to each', () => {
    expect(versions.map((v) => v.signed)).toEqual([[], ['7'], ['2', '3']]);
  });
});

describe('a resource', () => {
  it('counts the total the way the books do', () => {
    const [first, second] = versionsFromSnapshots(RESOURCE_KIND, {
      terms: { kindOf: 'monthly', price: 500, easy: 500, units: 5, start: '2026-01-01T00:00:00.000Z', end: '2028-01-01T00:00:00.000Z' },
      rounds: [{ attributes: { createdAt: day(2), hm: 1 } }]
    });
    const total = RESOURCE_KIND.fields.find((f) => f.key === 'total')!.of!;
    expect([total(first.terms), total(second.terms)]).toEqual([12_000, 60_000]);
    expect(second.changed).toEqual(['units', 'total']);
  });
});

describe('the same or not', () => {
  it.each([
    ['text', null, 'undefined', true],
    ['long', '<p>a</p>', 'a', true],
    ['date', '2026-12-05T08:30:00', '08:30 05/12/2026', true],
    ['date', null, '08:30 05/12/2026', false],
    ['count', '5', 5, true],
    ['flag', null, false, true],
    ['place', null, { location_mode: 'unspecified', radius: 15, location_hint: '' }, true],
    ['place', [{ location_mode: 'online' }], { location_mode: 'online' }, true]
  ] as const)('%s %j %j', (kind, a, b, same) => {
    expect(sameTerm(kind, a, b)).toBe(same);
  });

  it('a round says only what it says', () => {
    expect(missionRound({ noofhours: 0, perhour: null, skills: { data: [] } })).toEqual({ hours: 0 });
  });
});
