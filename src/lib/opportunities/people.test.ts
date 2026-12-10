import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { scorePersonFit, outreachRefusal, OUTREACH_CAPS, type PersonSide, type OutreachHistory } from './people';

const side = (over: Partial<PersonSide> = {}): PersonSide => ({ skills: [], seeking: '', offering: '', accept: [], ...over });

describe('scorePersonFit', () => {
  const noa = side({ skills: ['Product design'], seeking: 'a mobile developer, react native', offering: 'product design and UX', accept: ['equity', 'mixed'] });
  const dani = side({ skills: ['React Native'], seeking: 'an education startup that needs UX and product', offering: 'mobile apps', accept: ['equity'] });

  it('scores both directions and says what each side brings', () => {
    const f = scorePersonFit(noa, dani)!;
    expect(f.theyBring).toEqual(expect.arrayContaining(['react', 'native', 'mobile']));
    expect(f.youBring).toEqual(expect.arrayContaining(['ux', 'product']));
    expect(f.sharedTerms).toEqual(['equity']);
    expect(f.score).toBeGreaterThan(0);
  });

  it('a two-way fit outranks a one-way one', () => {
    const oneWay = side({ skills: ['React Native'], seeking: 'a bakery', offering: 'mobile apps' });
    expect(scorePersonFit(noa, dani)!.score).toBeGreaterThan(scorePersonFit(noa, oneWay)!.score);
  });

  it('nobody is suggested who brings nothing I asked for', () => {
    expect(scorePersonFit(noa, side({ skills: ['Baking'], seeking: 'product design', offering: 'bread' }))).toBeNull();
    expect(scorePersonFit(side(), dani)).toBeNull();
  });

  it('stays an integer in 0..100', () => {
    fc.assert(
      fc.property(fc.string(), fc.string(), fc.string(), fc.string(), (a, b, c, d) => {
        const f = scorePersonFit(side({ seeking: a, offering: b }), side({ seeking: c, offering: d, skills: [a] }));
        return f === null || (Number.isInteger(f.score) && f.score >= 0 && f.score <= 100);
      })
    );
  });
});

describe('outreachRefusal', () => {
  const ok: OutreachHistory = { sentToday: 0, invitedThisPerson: false, recentSent: 0, recentNotRelevant: 0, recipientThisWeek: 0, coMembers: false };

  it('lets a first invitation go', () => {
    expect(outreachRefusal(ok)).toBeNull();
  });
  it('caps the sender per day and per person', () => {
    expect(outreachRefusal({ ...ok, sentToday: OUTREACH_CAPS.senderPerDay })).toBe('senderDaily');
    expect(outreachRefusal({ ...ok, invitedThisPerson: true })).toBe('samePerson');
  });
  it('caps the recipient per week, except between people who already share a rikma', () => {
    expect(outreachRefusal({ ...ok, recipientThisWeek: 3 })).toBe('recipientWeekly');
    expect(outreachRefusal({ ...ok, recipientThisWeek: 3, coMembers: true })).toBeNull();
  });
  it('pauses a sender whose invitations are mostly marked not for me, but not on a small sample', () => {
    expect(outreachRefusal({ ...ok, recentSent: 5, recentNotRelevant: 3 })).toBe('paused');
    expect(outreachRefusal({ ...ok, recentSent: 4, recentNotRelevant: 4 })).toBeNull();
    expect(outreachRefusal({ ...ok, recentSent: 10, recentNotRelevant: 5 })).toBeNull();
  });
});
