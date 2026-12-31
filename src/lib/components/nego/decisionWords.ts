/** A version of a rikma decision in words, for what was chosen from a list and not written. */
import { isDelayedLicense } from '$lib/codeLicense/codeLicense.js';
import type { Question } from '$lib/decision/question';
import { answerText } from '$lib/decision/questionText';
import { intlOf } from '$lib/i18n/locales.js';
import type { DecisionWords } from '$lib/nego/claims';
import { describeChange } from '$lib/plugins/toolset';
import type { Toolset } from '$lib/plugins/types';

type Tr = (key: string, vars?: Record<string, unknown>) => string;

export const decisionWords = (
  t: Tr,
  lang: string,
  { toolset, question }: { toolset?: Toolset | null; question?: Question | null }
): DecisionWords => ({
  say(terms, keep) {
    if (terms?.restime) return t(`lev.decisionCounter.restime.${terms.restime}`);
    if (terms && 'license' in terms) {
      const base = t(`lev.decisionCounter.license.${terms.license ?? 'none'}`);
      return isDelayedLicense(terms.license) && terms.openYears
        ? `${base} · ${t('lev.decisionCounter.years', { count: terms.openYears })}`
        : base;
    }
    if (terms?.nameKind) return t(`lev.decisionCounter.nameKind.${terms.nameKind}`);
    if (terms?.answer) return question ? answerText(t, question, terms.answer, intlOf(lang)) : '';
    // A picture and a look have no words: they are the one of today, or another.
    if (terms && JSON.stringify(terms) === JSON.stringify(keep)) return t('nego.v.asToday');
    if (terms && 'picId' in terms) return t('nego.v.newLogo');
    if (terms && 'look' in terms) return t('nego.v.newLook');
    return '';
  },
  step: (change) => describeChange(t, change, toolset)
});
