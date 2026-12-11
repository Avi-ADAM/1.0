import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { scoreOpportunityFit, words, byFit, fitPrecision, fitBand, FIT_WEIGHTS, type FitInput, type FitProfile } from './fit';

const item = (over: Partial<FitInput> = {}): FitInput => ({
  title: '', summary: '', skills: [], compensation: 'unknown', trust: 'self', ...over
});
const profile = (over: Partial<FitProfile> = {}): FitProfile => ({ skills: [], brief: '', accept: [], ...over });

describe('words', () => {
  it('drops stop words and short tokens, strips niqqud and one Hebrew prefix', () => {
    expect(words('The UX designer for you')).toEqual(['ux', 'designer']);
    expect(words('go to it')).toEqual([]);
    expect(words('לְמעצבת')).toContain('מעצבת');
    expect(words('ובמאפייה')).toContain('במאפייה');
  });
  it('keeps the two-letter words that name a skill, and only those', () => {
    expect(words('UX and UI by an ok AI')).toEqual(['ux', 'ui', 'ai']);
  });

  it('keeps tech tokens like c++ and node.js', () => {
    expect(words('Node.js and C++ dev')).toEqual(expect.arrayContaining(['node.js', 'c++', 'dev']));
  });
});

describe('scoreOpportunityFit', () => {
  it('an item naming a held skill scores and says which', () => {
    const f = scoreOpportunityFit(item({ title: 'Looking for a Figma designer' }), profile({ skills: ['Figma', 'Excel'] }));
    expect(f.reasons.skills).toEqual(['Figma']);
    expect(f.score).toBe(FIT_WEIGHTS.skill);
  });

  it('a multi-word skill needs all its words, not one of them', () => {
    const p = profile({ skills: ['product design'] });
    expect(scoreOpportunityFit(item({ summary: 'we need design help' }), p).reasons.skills).toEqual([]);
    expect(scoreOpportunityFit(item({ summary: 'design of a product line' }), p).reasons.skills).toEqual(['product design']);
  });

  it('matches across the Hebrew prefix and in any locale the skill has', () => {
    const p = profile({ skills: ['עיצוב', 'Design'] });
    const f = scoreOpportunityFit(item({ summary: 'דרושה עזרה בעיצוב לוגו' }), p);
    expect(f.reasons.skills).toEqual(['עיצוב']);
  });

  it('words from the brief count, but not twice for a word a skill already claimed', () => {
    const f = scoreOpportunityFit(
      item({ summary: 'bakery partner wanted, figma a plus' }),
      profile({ skills: ['Figma'], brief: 'a bakery partner, figma' })
    );
    expect(f.reasons.skills).toEqual(['Figma']);
    expect(f.reasons.words).toEqual(['bakery', 'partner']);
  });

  it('payment shape ranks, it does not hide', () => {
    const p = profile({ skills: ['Figma'], accept: ['equity'] });
    const cash = scoreOpportunityFit(item({ title: 'Figma', compensation: 'cash' }), p);
    const eq = scoreOpportunityFit(item({ title: 'Figma', compensation: 'equity' }), p);
    expect(cash.reasons.compensation).toBe('mismatch');
    expect(eq.reasons.compensation).toBe('match');
    expect(eq.score).toBeGreaterThan(cash.score);
    expect(cash.score).toBeGreaterThan(0);
  });

  it('unverified items are discounted, never zeroed', () => {
    const p = profile({ skills: ['Figma'] });
    const self = scoreOpportunityFit(item({ title: 'Figma' }), p).score;
    const agent = scoreOpportunityFit(item({ title: 'Figma', trust: 'unverified' }), p).score;
    expect(agent).toBeLessThan(self);
    expect(agent).toBeGreaterThan(0);
  });

  it('is always an integer between 0 and 100', () => {
    fc.assert(
      fc.property(fc.string(), fc.string(), fc.array(fc.string(), { maxLength: 10 }), fc.string(), (t, s, sk, b) => {
        const f = scoreOpportunityFit(
          item({ title: t, summary: s, skills: sk, compensation: 'cash', trust: 'unverified' }),
          profile({ skills: sk, brief: b, accept: ['cash'] })
        );
        return Number.isInteger(f.score) && f.score >= 0 && f.score <= 100;
      })
    );
  });
});

describe('byFit and fitPrecision', () => {
  it('sorts best first, keeps order on ties, nulls last', () => {
    const rows = [{ id: 1, fitScore: null }, { id: 2, fitScore: 10 }, { id: 3, fitScore: 40 }, { id: 4, fitScore: 10 }];
    expect(byFit(rows).map((r) => r.id)).toEqual([3, 2, 4, 1]);
  });

  it('counts only rated rows, per band', () => {
    const b = fitPrecision([
      { fitScore: 85, feedback: 'relevant' },
      { fitScore: 90, feedback: 'notRelevant' },
      { fitScore: 5, feedback: 'notRelevant' },
      { fitScore: 50, feedback: null },
      { fitScore: null, feedback: 'relevant' }
    ]);
    expect(b.find((x) => x.from === 80)).toEqual({ from: 80, rated: 2, relevant: 1, precision: 0.5 });
    expect(b.find((x) => x.from === 0)).toEqual({ from: 0, rated: 1, relevant: 0, precision: 0 });
    expect(b.find((x) => x.from === 40)?.rated).toBe(0);
  });
});

describe('fitBand', () => {
  it('says nothing for no overlap, and bands the rest', () => {
    expect([null, 0, 8, 25, 49, 50, 100].map(fitBand)).toEqual([null, null, 'partial', 'good', 'good', 'strong', 'strong']);
  });
});
