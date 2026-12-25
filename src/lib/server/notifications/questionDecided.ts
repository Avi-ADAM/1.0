/**
 * What the rikma is told when a question brought to it was decided
 * ($lib/server/decision/question). Whoever brought it hears it here too, and
 * goes on with the work.
 *
 * Its own words, because a question changes nothing in the rikma by itself, and
 * "leave it as it is" may be what was agreed: "the change takes effect" would be
 * wrong for both. Pure, and shared by the two ways a decision closes: the last
 * signature (`voteOnDecision`) and silence (`questionMatured`).
 */
import type { LanguageStrings } from '$lib/server/actions/types';

export interface DecidedQuestion {
  title: string;
  /** false = the rikma agreed to leave it as it is. */
  go: boolean;
}

export function questionDecidedWords(q: DecidedQuestion, by: 'vote' | 'silence'): { title: LanguageStrings; body: LanguageStrings } {
  return {
    title: q.go
      ? { he: `הרקמה הסכימה: ${q.title}`, en: `The rikma agreed: ${q.title}`, ar: `وافقت الريكما: ${q.title}` }
      : { he: `נשאר כמו שזה: ${q.title}`, en: `It stays as it is: ${q.title}`, ar: `يبقى كما هو: ${q.title}` },
    body:
      by === 'vote'
        ? {
            he: 'כל חברי הרקמה חתמו על אותה גרסה. היא נשארת כתובה בדף ההחלטה.',
            en: 'Every member signed the same version. It stays written on the decision’s page.',
            ar: 'وقّع جميع الأعضاء على النسخة نفسها. تبقى مكتوبة في صفحة القرار.'
          }
        : {
            he: 'לא הוצעה גרסה אחרת בזמן התגובה של הרקמה, ולכן הוסכמה הגרסה האחרונה. היא נשארת כתובה בדף ההחלטה.',
            en: 'No other version was proposed within the rikma’s response time, so the latest one is agreed. It stays written on the decision’s page.',
            ar: 'لم تُقترح نسخة أخرى خلال وقت الاستجابة في الريكما، لذلك أُقرّت النسخة الأخيرة. تبقى مكتوبة في صفحة القرار.'
          }
  };
}
