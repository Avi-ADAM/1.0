/** A question's values in words. `tr` is `$t`; what the asker wrote stays as it was written. */
import type { Answer, Question, QuestionField, Value } from './question';

type Tr = (key: string, vars?: Record<string, unknown>) => string;

export function valueText(tr: Tr, f: QuestionField, v: Value | undefined, intl?: string): string {
  if (v === null || v === undefined || (Array.isArray(v) && v.length === 0)) return tr('lev.question.unset');
  const option = (x: unknown) => f.options?.find((o) => o.value === x)?.label ?? String(x);
  switch (f.type) {
    case 'yesNo':
      return tr(v ? 'lev.question.yes' : 'lev.question.no');
    case 'choice':
      return option(v);
    case 'choices':
      return (v as string[]).map(option).join(', ');
    case 'number': {
      const n = typeof v === 'number' ? v.toLocaleString(intl) : String(v);
      return f.unit ? `${n} ${f.unit}` : n;
    }
    case 'date':
      return new Date(`${v}T00:00:00Z`).toLocaleDateString(intl, { dateStyle: 'long', timeZone: 'UTC' });
    default:
      return String(v);
  }
}

/** One version on one line, for a list of versions. */
export function answerText(tr: Tr, q: Pick<Question, 'fields'>, a: Answer, intl?: string): string {
  if (!a.go) return tr('lev.question.leave');
  if (!q.fields.length) return tr('lev.question.go');
  return q.fields.map((f) => `${f.label}: ${valueText(tr, f, a.values[f.key], intl)}`).join(' · ');
}
