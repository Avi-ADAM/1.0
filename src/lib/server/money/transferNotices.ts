/**
 * What each step of a transfer says, and to whom (docs/inprogress/PLAN_MONEY_TRANSFER_CONSENT.md §3).
 *
 * Pure: given the state before and after one event, the notices for the other side (or both).
 * The same builder serves the actions and the silence clock, so a click and a matured clock
 * are announced alike. Hebrew does not guess anyone's gender; the money is said in the
 * rikma's currency.
 */

import type { LanguageStrings } from '$lib/server/actions/types';
import type { CurrencyCode } from '$lib/money/currencies.js';
import { levOf, type MaturedNotice } from '$lib/server/notifications/matured';
import { moneyTextFor } from '$lib/server/money/notifyMoney';
import type { TransferEvent, TransferState } from '$lib/money/transfer/state';

type Id = string | number | null | undefined;
const L = (he: string, en: string, ar: string): LanguageStrings => ({ he, en, ar });

export interface TransferNoticeInput {
  projectId: Id;
  projectName: string;
  currency?: CurrencyCode | string | null;
  senderId: Id;
  receiverId: Id;
  event: TransferEvent;
  before: TransferState;
  after: TransferState;
  /**
   * Where the receiver acts, when it is not the heart of this rikma: whoever holds a partner
   * rikma's share may not be a member here at all.
   */
  receiverUrl?: string;
  /** Gaps opened as their own legs by this step. */
  topUps: { amount: number }[];
}

export function transferNotices(p: TransferNoticeInput): MaturedNotice[] {
  const money = moneyTextFor((p.currency as CurrencyCode) || 'ILS');
  const m = (n: number | null | undefined) => ({ he: money(n ?? 0, 'he'), en: money(n ?? 0, 'en'), ar: money(n ?? 0, 'ar') });
  const url = levOf(p.projectId);
  const r = p.projectName || '';
  const to = (id: Id) => ({ userIds: [id] });
  const n = (intent: MaturedNotice['intent'], who: Id, title: LanguageStrings, body: LanguageStrings): MaturedNotice => ({
    kind: 'haluka',
    intent,
    to: to(who),
    title,
    body,
    url: p.receiverUrl && who === p.receiverId ? p.receiverUrl : url
  });
  const { before: b, after: a, event: ev } = p;
  const total = m(b.amount);
  const gap = p.topUps.reduce((x, t) => x + t.amount, 0);

  const disputed = (): MaturedNotice[] => {
    const got = m(a.receivedAmount);
    const title = L('יש מחלוקת על העברה', 'A transfer is in dispute', 'هناك خلاف على تحويل');
    const body = L(
      `ב${r}: לפי צד אחד נשלחו ${total.he}, ולפי הצד השני הגיעו ${got.he}. הסכום שבמחלוקת לא נספר עד שתהיה גרסה ששניכם חותמים עליה. כדאי לפתוח את השיחה של ההעברה ולהשוות פרטים: אסמכתא, חשבון, תאריך.`,
      `In ${r}: one side says ${total.en} was sent, the other that ${got.en} arrived. The disputed sum is not counted until there is a version you both sign. Open the transfer's conversation and compare details: reference, account, date.`,
      `في ${r}: يقول طرف إنه أُرسل ${total.ar}، ويقول الآخر إنه وصل ${got.ar}. لا يُحتسب المبلغ المختلف عليه حتى تتفقا على صيغة واحدة. افتحا محادثة التحويل وقارنا التفاصيل: المرجع والحساب والتاريخ.`
    );
    return [n('personal', p.senderId, title, body), n('personal', p.receiverId, title, body)];
  };
  if (a.status === 'disputed' && b.status !== 'disputed') return disputed();

  switch (ev.type) {
    case 'sent':
      return [
        n(
          'consent',
          p.receiverId,
          L(`נשלחו אליך ${m(a.sentAmount).he}`, `${m(a.sentAmount).en} was sent to you`, `أُرسل إليك ${m(a.sentAmount).ar}`),
          L(
            `ב${r} סומן שהכסף יצא אליך. אם הוא הגיע, אפשר לאשר קבלה. אם עוד לא רואים אותו, או שהגיע רק חלק, אפשר לומר את זה בכרטיס. בלי תשובה בזמן התגובה של הרקמה, הסכום נרשם כהתקבל.`,
            `In ${r} the money was marked as sent to you. If it arrived, confirm it. If you cannot see it yet, or only part arrived, say so on the card. With no answer within the rikma's response time, it is recorded as received.`,
            `في ${r} سُجّل أن المال أُرسل إليك. إن وصل، أكّد الاستلام. إن لم يظهر بعد أو وصل جزء فقط، قل ذلك في البطاقة. دون ردّ خلال وقت الاستجابة في الريكما، يُسجَّل المبلغ كمستلَم.`
          )
        )
      ];

    case 'received':
      if (a.status === 'settled') {
        return [
          n(
            'personal',
            p.senderId,
            L(`הקבלה של ${total.he} אושרה`, `Receipt of ${total.en} confirmed`, `تم تأكيد استلام ${total.ar}`),
            L(`ההעברה ב${r} נסגרה.`, `The transfer in ${r} is closed.`, `أُغلق التحويل في ${r}.`)
          )
        ];
      }
      return [
        n(
          'consent',
          p.senderId,
          L(
            `דווח שהגיעו ${m(a.receivedAmount).he} מתוך ${total.he}`,
            `${m(a.receivedAmount).en} of ${total.en} reported as received`,
            `أُبلغ عن وصول ${m(a.receivedAmount).ar} من ${total.ar}`
          ),
          L(
            `ב${r}. אפשר לאשר שהיתרה תושלם, או לומר שנשלח הכול ולצרף אסמכתא. בלי תשובה בזמן התגובה של הרקמה, הדיווח נשאר כמו שהוא, והיתרה נפתחת שוב כחוב על המועד המקורי.`,
            `In ${r}. You can confirm the rest will follow, or say it was all sent and attach a reference. With no answer within the rikma's response time, the report stands and the rest reopens as owed, on the original due date.`,
            `في ${r}. يمكنك تأكيد أن الباقي سيُستكمل، أو القول إن كل المبلغ أُرسل وإرفاق مرجع. دون ردّ خلال وقت الاستجابة في الريكما، يبقى البلاغ كما هو ويُفتح الباقي من جديد كدَين على الموعد الأصلي.`
          )
        )
      ];

    case 'notYet':
      return [
        n(
          'personal',
          p.senderId,
          L('ההעברה עוד לא נראית אצל המקבל', 'The transfer is not visible to the receiver yet', 'التحويل لم يظهر بعد لدى المستلم'),
          L(
            `ב${r}. השעון הוארך בשלושה ימים, כי העברה בנקאית לוקחת זמן. כדאי לוודא שהפרטים נכונים.`,
            `In ${r}. The clock was extended by three days, since bank transfers take time. Worth checking the details are right.`,
            `في ${r}. مُدّدت المهلة ثلاثة أيام، لأن التحويل البنكي يستغرق وقتًا. يُستحسن التأكد من صحة التفاصيل.`
          )
        )
      ];

    case 'willTopUp':
      return [
        n(
          'personal',
          p.receiverId,
          L(`השלמה של ${m(gap).he} בדרך`, `A top-up of ${m(gap).en} is coming`, `استكمال بقيمة ${m(gap).ar} في الطريق`),
          L(
            `ב${r}: ${m(a.receivedAmount).he} נסגרו כהתקבלו, והיתרה נפתחה כהעברה משלה.`,
            `In ${r}: ${m(a.receivedAmount).en} closed as received, and the rest opened as its own transfer.`,
            `في ${r}: أُغلق ${m(a.receivedAmount).ar} كمستلَم، وفُتح الباقي كتحويل مستقل.`
          )
        )
      ];

    case 'reaffirm':
      return [
        n(
          'consent',
          p.receiverId,
          L(`נטען שנשלחו כל ${total.he}`, `All ${total.en} is said to have been sent`, `يُقال إن كامل ${total.ar} أُرسل`),
          L(
            `ב${r}${ev.evidence?.length ? ', וצורפה אסמכתא' : ''}. כדאי לבדוק שוב: חשבון אחר, אפליקציה אחרת, העברה שעוד בדרך. אם עדיין לא הגיע הכול, אפשר לעמוד על הדיווח, ואז ההעברה עוברת למחלוקת. בלי תשובה בזמן התגובה של הרקמה, הסכום המלא נרשם כהתקבל.`,
            `In ${r}${ev.evidence?.length ? ', with a reference attached' : ''}. Worth checking again: another account, another app, a transfer still on its way. If it still has not all arrived, you can stand by your report, and the transfer goes to dispute. With no answer within the rikma's response time, the full amount is recorded as received.`,
            `في ${r}${ev.evidence?.length ? '، مع إرفاق مرجع' : ''}. يُستحسن التحقق مجددًا: حساب آخر، تطبيق آخر، تحويل ما زال في الطريق. إن لم يصل كل المبلغ بعد، يمكنك التمسك ببلاغك فينتقل التحويل إلى خلاف. دون ردّ خلال وقت الاستجابة، يُسجَّل المبلغ كاملًا كمستلَم.`
          )
        )
      ];

    case 'proposeDelay': {
      const d = dateText(ev.dueAt);
      const other = ev.by === 'sender' ? p.receiverId : p.senderId;
      return [
        n(
          'consent',
          other,
          L(`הוצע מועד חדש להעברה של ${total.he}`, `A new date is proposed for ${total.en}`, `اقتُرح موعد جديد لتحويل ${total.ar}`),
          L(
            `ב${r}: עד ${d.he}. אפשר לאשר או להציע מועד אחר. בלי תשובה בזמן התגובה של הרקמה, המועד הזה נקבע.`,
            `In ${r}: by ${d.en}. You can approve it or propose another date. With no answer within the rikma's response time, this date is set.`,
            `في ${r}: حتى ${d.ar}. يمكنك الموافقة أو اقتراح موعد آخر. دون ردّ خلال وقت الاستجابة في الريكما، يُعتمد هذا الموعد.`
          )
        )
      ];
    }

    case 'approveDelay': {
      const d = dateText(a.dueAt);
      const other = ev.by === 'sender' ? p.receiverId : p.senderId;
      return [
        n(
          'personal',
          other,
          L('המועד החדש אושר', 'The new date was approved', 'تمت الموافقة على الموعد الجديد'),
          L(`ב${r}: ${total.he} עד ${d.he}.`, `In ${r}: ${total.en} by ${d.en}.`, `في ${r}: ${total.ar} حتى ${d.ar}.`)
        )
      ];
    }

    case 'clock':
      return clockNotices(p, n, m, total, gap, r);

    default:
      return [];
  }
}

/** A due date as a reader of each language writes it — date only, the rikma's clock is not that precise. */
function dateText(ms: number): LanguageStrings {
  const f = (loc: string) => new Date(ms).toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' });
  return { he: f('he-IL'), en: f('en-GB'), ar: f('ar') };
}

function clockNotices(
  p: TransferNoticeInput,
  n: (i: MaturedNotice['intent'], who: Id, t: LanguageStrings, b: LanguageStrings) => MaturedNotice,
  m: (x: number | null | undefined) => LanguageStrings,
  total: LanguageStrings,
  gap: number,
  r: string
): MaturedNotice[] {
  const { before: b, after: a } = p;
  const kind = b.clock?.kind;
  if (kind === 'receipt' && a.status === 'settled') {
    return [
      n(
        'personal',
        p.receiverId,
        L(`${total.he} נרשמו כהתקבלו`, `${total.en} recorded as received`, `سُجّل ${total.ar} كمستلَم`),
        L(
          `לא הגיעה תשובה בזמן התגובה של ${r}, ולכן הסכום שנשלח נרשם כהתקבל.`,
          `No answer came within ${r}'s response time, so the amount sent is recorded as received.`,
          `لم يصل ردّ خلال وقت الاستجابة في ${r}، لذلك سُجّل المبلغ المرسَل كمستلَم.`
        )
      ),
      n(
        'personal',
        p.senderId,
        L('ההעברה נסגרה כהתקבלה', 'The transfer closed as received', 'أُغلق التحويل كمستلَم'),
        L(
          `לא הגיעה תשובה בזמן, ולכן ${total.he} ב${r} נרשמו כהתקבלו.`,
          `No answer came in time, so ${total.en} in ${r} is recorded as received.`,
          `لم يصل ردّ في الوقت المحدد، لذلك سُجّل ${total.ar} في ${r} كمستلَم.`
        )
      )
    ];
  }
  if (kind === 'short' && a.status === 'settled') {
    return [
      n(
        'consent',
        p.senderId,
        L(`יתרה של ${m(gap).he} נפתחה שוב`, `${m(gap).en} reopened as owed`, `أُعيد فتح ${m(gap).ar} كدَين`),
        L(
          `לא הגיעה תשובה לדיווח בזמן התגובה של ${r}, ולכן הדיווח נשאר: הגיעו ${m(a.receivedAmount).he}. היתרה פתוחה כהעברה משלה, על המועד המקורי.`,
          `The report got no answer within ${r}'s response time, so it stands: ${m(a.receivedAmount).en} arrived. The rest is open as its own transfer, on the original due date.`,
          `لم يصل ردّ على البلاغ خلال وقت الاستجابة في ${r}، لذلك يبقى: وصل ${m(a.receivedAmount).ar}. الباقي مفتوح كتحويل مستقل على الموعد الأصلي.`
        )
      ),
      n(
        'personal',
        p.receiverId,
        L(`הדיווח שלך נשאר`, `Your report stands`, `بلاغك قائم`),
        L(
          `ב${r}: ${m(a.receivedAmount).he} נסגרו כהתקבלו, ו-${m(gap).he} נפתחו שוב כחוב.`,
          `In ${r}: ${m(a.receivedAmount).en} closed as received, and ${m(gap).en} reopened as owed.`,
          `في ${r}: أُغلق ${m(a.receivedAmount).ar} كمستلَم، وأُعيد فتح ${m(gap).ar} كدَين.`
        )
      )
    ];
  }
  if (kind === 'delay') {
    const d = dateText(a.dueAt);
    const t = L('המועד החדש נקבע', 'The new date is set', 'اعتُمد الموعد الجديد');
    const body = L(
      `לא הגיעה תשובה בזמן התגובה של ${r}, ולכן ההעברה של ${total.he} נקבעה עד ${d.he}.`,
      `No answer came within ${r}'s response time, so the transfer of ${total.en} is now due by ${d.en}.`,
      `لم يصل ردّ خلال وقت الاستجابة في ${r}، لذلك أصبح تحويل ${total.ar} مستحقًا حتى ${d.ar}.`
    );
    return [n('personal', p.senderId, t, body), n('personal', p.receiverId, t, body)];
  }
  if (kind === 'pay' && a.overdueAt != null && b.overdueAt == null) {
    return [
      n(
        'consent',
        p.senderId,
        L(`המועד להעברה של ${total.he} עבר`, `The due date for ${total.en} has passed`, `انقضى موعد تحويل ${total.ar}`),
        L(
          `ב${r}. אפשר לסמן בכרטיס שהכסף נשלח, או להציע שם מועד אחר.`,
          `In ${r}. Mark the money as sent on the card, or propose another date there.`,
          `في ${r}. سجّل في البطاقة أن المال أُرسل، أو اقترح هناك موعدًا آخر.`
        )
      ),
      n(
        'personal',
        p.receiverId,
        L('המועד להעברה אליך עבר', 'A transfer to you is past due', 'انقضى موعد تحويل إليك'),
        L(
          `ב${r}: ${total.he}. הודענו גם לצד שמעביר.`,
          `In ${r}: ${total.en}. The sending side was told too.`,
          `في ${r}: ${total.ar}. أُبلغ الطرف المرسِل أيضًا.`
        )
      )
    ];
  }
  return [];
}
