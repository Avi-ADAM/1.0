/**
 * What the two sides of a partner rikma's share are told (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md §1.3).
 * Pure, like `maturedNotices`: names and ids in, notices out.
 */

import type { LanguageStrings } from '$lib/server/actions/types';
import type { CurrencyCode } from '$lib/money/currencies.js';
import { levOf, type MaturedNotice } from '$lib/server/notifications/matured';
import { moneyTextFor } from '$lib/server/money/notifyMoney';
import { memberName } from '$lib/translation/displayName';

type Id = string | number | null | undefined;
const L = (he: string, en: string, ar: string): LanguageStrings => ({ he, en, ar });
const money = (amount: number, currency: string | null | undefined): LanguageStrings => {
  const m = moneyTextFor((currency as CurrencyCode) || 'ILS');
  return { he: m(amount, 'he'), en: m(amount, 'en'), ar: m(amount, 'ar') };
};
export const sharesUrl = (partnerId: Id) => `/moach/${partnerId}/stakes`;

/** The split was agreed; nobody in the partner rikma holds its share yet. Everyone there is asked. */
export function shareWaits(p: { partnerId: Id; hostName: string; amount: number; currency: string | null }): MaturedNotice {
  const m = money(p.amount, p.currency);
  return {
    kind: 'stakeShare',
    intent: 'consent',
    to: { projectId: p.partnerId },
    title: L(
      `${m.he} מ-${p.hostName} מחכים לרקמה שלך`,
      `${m.en} from ${p.hostName} is waiting for your rikma`,
      `${m.ar} من ${p.hostName} بانتظار الريكما الخاصة بك`
    ),
    body: L(
      'זה החלק של הרקמה בחלוקת הרווחים שם. הכסף יועבר אחרי שמישהו מכם יקבל על עצמו להחזיק אותו עבור הרקמה.',
      "This is the rikma's share of the profit split there. The money moves once one of you takes it on to hold it for the rikma.",
      'هذا نصيب الريكما من تقسيم الأرباح هناك. يُحوَّل المال بعد أن يتولّى أحدكم الاحتفاظ به من أجل الريكما.'
    ),
    url: sharesUrl(p.partnerId)
  };
}

/** The givers now know whom to pay. */
export function shareHasHolder(p: {
  hostId: Id;
  hostName: string;
  partnerName: string;
  holder: unknown;
  currency: string | null;
  givers: { userId: Id; amount: number }[];
}): MaturedNotice[] {
  return p.givers.map((g) => {
    const m = money(g.amount, p.currency);
    const who = (lang: string) => memberName(p.holder, lang);
    return {
      kind: 'stakeShare',
      intent: 'personal',
      to: { userIds: [g.userId] },
      title: L(
        `אפשר להעביר ${m.he} ל-${p.partnerName}`,
        `You can now transfer ${m.en} to ${p.partnerName}`,
        `يمكنك الآن تحويل ${m.ar} إلى ${p.partnerName}`
      ),
      body: L(
        `הכסף יגיע אל ${who('he')}, עבור הרקמה השותפה. ההעברה מחכה לך בלב, ברקמה ${p.hostName}.`,
        `${who('en')} will receive the money for the partner rikma. The transfer is waiting in your heart, under ${p.hostName}.`,
        `سيصل المال إلى ${who('ar')} من أجل الريكما الشريكة. التحويل بانتظارك في القلب، ضمن ${p.hostName}.`
      ),
      url: levOf(p.hostId)
    };
  });
}

/** The holder stepped back before anything was sent: the givers wait, the rikma is asked again. */
export function shareLostHolder(p: {
  hostId: Id;
  hostName: string;
  partnerId: Id;
  partnerName: string;
  amount: number;
  currency: string | null;
  giverIds: Id[];
}): MaturedNotice[] {
  return [
    shareWaits(p),
    {
      kind: 'stakeShare',
      intent: 'personal',
      to: { userIds: p.giverIds },
      title: L(
        `עדיין לא להעביר ל-${p.partnerName}`,
        `Please hold the transfer to ${p.partnerName}`,
        `يُرجى تأجيل التحويل إلى ${p.partnerName}`
      ),
      body: L(
        'מי שהיה אמור להחזיק את הכסף עבור הרקמה השותפה כבר לא מחזיק אותו. נודיע כשמישהו אחר מהרקמה ייקח את זה על עצמו.',
        'The member who was going to hold the money for the partner rikma no longer does. We will tell you when someone else there takes it on.',
        'العضو الذي كان سيحتفظ بالمال من أجل الريكما الشريكة لم يعد يفعل ذلك. سنُعلمك عندما يتولّى ذلك شخص آخر منها.'
      ),
      url: levOf(p.hostId)
    }
  ];
}

/** Received and recorded: it is the partner rikma's income now. */
export function shareReceived(p: {
  partnerId: Id;
  hostName: string;
  amount: number;
  currency: string | null;
  holderId: Id;
}): MaturedNotice {
  const m = money(p.amount, p.currency);
  return {
    kind: 'stakeShare',
    intent: 'outcome',
    to: { projectId: p.partnerId, except: [p.holderId] },
    title: L(`התקבלו ${m.he} מ-${p.hostName}`, `${m.en} arrived from ${p.hostName}`, `وصل ${m.ar} من ${p.hostName}`),
    body: L(
      'החלק של הרקמה ברווחים שם נרשם כהכנסה, והוא ייכנס לחלוקה הבאה שלכם.',
      "The rikma's share of the profit there is recorded as income, and goes into your next split.",
      'سُجّل نصيب الريكما من الأرباح هناك كدخل، وسيدخل في تقسيمكم القادم.'
    ),
    url: `/moach/${p.partnerId}/sales`
  };
}
