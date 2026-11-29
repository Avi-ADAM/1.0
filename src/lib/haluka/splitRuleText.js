/**
 * A split rule in words, for the calendar and the vote card
 * (docs/inprogress/PLAN_SPLIT_SCHEDULE.md §2). Every word comes from
 * `moach.splitRule.*`, which loads on every route.
 */
import { ruleOf } from './splitRule';

/**
 * @param {(key: string, vars?: Record<string, unknown>) => string} tr  the `$t` store's value
 * @param {unknown} raw  a stored or proposed rule
 * @param {string} [lang]
 */
export function splitRuleText(tr, raw, lang = 'he') {
  const rule = ruleOf(raw);
  const loc = lang === 'en' ? 'en-GB' : lang;
  switch (rule.freq) {
    case 'daily':
      return tr('moach.splitRule.text.daily');
    case 'weekly': {
      // 2026-11-29 is a Sunday: +weekday days is that weekday, in the reader's language.
      const day = new Date(Date.UTC(2026, 10, 29 + rule.weekday)).toLocaleDateString(loc, { weekday: 'long', timeZone: 'UTC' });
      return tr('moach.splitRule.text.weekly', { day });
    }
    case 'monthly':
      return tr('moach.splitRule.text.monthly', { day: rule.day });
    case 'yearly': {
      const date = new Date(Date.UTC(2024, rule.month - 1, rule.day)).toLocaleDateString(loc, {
        day: 'numeric',
        month: 'long',
        timeZone: 'UTC'
      });
      return tr('moach.splitRule.text.yearly', { date });
    }
    default:
      return tr('moach.splitRule.text.onPropose');
  }
}
