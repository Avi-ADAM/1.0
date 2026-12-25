import { describe, expect, it } from 'vitest';
import { broughtQuestion } from './bring';
import { normalizeDraft } from './question';

const label = (term: string) => `[${term}]`;

describe('what a member fills in', () => {
  it('becomes a question the server accepts, with only the chosen terms on the table', () => {
    const q = broughtQuestion({ title: ' A new package ', text: ' Why ', link: 'https://docs.example/plan', terms: { date: '2027-01-10', price: 480 } }, label, '₪');
    const draft = normalizeDraft(q);
    expect(draft).toMatchObject({ title: 'A new package', text: 'Why', link: 'https://docs.example/plan' });
    expect(draft.fields).toEqual([
      { key: 'price', label: '[price]', type: 'number', min: 0, unit: '₪' },
      { key: 'date', label: '[date]', type: 'date' }
    ]);
    expect(draft.answer).toEqual({ go: true, values: { price: 480, date: '2027-01-10' } });
  });

  it('may be only words', () => {
    expect(normalizeDraft(broughtQuestion({ title: 'T', text: 'W', link: null, terms: {} }, label, '₪'))).toEqual({
      title: 'T',
      text: 'W',
      fields: [],
      answer: { go: true, values: {} }
    });
  });
});
