import { describe, it, expect } from 'vitest';
import { recordGuestVisit, parseGuests, MAX_GUESTS } from './meetingGuests';

const T1 = new Date('2026-12-08T10:00:00Z');
const T2 = new Date('2026-12-08T10:05:00Z');

describe('recordGuestVisit', () => {
  it('adds a first visit and calls it new', () => {
    const r = recordGuestVisit(null, { sid: 'a', name: ' Ruth ' }, T1);
    expect(r.isNew).toBe(true);
    expect(r.guests).toEqual([
      { sid: 'a', name: 'Ruth', joinedAt: T1.toISOString(), lastSeenAt: T1.toISOString() }
    ]);
  });

  it('a reload only moves last-seen, and is not news', () => {
    const first = recordGuestVisit(null, { sid: 'a', name: 'Ruth' }, T1).guests;
    const r = recordGuestVisit(first, { sid: 'a', name: 'Ruth' }, T2);
    expect(r.isNew).toBe(false);
    expect(r.guests).toHaveLength(1);
    expect(r.guests[0].joinedAt).toBe(T1.toISOString());
    expect(r.guests[0].lastSeenAt).toBe(T2.toISOString());
  });

  it('tells two guests apart by session, not by name', () => {
    const first = recordGuestVisit(null, { sid: 'a', name: 'Dan' }, T1).guests;
    const r = recordGuestVisit(first, { sid: 'b', name: 'Dan' }, T2);
    expect(r.isNew).toBe(true);
    expect(r.guests.map((g) => g.sid)).toEqual(['a', 'b']);
  });

  it('keeps the list bounded', () => {
    let guests: unknown = [];
    for (let i = 0; i < MAX_GUESTS + 5; i++) guests = recordGuestVisit(guests, { sid: `s${i}`, name: 'g' }, T1).guests;
    expect((guests as any[]).length).toBe(MAX_GUESTS);
    expect((guests as any[])[0].sid).toBe('s5');
  });

  it('ignores junk in the stored value', () => {
    expect(parseGuests('nope')).toEqual([]);
    expect(parseGuests([{ sid: 1 }, null, { sid: 'x', name: 'y', joinedAt: 'z' }])).toEqual([
      { sid: 'x', name: 'y', joinedAt: 'z', lastSeenAt: 'z' }
    ]);
  });
});
