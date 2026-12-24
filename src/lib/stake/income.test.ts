import { describe, expect, it } from 'vitest';
import { buildStakeIncomeNote, isStakeIncomeNote, parseStakeIncomeNote } from './income';
import { isSiteShareNote } from '$lib/revenue/parseSiteShareNote';
import { isDonationNote } from '$lib/revenue/parseDonationNote';

describe('the stake-income note', () => {
  it('reads back what it wrote, also when the name holds the separator or quotes', () => {
    const note = buildStakeIncomeNote({
      fromProjectId: 5,
      fromName: 'Hotel · "The Site"',
      tosplitId: '12',
      halukaId: '88',
      paid: 400.55,
      currency: 'USD'
    });
    expect(parseStakeIncomeNote(note)).toMatchObject({
      fromProjectId: '5',
      fromName: "Hotel · 'The Site'",
      tosplitId: '12',
      halukaId: '88',
      paid: 400.55,
      currency: 'USD'
    });
  });

  it('works with only what is always known', () => {
    const note = buildStakeIncomeNote({ fromProjectId: '5', halukaId: '88', paid: 10 });
    expect(parseStakeIncomeNote(note)).toMatchObject({ fromName: null, tosplitId: null, paid: 10, currency: null });
  });

  it('is never mistaken for another kind of note, nor another for it', () => {
    const note = buildStakeIncomeNote({ fromProjectId: '5', halukaId: '88', paid: 10 });
    expect(isSiteShareNote(note)).toBe(false);
    expect(isDonationNote(note)).toBe(false);
    for (const other of [null, undefined, '', 'stake-incomes report', 'site-share · paid=5', 'a sale']) {
      expect(isStakeIncomeNote(other)).toBe(false);
    }
  });
});
