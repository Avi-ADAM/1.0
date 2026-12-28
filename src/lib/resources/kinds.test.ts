import { describe, expect, it } from 'vitest';
import { isTimed, kindChoices, offeredKind } from './kinds';
import { MAX_PICTURES, pictureIds, readPictures } from './pictures';
import { resourceValue } from './value';

describe('resource kinds', () => {
  it('offers the day, and "for a fixed period" only to a row that already has it', () => {
    expect(kindChoices()).toEqual(['total', 'daily', 'monthly', 'yearly', 'perUnit']);
    expect(kindChoices('rent')).toContain('rent');
    expect(offeredKind('rent')).toBe('total');
    expect(offeredKind('nonsense')).toBeNull();
    expect([isTimed('daily'), isTimed('rent'), isTimed('perUnit')]).toEqual([true, false, false]);
  });

  it('counts nights: price × how many × days', () => {
    const daily = (start: string | null, end: string | null, units = 1) =>
      resourceValue({ kindOf: 'daily', price: 100, units, start, end });
    expect(daily('2027-01-05', '2027-01-07')).toBe(200);
    expect(daily('2027-01-05', '2027-01-07', 3)).toBe(600);
    expect(daily('2027-01-05', '2027-01-05')).toBe(100);
    expect(daily(null, null)).toBe(100);
    // The clocks change in Israel on 26 March 2027: still two nights.
    expect(daily('2027-03-25T22:00:00.000Z', '2027-03-27T21:00:00.000Z')).toBe(200);
  });
});

describe('resource pictures', () => {
  it('keeps a main one and four more, in order, each once', () => {
    expect(pictureIds(['9', 2, '9', 'x', null, 3, 4, 5, 6])).toEqual(['9', '2', '3', '4', '5']);
    expect(pictureIds(undefined)).toEqual([]);
    const data = Array.from({ length: 7 }, (_, i) => ({ id: i + 1, attributes: { url: `/${i}.jpg` } }));
    expect(readPictures({ data })).toHaveLength(MAX_PICTURES);
    expect(readPictures(null)).toEqual([]);
  });
});
