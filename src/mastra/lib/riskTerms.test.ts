import { describe, expect, it } from 'vitest';
import { hourTerms, priceTerms } from './riskTerms';

describe('risk terms an agent reads', () => {
  it('names the premium only when one was agreed', () => {
    expect(hourTerms({ perhour: 150, baseRate: 100 })).toEqual({ hourlyRate: 150, riskPerHour: 50 });
    expect(hourTerms({ perhour: 150, baseRate: null })).toEqual({ hourlyRate: 150 });
    expect(hourTerms(null)).toEqual({ hourlyRate: null });
  });

  it('reads a resource at its value in the rikma', () => {
    expect(priceTerms({ price: 100, easy: 130 })).toEqual({ value: 130, riskPrice: 30 });
    expect(priceTerms({ price: 100, easy: 100 })).toEqual({ value: 100 });
    expect(priceTerms({ price: 100, easy: null })).toEqual({ value: 100 });
  });
});
