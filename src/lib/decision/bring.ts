/**
 * What a member fills in to bring something to the rikma's consent → a question
 * ($lib/decision/question, docs/inprogress/PLAN_BRING_TO_CONSENT.md). Pure.
 *
 * A term is what exactly is agreed, beside the yes. The others can propose
 * another wording, price or date; without any, only to leave it as it is.
 */
import type { FieldType } from './question';

export const TERMS = ['wording', 'price', 'date'] as const;
export type Term = (typeof TERMS)[number];

const TYPE: Record<Term, FieldType> = { wording: 'longText', price: 'number', date: 'date' };

export interface Brought {
  title: string;
  text: string;
  link: string | null;
  /** Only the terms the member chose. */
  terms: Partial<Record<Term, string | number | null>>;
}

export function broughtQuestion(b: Brought, label: (term: Term) => string, currency: string) {
  return {
    title: b.title.trim(),
    text: b.text.trim(),
    ...(b.link ? { link: b.link } : {}),
    fields: TERMS.filter((term) => term in b.terms).map((term) => ({
      key: term,
      label: label(term),
      type: TYPE[term],
      ...(term === 'price' ? { min: 0, unit: currency } : {}),
      value: b.terms[term] ?? null
    }))
  };
}
