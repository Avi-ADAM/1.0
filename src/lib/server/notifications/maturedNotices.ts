/**
 * What each silence maturation says, and to whom (N5,
 * docs/done/PLAN_REALTIME_MIGRATION.md §6.5). Pure — the timegrama
 * handlers call one of these with the names and ids they already read and pass
 * the result to `tellMatured`; the tests pin recipients and intents.
 *
 * Intents follow the explicit twin of each path, so a silence and a unanimous
 * vote are announced alike: a rikma-wide result is `outcome` to the members
 * (closeFiniapruval, finalizeAskAcceptance, …); a result about one person is
 * `personal`; a maturation that opens a new round waiting on someone is
 * `consent` — their silence is not counted, or the clock runs against them.
 *
 * Hebrew is written so it does not guess anyone's gender. Content in five
 * languages is SMART_NOTICES stage 6; until then he / en / ar, like every
 * action's templates.
 */

import type { LanguageStrings } from '$lib/server/actions/types';
import { levOf, type MaturedNotice } from './matured';
import { questionDecidedWords, type DecidedQuestion } from './questionDecided';
import { moneyTextFor } from '$lib/server/money/notifyMoney';
import { restimeLabel } from '$lib/server/actions/configs/actionUtils.js';
import type { CurrencyCode } from '$lib/money/currencies.js';
import { GRACE_H } from '$lib/timers/forgotten.js';

type Id = string | number | null | undefined;
const L = (he: string, en: string, ar: string): LanguageStrings => ({ he, en, ar });

const moach = (pid: Id, tab = '') => (pid != null ? `/moach/${pid}${tab ? `/${tab}` : ''}` : '/lev');
const voteUrl = (pid: Id, kind: string, id: Id) =>
  pid != null && id != null ? `/moach/${pid}/votes/${kind}/${id}` : moach(pid, 'votes');

// The sentence every rikma-wide maturation opens with.
const SILENT = L(
  'אף אחד לא התנגד בזמן התגובה של הרקמה',
  "Nobody objected within the rikma's response time",
  'لم يعترض أحد خلال وقت الاستجابة في الريكما'
);
const after = (s: LanguageStrings, rest: LanguageStrings): LanguageStrings =>
  L(`${s.he}, ${rest.he}`, `${s.en}, ${rest.en}`, `${s.ar}، ${rest.ar}`);

// ── pendm / pmash ──────────────────────────────────────────────────────────

export function pendmOpened(p: { projectId: Id; name: string }): MaturedNotice {
  return {
    kind: 'pendm',
    intent: 'outcome',
    to: { projectId: p.projectId },
    title: L(`המשימה "${p.name}" אושרה בשתיקה`, `The mission "${p.name}" was approved by silence`, `تمت الموافقة على المهمة «${p.name}» بالصمت`),
    body: after(SILENT, L('ולכן ההצעה אושרה. המשימה פתוחה עכשיו לשותפים.', 'so the proposal stands. The mission is now open to partners.', 'لذلك أُقرّ الاقتراح. المهمة مفتوحة الآن للشركاء.')),
    url: moach(p.projectId, 'open')
  };
}

/** A mission proposed for one person: the rikma said yes, now it is theirs to answer. */
export function pendmOfferedToAssignee(p: { projectId: Id; name: string; assigneeId: Id }): MaturedNotice[] {
  return [
    {
      kind: 'pendm',
      intent: 'outcome',
      to: { projectId: p.projectId, except: [p.assigneeId] },
      title: L(`המשימה "${p.name}" אושרה בשתיקה`, `The mission "${p.name}" was approved by silence`, `تمت الموافقة على المهمة «${p.name}» بالصمت`),
      body: after(SILENT, L('ולכן ההצעה אושרה. המשימה מוצעת עכשיו למי שהוצעה לו, ומחכה לתשובה שלו.', 'so the proposal stands. The mission is now offered to the person it named, and waits for their answer.', 'لذلك أُقرّ الاقتراح. المهمة معروضة الآن على من سُمّي لها، وتنتظر ردّه.')),
      url: moach(p.projectId, 'open')
    },
    {
      kind: 'pendm',
      intent: 'consent',
      to: { userIds: [p.assigneeId] },
      title: L(`הרקמה מציעה לך את המשימה "${p.name}"`, `The rikma offers you the mission "${p.name}"`, `الريكما تعرض عليك المهمة «${p.name}»`),
      body: L(
        'ההצעה אושרה ברקמה, ועכשיו התשובה שלך: לאשר, לדון או להציע תנאים אחרים. המשימה לא תירשם על שמך בלי הסכמה שלך - בלי תגובה בזמן התגובה של הרקמה, היא חוזרת לרקמה.',
        "The rikma approved it, and now it is your answer: approve, discuss, or propose other terms. It will not be registered in your name without your yes - with no answer within the rikma's response time, it goes back to the rikma.",
        'وافقت الريكما على الاقتراح، والآن دورك: الموافقة أو النقاش أو اقتراح شروط أخرى. لن تُسجَّل المهمة باسمك دون موافقتك - وإن لم تردّ خلال وقت الاستجابة تعود إلى الريكما.'
      ),
      url: levOf(p.projectId)
    }
  ];
}

/** `given`: the member who proposed it brings it, so nobody is looked for. */
export function pmashOpened(p: { projectId: Id; name: string; given?: boolean }): MaturedNotice {
  return {
    kind: 'pmash',
    intent: 'outcome',
    to: { projectId: p.projectId },
    title: L(`המשאב "${p.name}" אושר בשתיקה`, `The resource "${p.name}" was approved by silence`, `تمت الموافقة على المورد «${p.name}» بالصمت`),
    body: after(
      SILENT,
      p.given
        ? L('ולכן ההצעה אושרה. המשאב מגיע מהצד שהציע אותו, ולכן לא מחפשים מישהו אחר.', 'so the proposal stands. The member who proposed it also brings it, so nobody else is looked for.', 'لذلك أُقرّ الاقتراح. من اقترحه هو من يوفّره، لذا لا يُبحث عن شخص آخر.')
        : L('ולכן ההצעה אושרה. הרקמה מחפשת עכשיו מי שיביא אותו.', 'so the proposal stands. The rikma is now looking for someone to bring it.', 'لذلك أُقرّ الاقتراح. تبحث الريكما الآن عمّن يوفّره.')
    ),
    url: moach(p.projectId, p.given ? 'votes' : 'open')
  };
}

// ── ask / askm (candidacies) ───────────────────────────────────────────────

export function askAccepted(p: { projectId: Id; name: string; takerId: Id; takerName?: string | null }): MaturedNotice[] {
  const who = p.takerName?.trim();
  return [
    {
      kind: 'ask',
      intent: 'outcome',
      to: { projectId: p.projectId, except: [p.takerId] },
      title: L(`המועמדות ל"${p.name}" אושרה בשתיקה`, `The candidacy for "${p.name}" was approved by silence`, `تمت الموافقة على الترشّح لـ«${p.name}» بالصمت`),
      body: after(
        SILENT,
        who
          ? L(`ולכן המשימה רשומה עכשיו על שם ${who}.`, `so the mission is now registered to ${who}.`, `لذلك أصبحت المهمة مسجّلة باسم ${who}.`)
          : L('ולכן המשימה רשומה עכשיו על שם מי שהגיש את המועמדות.', 'so the mission is now registered to the candidate.', 'لذلك أصبحت المهمة مسجّلة باسم المرشّح.')
      ),
      url: moach(p.projectId, 'progress')
    },
    {
      kind: 'ask',
      intent: 'personal',
      to: { userIds: [p.takerId] },
      title: L(`התקבלת למשימה "${p.name}"`, `You were accepted for "${p.name}"`, `تم قبولك في المهمة «${p.name}»`),
      body: L(
        'הרקמה לא התנגדה בזמן התגובה שלה, ולכן המועמדות שלך אושרה והמשימה רשומה עכשיו על שמך.',
        'The rikma raised no objection within its response time, so your candidacy is approved and the mission is now yours.',
        'لم تعترض الريكما خلال وقت الاستجابة، لذلك قُبل ترشّحك وأصبحت المهمة مسجّلة باسمك.'
      ),
      url: levOf(p.projectId)
    }
  ];
}

/** An assigned offer its assignee never answered: their silence is not a yes. */
export function askOfferLapsed(p: { projectId: Id; name: string; takerId: Id }): MaturedNotice[] {
  return [
    {
      kind: 'ask',
      intent: 'outcome',
      to: { projectId: p.projectId, except: [p.takerId] },
      title: L(`המשימה "${p.name}" פתוחה שוב`, `The mission "${p.name}" is open again`, `المهمة «${p.name}» مفتوحة من جديد`),
      body: L(
        'מי שהמשימה הוצעה לו לא ענה בזמן התגובה, ולכן היא חזרה לרקמה ואפשר לחפש לה מישהו אחר, או להציע לו אותה שוב מהלוח "פתוח לשותפים".',
        'The person it was offered to did not answer within the response time, so it went back to the rikma and can be offered to someone else, or offered to them again from the "Open for partners" board.',
        'لم يردّ من عُرضت عليه المهمة خلال وقت الاستجابة، لذلك عادت إلى الريكما ويمكن البحث عن شخص آخر، أو عرضها عليه من جديد من لوحة «مفتوح للشركاء».'
      ),
      url: moach(p.projectId, 'open')
    },
    {
      kind: 'ask',
      intent: 'personal',
      to: { userIds: [p.takerId] },
      title: L(`ההצעה למשימה "${p.name}" חזרה לרקמה`, `The offer of "${p.name}" went back to the rikma`, `عاد عرض المهمة «${p.name}» إلى الريكما`),
      body: L(
        'לא התקבלה ממך תשובה בזמן התגובה, ולכן המשימה לא נרשמה על שמך. אם היא עדיין מתאימה לך, אפשר להחזיר את ההצעה בלחיצה מהלוח "פתוח לשותפים" של הרקמה, כל עוד אף אחד אחר לא לקח אותה. החודשים הקודמים שהוזנו בה נשמרים.',
        `No answer came from you within the response time, so the mission was not registered in your name. If it still suits you, you can restore the offer with one tap on the rikma's "Open for partners" board, as long as nobody else has taken it. The past months entered on it are kept.`,
        'لم يصل ردّك خلال وقت الاستجابة، لذلك لم تُسجَّل المهمة باسمك. إن كانت لا تزال تناسبك يمكنك استعادة العرض بنقرة من لوحة «مفتوح للشركاء» في الريكما، ما دام لم يأخذها أحد آخر. الأشهر السابقة المسجَّلة فيها محفوظة.'
      ),
      url: moach(p.projectId, 'open')
    }
  ];
}

/**
 * A lapsed assigned offer was put back on the table (reviveLapsedAsk). Either
 * the member it was offered to said they still want it, or a member of the
 * rikma offered it to them again. The rikma has a full new restime either way.
 */
export function askOfferRestored(p: {
  projectId: Id;
  name: string;
  takerId: Id;
  takerName: string;
  reviverId: Id;
  byTaker: boolean;
}): MaturedNotice[] {
  const title = L(
    `ההצעה למשימה "${p.name}" חזרה לשולחן`,
    `The offer of "${p.name}" is back on the table`,
    `عاد عرض المهمة «${p.name}» إلى الطاولة`
  );
  if (p.byTaker) {
    return [
      {
        kind: 'ask',
        intent: 'consent',
        to: { projectId: p.projectId, except: [p.takerId] },
        title,
        body: L(
          `המשימה עדיין רצויה אצל ${p.takerName}, וההצעה אושרה שם. לרקמה יש שוב זמן תגובה מלא: אפשר לאשר, לפתוח שיחה או להציע גרסה אחרת. בשתיקה המשימה תירשם על שם ${p.takerName}, עם החודשים הקודמים שהוזנו בה.`,
          `${p.takerName} still wants the mission and said yes to the offer. The rikma has a full response time again: approve, open a discussion or counter. If nobody objects, the mission is registered to ${p.takerName}, with the past months entered on it.`,
          `${p.takerName} لا يزال يريد المهمة ووافق على العرض. لدى الريكما وقت استجابة كامل من جديد: الموافقة أو فتح نقاش أو اقتراح نسخة أخرى. إن لم يعترض أحد تُسجَّل المهمة باسم ${p.takerName} مع الأشهر السابقة المسجَّلة فيها.`
        ),
        url: moach(p.projectId, 'votes')
      }
    ];
  }
  return [
    {
      kind: 'ask',
      intent: 'consent',
      to: { userIds: [p.takerId] },
      title,
      body: L(
        'ההצעה שחזרה לרקמה הוצעה לך שוב. כדי שהמשימה תירשם על שמך צריך אישור ממך בתוך זמן התגובה של הרקמה. החודשים הקודמים שהוזנו בה נשמרים.',
        `The offer that went back to the rikma was offered to you again. For the mission to be registered to you, your yes is needed within the rikma's response time. The past months entered on it are kept.`,
        'عُرض عليك من جديد العرض الذي عاد إلى الريكما. لكي تُسجَّل المهمة باسمك يلزم موافقتك خلال وقت الاستجابة في الريكما. الأشهر السابقة المسجَّلة فيها محفوظة.'
      ),
      url: '/lev'
    },
    {
      kind: 'ask',
      intent: 'outcome',
      to: { projectId: p.projectId, except: [p.takerId, p.reviverId] },
      title,
      body: L(
        `המשימה הוצעה שוב ל${p.takerName}. לרקמה יש שוב זמן תגובה מלא לאשר, לפתוח שיחה או להציע גרסה אחרת.`,
        `The mission was offered to ${p.takerName} again. The rikma has a full response time again to approve, discuss or counter.`,
        `عُرضت المهمة من جديد على ${p.takerName}. لدى الريكما وقت استجابة كامل من جديد للموافقة أو النقاش أو اقتراح نسخة أخرى.`
      ),
      url: moach(p.projectId, 'votes')
    }
  ];
}

export function askmAccepted(p: { projectId: Id; name: string; takerId: Id }): MaturedNotice[] {
  return [
    {
      kind: 'askm',
      intent: 'outcome',
      to: { projectId: p.projectId, except: [p.takerId] },
      title: L(`ההצעה למשאב "${p.name}" אושרה בשתיקה`, `The offer for the resource "${p.name}" was approved by silence`, `تمت الموافقة على عرض المورد «${p.name}» بالصمت`),
      body: after(SILENT, L('ולכן ההצעה התקבלה והמשאב נכנס לרקמה.', 'so the offer is accepted and the resource joins the rikma.', 'لذلك قُبل العرض وانضمّ المورد إلى الريكما.')),
      url: moach(p.projectId, 'resources')
    },
    {
      kind: 'askm',
      intent: 'personal',
      to: { userIds: [p.takerId] },
      title: L(`ההצעה שלך למשאב "${p.name}" התקבלה`, `Your offer for "${p.name}" was accepted`, `قُبل عرضك للمورد «${p.name}»`),
      body: L(
        'הרקמה לא התנגדה בזמן התגובה שלה, ולכן ההצעה שלך אושרה והמשאב רשום עכשיו על שמך.',
        'The rikma raised no objection within its response time, so your offer is approved and the resource is now registered to you.',
        'لم تعترض الريكما خلال وقت الاستجابة، لذلك أُقرّ عرضك وأصبح المورد مسجّلًا باسمك.'
      ),
      url: levOf(p.projectId)
    }
  ];
}

// ── finiapruval ────────────────────────────────────────────────────────────

export function finiapprovalMatured(p: { projectId: Id; name: string; hours: number; isHours: boolean }): MaturedNotice {
  const h = Number(p.hours) || 0;
  return {
    kind: 'finiapruval',
    intent: 'outcome',
    to: { projectId: p.projectId },
    title: p.isHours
      ? L(`${h} שעות על "${p.name}" אושרו בשתיקה`, `${h} hours on "${p.name}" were approved by silence`, `تمت الموافقة على ${h} ساعة في «${p.name}» بالصمت`)
      : L(`המשימה "${p.name}" הושלמה`, `The mission "${p.name}" is complete`, `اكتملت المهمة «${p.name}»`),
    body: after(
      SILENT,
      p.isHours
        ? L('ולכן השעות נכנסו לחשבון.', 'so the hours are counted.', 'لذلك احتُسبت الساعات.')
        : L('ולכן הסיום אושר והשעות נכנסו לחשבון.', 'so the finish is approved and the hours are counted.', 'لذلك أُقرّ الإنهاء واحتُسبت الساعات.')
    ),
    url: moach(p.projectId, 'progress')
  };
}

/** An approved hourly value closed a timer; the hours on it are now a vote of their own. */
export function hoursOpenedByRateChange(p: {
  projectId: Id;
  finiapruvalId: Id;
  name: string;
  hours: number;
  restime?: string | null;
  voterIds: Id[];
}): MaturedNotice {
  const h = Number(p.hours) || 0;
  return {
    kind: 'finiapruval',
    intent: 'consent',
    to: { userIds: p.voterIds },
    title: L(`${h} שעות על "${p.name}" ממתינות לאישור`, `${h} hours on "${p.name}" await approval`, `${h} ساعة في «${p.name}» بانتظار الموافقة`),
    body: L(
      `שווי השעה במשימה השתנה, ולכן השעות שנצברו לפני השינוי הוגשו לאישור בשווי הקודם. אפשר לאשר, לשוחח או להציע גרסה אחרת. ללא תגובה תוך ${restimeLabel(p.restime, 'he')} הן יאושרו מעצמן.`,
      `The mission's hourly value changed, so the hours logged before the change were filed for approval at the previous value. You can approve, discuss or propose another version. With no response within ${restimeLabel(p.restime, 'en')} they are approved on their own.`,
      `تغيّرت قيمة الساعة في المهمة، لذلك قُدّمت الساعات المسجّلة قبل التغيير للموافقة بالقيمة السابقة. يمكنك الموافقة أو النقاش أو اقتراح نسخة أخرى. إذا لم يكن هناك رد خلال ${restimeLabel(p.restime, 'ar')} تتم الموافقة عليها تلقائيًا.`
    ),
    url: voteUrl(p.projectId, 'fini', p.finiapruvalId)
  };
}

// ── decision ───────────────────────────────────────────────────────────────

/** An archive / edit proposal took effect. */
export function objectChangeApplied(p: {
  projectId: Id;
  decisionId: Id;
  decisionName: string;
  effectiveFrom?: string | null;
  endedMemberId?: Id;
}): MaturedNotice[] {
  const later = p.effectiveFrom
    ? L(' היא תיכנס לתוקף בסוף המחזור.', ' It takes effect at the end of the cycle.', ' يسري مفعوله في نهاية الدورة.')
    : L('', '', '');
  const out: MaturedNotice[] = [
    {
      kind: 'decision',
      intent: 'outcome',
      to: { projectId: p.projectId, except: p.endedMemberId != null ? [p.endedMemberId] : [] },
      title: L(`"${p.decisionName}" אושרה בשתיקה`, `"${p.decisionName}" was approved by silence`, `تمت الموافقة على «${p.decisionName}» بالصمت`),
      body: after(
        SILENT,
        L(`ולכן הגרסה שעל השולחן אושרה.${later.he}`, `so the version on the table stands.${later.en}`, `لذلك أُقرّت النسخة المطروحة.${later.ar}`)
      ),
      url: voteUrl(p.projectId, 'decision', p.decisionId)
    }
  ];
  if (p.endedMemberId != null) {
    out.push({
      kind: 'decision',
      intent: 'personal',
      to: { userIds: [p.endedMemberId] },
      title: L('החברות שלך ברקמה הסתיימה', 'Your membership in the rikma ended', 'انتهت عضويتك في الريكما'),
      body: L(
        `"${p.decisionName}" אושרה בשתיקה, וזו הייתה ההתחייבות האחרונה שלך ברקמה - ולכן החברות בה הסתיימה, כפי שנאמר בהצעה.`,
        `"${p.decisionName}" was approved by silence, and it was your last commitment in the rikma - so your membership ended, as the proposal said it would.`,
        `تمت الموافقة على «${p.decisionName}» بالصمت، وكان آخر التزام لك في الريكما - لذلك انتهت عضويتك كما ذُكر في الاقتراح.`
      ),
      url: '/lev'
    });
  }
  return out;
}

/** The members' silence is theirs; the customer of the deal still has to sign (C-14). */
export function decisionAwaitsCustomer(p: { projectId: Id; decisionName: string; clientIds: Id[] }): MaturedNotice {
  return {
    kind: 'decision',
    intent: 'consent',
    to: { userIds: p.clientIds },
    title: L('גרסה חדשה מחכה לחתימה שלך', 'A new version waits for your signature', 'نسخة جديدة بانتظار توقيعك'),
    body: L(
      `הרקמה לא התנגדה ל"${p.decisionName}" בזמן התגובה, אבל זה משנה חלק בעסקה שלך - ולכן זה ייכנס לתוקף רק אחרי החתימה שלך. אפשר גם לדון או להציע גרסה אחרת.`,
      `The rikma raised no objection to "${p.decisionName}" in time, but it changes a part of your deal - so it takes effect only once you sign. You can also discuss it or propose another version.`,
      `لم تعترض الريكما على «${p.decisionName}» في الوقت المحدد، لكنه يغيّر جزءًا من صفقتك - لذلك لن يسري إلا بعد توقيعك. يمكنك أيضًا النقاش أو اقتراح نسخة أخرى.`
    ),
    url: '/deals'
  };
}

/** A new line of a product is on this member's name only with their explicit yes. */
export function decisionAwaitsOwner(p: { projectId: Id; decisionId: Id; decisionName: string; ownerIds: Id[] }): MaturedNotice {
  return {
    kind: 'decision',
    intent: 'consent',
    to: { userIds: p.ownerIds },
    title: L('השינוי במוצר מחכה לאישור שלך', 'The product change waits for your approval', 'تغيير المنتج ينتظر موافقتك'),
    body: L(
      `הרקמה לא התנגדה ל"${p.decisionName}", אבל הוא מטיל עליך עבודה, ולכן בלי אישור מפורש שלך הוא לא יוחל. אפשר לאשר, או להשאיר את המשימה בלי שתהיה עליך.`,
      `The rikma raised no objection to "${p.decisionName}", but it puts work on you, so it does not apply without your explicit approval. Approve it, or keep the work without it being yours.`,
      `لم تعترض الريكما على «${p.decisionName}»، لكنه يضع عليك عملًا، لذا لا يُطبق دون موافقتك الصريحة. وافق، أو أبقِ العمل دون أن يكون عليك.`
    ),
    url: `/moach/${p.projectId}/votes/decision/${p.decisionId}`
  };
}

/** Everyone else's silence counts; the funder's would be paying by saying nothing. */
export function stipendAwaitsFunder(p: { projectId: Id; decisionName: string; funderId: Id }): MaturedNotice {
  return {
    kind: 'decision',
    intent: 'consent',
    to: { userIds: [p.funderId] },
    title: L('המלגה מחכה לחתימה שלך', 'The stipend waits for your signature', 'المنحة بانتظار توقيعك'),
    body: L(
      `הרקמה לא התנגדה ל"${p.decisionName}" בזמן התגובה, אבל המימון יוצא ממך - ולכן הוא ייכנס לתוקף רק אחרי החתימה שלך. אפשר גם להציע תנאים אחרים.`,
      `The rikma raised no objection to "${p.decisionName}" in time, but the funding comes from you - so it takes effect only once you sign. You can also propose other terms.`,
      `لم تعترض الريكما على «${p.decisionName}» في الوقت المحدد، لكن التمويل منك - لذلك لن يسري إلا بعد توقيعك. يمكنك أيضًا اقتراح شروط أخرى.`
    ),
    url: moach(p.projectId, 'stipend')
  };
}

export function stipendApplied(p: { projectId: Id; decisionName: string }): MaturedNotice {
  return {
    kind: 'decision',
    intent: 'outcome',
    to: { projectId: p.projectId },
    title: L(`"${p.decisionName}" אושרה בשתיקה`, `"${p.decisionName}" was approved by silence`, `تمت الموافقة على «${p.decisionName}» بالصمت`),
    body: after(SILENT, L('ולכן המלגה נכנסה לתוקף.', 'so the stipend takes effect.', 'لذلك أصبحت المنحة سارية.')),
    url: moach(p.projectId, 'stipend')
  };
}

/**
 * A rikma's partnership in another one matured on silence
 * (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md §2.2). It reaches every signer —
 * members of both rikmas, not only the host's.
 */
export function stakeApplied(p: { projectId: Id; decisionId: Id; decisionName: string; signerIds: Id[] }): MaturedNotice {
  return {
    kind: 'decision',
    intent: 'outcome',
    to: { userIds: p.signerIds },
    title: L(`"${p.decisionName}" אושרה בשתיקה`, `"${p.decisionName}" was approved by silence`, `تمت الموافقة على «${p.decisionName}» بالصمت`),
    body: after(SILENT, L('ולכן הרקמה נכנסה כשותפה.', 'so the rikma is now a partner.', 'لذلك أصبحت الريكما شريكة.')),
    url: voteUrl(p.projectId, 'decision', p.decisionId)
  };
}

/** The time ran out and nobody in this rikma said yes: their silence does not make a partner. */
export function stakeAwaitsYes(p: { projectId: Id; decisionId: Id; decisionName: string; rikmaName: string; memberIds: Id[] }): MaturedNotice {
  return {
    kind: 'decision',
    intent: 'consent',
    to: { userIds: p.memberIds },
    title: L(
      `השותפות מחכה ל"כן" מ-${p.rikmaName}`,
      `The partnership waits for a yes from ${p.rikmaName}`,
      `الشراكة بانتظار موافقة من ${p.rikmaName}`
    ),
    body: L(
      `זמן התגובה על "${p.decisionName}" עבר, ושותפות חדשה צריכה לפחות "כן" מפורש אחד מ-${p.rikmaName}. ההצעה נשארת פתוחה: אפשר לאשר או להציע נוסח אחר.`,
      `The response time for "${p.decisionName}" passed, and a new partnership needs an explicit yes from at least one member of ${p.rikmaName}. The proposal stays open: approve it or propose a different version.`,
      `انتهى وقت الاستجابة على «${p.decisionName}»، والشراكة الجديدة تحتاج إلى موافقة صريحة من عضو واحد على الأقل في ${p.rikmaName}. يبقى الاقتراح مفتوحًا: يمكن الموافقة أو اقتراح صيغة أخرى.`
    ),
    url: voteUrl(p.projectId, 'decision', p.decisionId)
  };
}

/** A change to the rikma itself — name, picture, links, values, response time, look… */
export function rikmaDecisionApplied(p: { projectId: Id; decisionId: Id; decisionName?: string | null }): MaturedNotice {
  const name = p.decisionName?.trim();
  return {
    kind: 'decision',
    intent: 'outcome',
    to: { projectId: p.projectId },
    title: name
      ? L(`"${name}" אושרה בשתיקה`, `"${name}" was approved by silence`, `تمت الموافقة على «${name}» بالصمت`)
      : L('הצעה לשינוי ברקמה אושרה בשתיקה', 'A change to the rikma was approved by silence', 'تمت الموافقة على تغيير في الريكما بالصمت'),
    body: after(SILENT, L('ולכן השינוי נכנס לתוקף.', 'so the change takes effect.', 'لذلك أصبح التغيير ساريًا.')),
    url: voteUrl(p.projectId, 'decision', p.decisionId)
  };
}

/** A question a member, a tool or a site brought to the rikma. */
export function questionMatured(p: { projectId: Id; decisionId: Id; decided: DecidedQuestion }): MaturedNotice {
  return {
    kind: 'question',
    intent: 'outcome',
    to: { projectId: p.projectId },
    ...questionDecidedWords(p.decided, 'silence'),
    url: voteUrl(p.projectId, 'decision', p.decisionId)
  };
}

/** A sale claim is bilateral: the reporter and the holder, nobody else. */
export function saleClaimMatured(p: { projectId: Id; holderId: Id; reporterId: Id }): MaturedNotice {
  return {
    kind: 'saleClaim',
    intent: 'personal',
    to: { userIds: [p.holderId, p.reporterId] },
    title: L('דיווח המכירה אושר בשתיקה', 'The sale report was approved by silence', 'تمت الموافقة على تقرير البيع بالصمت'),
    body: L(
      'לא התקבלה תשובה בזמן התגובה של הרקמה, ולכן הגרסה האחרונה של הדיווח אושרה והמכירה נספרת עכשיו ביתרות.',
      "No answer came within the rikma's response time, so the latest version of the report stands and the sale now counts in the balances.",
      'لم يصل ردّ خلال وقت الاستجابة في الريكما، لذلك أُقرّت آخر نسخة من التقرير وأصبح البيع محسوبًا في الأرصدة.'
    ),
    url: moach(p.projectId, 'sales')
  };
}

// ── money / services / resources ───────────────────────────────────────────

export function tosplitMatured(p: { projectId: Id }): MaturedNotice {
  return {
    kind: 'tosplit',
    intent: 'outcome',
    to: { projectId: p.projectId },
    title: L('חלוקת הרווחים אושרה בשתיקה', 'The profit split was approved by silence', 'تمت الموافقة على تقسيم الأرباح بالصمت'),
    body: after(SILENT, L('ולכן החלוקה נכנסה לתוקף.', 'so the split takes effect.', 'لذلك أصبح التقسيم ساريًا.')),
    url: moach(p.projectId, 'split')
  };
}

/**
 * A scheduled (or agreed-date) split ran by itself (PLAN_SPLIT_SCHEDULE §3).
 * Nothing to approve — the rikma agreed on the rule — but every member may owe
 * or be owed a transfer, and the heart now shows it.
 */
export function scheduledSplitRan(p: { projectId: Id; transfers: number }): MaturedNotice {
  return {
    kind: 'tosplit',
    intent: p.transfers > 0 ? 'outcome' : 'ambient',
    to: { projectId: p.projectId },
    title: L('החלוקה האוטומטית בוצעה', 'The scheduled profit split ran', 'تم تنفيذ تقسيم الأرباح المجدول'),
    body:
      p.transfers > 0
        ? L(
            'הרקמה הסכימה מראש מתי מחלקים, ולכן החלוקה נכנסה לתוקף. אם יש העברה שעליך לעשות או לקבל - היא מחכה לאישורך בלב.',
            'The rikma agreed in advance when to split, so the split took effect. If you have a transfer to make or receive, it is waiting for you in your heart.',
            'اتفقت الريكما مسبقًا على موعد التقسيم، لذلك أصبح التقسيم ساريًا. إن كان لديك تحويل لتقوم به أو تستلمه، فهو بانتظارك في القلب.'
          )
        : L(
            'הרקמה הסכימה מראש מתי מחלקים, ולכן החלוקה נכנסה לתוקף. כל אחד כבר מחזיק את חלקו - אין העברות.',
            'The rikma agreed in advance when to split, so the split took effect. Everyone already holds their share - no transfers.',
            'اتفقت الريكما مسبقًا على موعد التقسيم، لذلك أصبح التقسيم ساريًا. كلٌّ يحتفظ بحصته - لا تحويلات.'
          ),
    url: moach(p.projectId, 'split')
  };
}

/** An agreed split whose closing date is still ahead — it waits for that date. */
export function agreedSplitDeferred(p: { projectId: Id; closesAt: string }): MaturedNotice {
  const day = p.closesAt.slice(0, 10);
  return {
    kind: 'tosplit',
    intent: 'outcome',
    to: { projectId: p.projectId },
    title: L('מועד החלוקה סוכם', 'The split date was agreed', 'تم الاتفاق على موعد التقسيم'),
    body: L(
      `הסכומים ייסגרו ב-${day} והחלוקה תתבצע אז מעצמה.`,
      `The amounts close on ${day}, and the split will run by itself then.`,
      `ستُغلق المبالغ في ${day} وسيُنفَّذ التقسيم تلقائيًا حينها.`
    ),
    url: moach(p.projectId, 'split')
  };
}

export function maapSettled(p: { projectId: Id; name: string }): MaturedNotice {
  return {
    kind: 'maap',
    intent: 'outcome',
    to: { projectId: p.projectId },
    title: L(`המחזור של "${p.name}" אושר בשתיקה`, `This cycle of "${p.name}" was approved by silence`, `تمت الموافقة على دورة «${p.name}» بالصمت`),
    body: after(SILENT, L('ולכן ההוצאה של המחזור נרשמה.', "so the cycle's expense is recorded.", 'لذلك سُجّلت نفقة هذه الدورة.')),
    url: moach(p.projectId, 'resources')
  };
}

/**
 * A cycle whose clock ran out without the responsible member's signature (D1,
 * docs/inprogress/TIMEGRAMA_REMINDERS.md R1). Nothing matured — only they know what
 * was spent, so their silence cannot settle it — and without this the cycle
 * just sits open with nobody aware it is waiting on them.
 */
export function maapAwaitsResponsible(p: { projectId: Id; name: string; cycleIndex: number | null; responsibleId: Id }): MaturedNotice {
  const n = p.cycleIndex != null ? ` ${p.cycleIndex}` : '';
  return {
    kind: 'maap',
    intent: 'consent',
    to: { userIds: [p.responsibleId] },
    title: L(`מחזור${n} של "${p.name}" מחכה לדיווח שלך`, `Cycle${n} of "${p.name}" waits for your report`, `الدورة${n} من «${p.name}» بانتظار تقريرك`),
    body: L(
      'זמן התגובה של הרקמה עבר, אבל ההוצאה של המחזור לא נרשמת בשתיקה: רק מי שאחראי על המשאב יודע כמה יצא. אפשר לדווח את הסכום מהכרטיס בלב, או להציע סכום אחר.',
      "The rikma's response time is over, but a cycle's expense is not recorded by silence: only the person responsible for the resource knows what was spent. You can report the amount from its card on the heart page, or propose another one.",
      'انتهى وقت الاستجابة في الريكما، لكن نفقة الدورة لا تُسجَّل بالصمت: وحده المسؤول عن المورد يعرف كم أُنفق. يمكنك الإبلاغ عن المبلغ من بطاقتها في صفحة القلب، أو اقتراح مبلغ آخر.'
    ),
    url: levOf(p.projectId)
  };
}

export function sheirutApproved(p: { projectId: Id; name: string }): MaturedNotice {
  return {
    kind: 'sheirutpend',
    intent: 'outcome',
    to: { projectId: p.projectId },
    title: L(`השירות "${p.name}" אושר בשתיקה`, `The service "${p.name}" was approved by silence`, `تمت الموافقة على الخدمة «${p.name}» بالصمت`),
    body: after(SILENT, L('ולכן השירות נכנס לקטלוג של הרקמה.', "so the service joins the rikma's catalogue.", 'لذلك انضمّت الخدمة إلى كتالوج الريكما.')),
    url: moach(p.projectId, 'services')
  };
}

/** A customer's price quote: she and the rikma both hear the deal is open. */
export function quoteMatured(p: { projectId: Id; productName: string; customerId: Id }): MaturedNotice[] {
  return [
    {
      kind: 'sheirutpend',
      intent: 'personal',
      to: { userIds: [p.customerId] },
      title: L(`הצעת המחיר ל"${p.productName}" אושרה`, `The quote for "${p.productName}" was approved`, `تمت الموافقة على عرض السعر لـ«${p.productName}»`),
      body: L(
        'לא התקבלה תשובה בזמן התגובה, ולכן הגרסה האחרונה של הצעת המחיר אושרה והעסקה נפתחה.',
        'No answer came within the response time, so the latest version of the quote stands and the deal is open.',
        'لم يصل ردّ خلال وقت الاستجابة، لذلك أُقرّت آخر نسخة من عرض السعر وفُتحت الصفقة.'
      ),
      url: '/deals'
    },
    {
      kind: 'sheirutpend',
      intent: 'outcome',
      to: { projectId: p.projectId, except: [p.customerId] },
      title: L(`הצעת המחיר ל"${p.productName}" אושרה`, `The quote for "${p.productName}" was approved`, `تمت الموافقة على عرض السعر لـ«${p.productName}»`),
      body: L(
        'לא התקבלה תשובה בזמן התגובה, ולכן הגרסה האחרונה של הצעת המחיר אושרה והעסקה עם הלקוח נפתחה.',
        'No answer came within the response time, so the latest version of the quote stands and the deal with the customer is open.',
        'لم يصل ردّ خلال وقت الاستجابة، لذلك أُقرّت آخر نسخة من عرض السعر وفُتحت الصفقة مع العميل.'
      ),
      url: moach(p.projectId, 'sales')
    }
  ];
}

/**
 * `unanimous`: every member signed (addVote type `askwant`) rather than one yes
 * plus the rest's silence — the same result, said truthfully.
 */
export function askwantApproved(p: { requesterId: Id; name?: string | null; unanimous?: boolean }): MaturedNotice {
  const n = p.name?.trim();
  return {
    kind: 'askwant',
    intent: 'personal',
    to: { userIds: [p.requesterId] },
    title: n
      ? L(`הבקשה שלך לקבל את "${n}" התקבלה`, `Your request to receive "${n}" was accepted`, `قُبل طلبك للحصول على «${n}»`)
      : L('הבקשה שלך לקבל את השירות התקבלה', 'Your request to receive the service was accepted', 'قُبل طلبك للحصول على الخدمة'),
    body: p.unanimous
      ? L(
          'כל החברים ברקמה אישרו, והבקשה נכנסה לתוקף - נרשמת לשירות.',
          'Every member of the rikma approved, and the request took effect - you are signed up for the service.',
          'وافق جميع أعضاء الريكما، وأصبح الطلب ساريًا - أنت مسجّل في الخدمة.'
        )
      : L(
          'הרקמה אישרה, ובלי התנגדות בזמן התגובה הבקשה נכנסה לתוקף - נרשמת לשירות.',
          'The rikma approved, and with no objection in time the request took effect - you are signed up for the service.',
          'وافقت الريكما، ودون اعتراض في الوقت المحدد أصبح الطلب ساريًا - أنت مسجّل في الخدمة.'
        ),
    url: '/deals'
  };
}

/**
 * A request to receive a service whose clock ran out with no member's yes
 * (D2, docs/inprogress/TIMEGRAMA_REMINDERS.md R3). Nothing matured and nothing was
 * refused — the rikma just did not answer in time — so the door stays open:
 * the link is the requester's own page for the request, with "ask again".
 */
export function askwantLapsed(p: { requesterId: Id; askwantId: Id; name?: string | null; projectName?: string | null }): MaturedNotice {
  const n = p.name?.trim();
  const r = p.projectName?.trim();
  return {
    kind: 'askwant',
    intent: 'personal',
    to: { userIds: [p.requesterId] },
    title: n
      ? L(`הרקמה לא הספיקה לענות על הבקשה שלך לקבל את "${n}"`, `The rikma did not get to your request to receive "${n}"`, `لم تتمكّن الريكما من الرد على طلبك للحصول على «${n}»`)
      : L('הרקמה לא הספיקה לענות על הבקשה שלך', 'The rikma did not get to your request', 'لم تتمكّن الريكما من الرد على طلبك'),
    body: L(
      `${r ? `אף אחד ב"${r}"` : 'אף אחד ברקמה'} לא אישר את הבקשה בזמן התגובה, ולכן היא לא נכנסה לתוקף. זו לא דחייה: אפשר לבקש שוב, והבקשה חוזרת לחברי הרקמה עם זמן תגובה חדש.`,
      `${r ? `Nobody in "${r}"` : 'Nobody in the rikma'} approved the request within the response time, so it has not taken effect. This is not a refusal: you can ask again, and the request goes back to the members with a new response time.`,
      `${r ? `لم يوافق أحد في «${r}»` : 'لم يوافق أحد في الريكما'} على الطلب خلال وقت الاستجابة، لذلك لم يصبح ساريًا. هذا ليس رفضًا: يمكنك الطلب مرة أخرى، فيعود الطلب إلى أعضاء الريكما مع وقت استجابة جديد.`
    ),
    url: p.askwantId != null ? `/askwant/${p.askwantId}` : '/lev'
  };
}

export function stipendPaymentConfirmed(p: {
  projectId: Id;
  projectName: string;
  amount: number;
  /** The rikma's currency — the amount is stored in it. Absent ⇒ ILS, as before. */
  currency?: CurrencyCode;
  moved: boolean;
  recipientId: Id;
  funderId: Id;
}): MaturedNotice[] {
  const money = moneyTextFor(p.currency ?? 'ILS');
  const amt = { he: money(p.amount, 'he'), en: money(p.amount, 'en'), ar: money(p.amount, 'ar') };
  const tail = p.moved
    ? L(' האחוזים עודכנו בהתאם.', ' The shares moved accordingly.', ' وتحدّثت الحصص وفقًا لذلك.')
    : L('', '', '');
  const url = moach(p.projectId, 'stipend');
  return [
    {
      kind: 'stipend_payment',
      intent: 'personal',
      to: { userIds: [p.recipientId] },
      title: L('המלגה אושרה מעצמה', 'Your stipend was confirmed automatically', 'تم تأكيد منحتك تلقائيًا'),
      body: L(
        `לא הגיבו בזמן התגובה של ${p.projectName}, ולכן ${amt.he} נרשמו כהתקבלו.${tail.he} אם לא הגיע כסף - אפשר לומר את זה בקלף המלגה ולפתוח את המחזור מחדש.`,
        `Nobody answered within ${p.projectName}'s response time, so ${amt.en} is recorded as received.${tail.en} If no money actually arrived, say so on the stipend card and the cycle reopens.`,
        `لم يردّ أحد خلال وقت الاستجابة في ${p.projectName}، لذلك سُجّل المبلغ ${amt.ar} كمستلَم.${tail.ar} إن لم يصل المال فعلًا، قل ذلك في بطاقة المنحة لتُفتح الدورة من جديد.`
      ),
      url
    },
    {
      kind: 'stipend_payment',
      intent: 'personal',
      to: { userIds: [p.funderId] },
      title: L('המלגה נרשמה כהתקבלה', 'Your stipend is recorded as received', 'سُجّلت المنحة كمستلَمة'),
      body: L(
        `לא התקבלה תגובה בזמן, ולכן ${amt.he} ב${p.projectName} נסגרו כהתקבלו.${tail.he}`,
        `No answer came in time, so ${amt.en} in ${p.projectName} closed as received.${tail.en}`,
        `لم يصل ردّ في الوقت المحدد، لذلك أُغلق المبلغ ${amt.ar} في ${p.projectName} كمستلَم.${tail.ar}`
      ),
      url
    }
  ];
}

// ── lifecycle ──────────────────────────────────────────────────────────────

/**
 * A mission nobody touched for its dormancy period: a release proposal opened.
 * It waits on everyone — the assignee most of all, whose silence releases it.
 */
export function dormancyOpened(p: { projectId: Id; decisionId: Id; name: string; ownerId: Id }): MaturedNotice[] {
  const url = voteUrl(p.projectId, 'decision', p.decisionId);
  return [
    {
      kind: 'mesimabetahalich',
      intent: 'consent',
      to: { userIds: [p.ownerId] },
      title: L(`המשימה "${p.name}" עומדת להשתחרר`, `The mission "${p.name}" is about to be released`, `المهمة «${p.name}» على وشك أن تُحرَّر`),
      body: L(
        'לא נרשמה במשימה פעילות כבר זמן רב, ולכן נפתחה הצעה להחזיר אותה לרקמה. אם היא עדיין אצלך, אפשר להציע להשאיר אותה; בלי תגובה בזמן התגובה של הרקמה, היא תשתחרר.',
        "No activity was logged on the mission for a long time, so a proposal opened to return it to the rikma. If it is still yours, you can propose to keep it; with no answer within the rikma's response time, it is released.",
        'لم يُسجَّل أي نشاط في المهمة منذ مدة طويلة، لذلك فُتح اقتراح بإعادتها إلى الريكما. إن كانت لا تزال لديك يمكنك اقتراح إبقائها؛ وإن لم تردّ خلال وقت الاستجابة ستُحرَّر.'
      ),
      url
    },
    {
      kind: 'mesimabetahalich',
      intent: 'consent',
      to: { projectId: p.projectId, except: [p.ownerId] },
      title: L(`הצעה לשחרר את "${p.name}"`, `A proposal to release "${p.name}"`, `اقتراح بتحرير «${p.name}»`),
      body: L(
        'לא נרשמה במשימה פעילות כבר זמן רב, ולכן נפתחה הצעה להחזיר אותה לרקמה. בלי התנגדות בזמן התגובה, היא תשתחרר.',
        'No activity was logged on the mission for a long time, so a proposal opened to return it to the rikma. With no objection within the response time, it is released.',
        'لم يُسجَّل أي نشاط في المهمة منذ مدة طويلة، لذلك فُتح اقتراح بإعادتها إلى الريكما. دون اعتراض خلال وقت الاستجابة ستُحرَّر.'
      ),
      url
    }
  ];
}

/** An archive the rikma agreed to "at the end of the cycle" — today is that day. */
export function archiveTookEffect(p: { projectId: Id; name: string; kind: 'mashabetahalich' | 'matanot' }): MaturedNotice {
  return {
    kind: p.kind,
    intent: 'outcome',
    to: { projectId: p.projectId },
    title: L(`"${p.name}" הוסר מהרקמה כמתוכנן`, `"${p.name}" was removed from the rikma as planned`, `أُزيل «${p.name}» من الريكما كما هو مخطط`),
    body: L(
      'ההסרה אושרה קודם לכן, ונכנסה לתוקף היום, בסוף המחזור.',
      'The removal was approved earlier and took effect today, at the end of the cycle.',
      'تمت الموافقة على الإزالة سابقًا، وأصبحت سارية اليوم في نهاية الدورة.'
    ),
    url: moach(p.projectId, p.kind === 'matanot' ? 'sales' : 'resources')
  };
}

export function rosterClosed(p: { projectId: Id }): MaturedNotice {
  return {
    kind: 'roster_period',
    intent: 'outcome',
    to: { projectId: p.projectId },
    title: L('סידור המשמרות נקבע', 'The shift roster is set', 'تم تثبيت جدول المناوبات'),
    body: L(
      'זמן התגובה על הטיוטה הסתיים, ולכן הסידור נסגר כפי שהוא.',
      'The response time on the draft is over, so the roster is closed as it stands.',
      'انتهى وقت الاستجابة على المسودة، لذلك أُغلق الجدول كما هو.'
    ),
    url: moach(p.projectId, 'shifts')
  };
}

// ── order automation (PLAN_SHOP_OPERATIONS A2/A3) ───────────────────────────

const fulfilTab = (pid: Id) => moach(pid, 'sales/manage/fulfillment');

/**
 * A `fulfillmentRule` round ran out with nobody answering: the rule is live
 * for everyone it asked. They are told — it is their silence that did it — and
 * so is its author.
 */
export function fulfillmentRuleMatured(p: { projectId: Id; name: string; agreedIds: Id[]; proposerId: Id; live: boolean }): MaturedNotice[] {
  const out: MaturedNotice[] = [];
  if (p.agreedIds.length) {
    out.push({
      kind: 'decision',
      intent: 'personal',
      to: { userIds: p.agreedIds },
      title: L(`הכלל "${p.name}" נכנס לתוקף`, `The rule "${p.name}" is in effect`, `القاعدة «${p.name}» سارية`),
      body: L(
        'לא הייתה תגובה בזמן התגובה של הרקמה, ולכן ההסכמה נרשמה. מעכשיו הזמנות מתאימות יפתחו מטלות - אפשר לעצור או לשנות את הכלל בכל רגע.',
        "There was no answer within the rikma's response time, so it counts as consent. Matching orders now open tasks - you can pause or change the rule at any time.",
        'لم يصل رد خلال وقت الاستجابة في الريكما، لذلك اعتُبر ذلك موافقة. الطلبات المطابقة ستفتح مهام من الآن - يمكن إيقاف القاعدة أو تغييرها في أي وقت.'
      ),
      url: fulfilTab(p.projectId)
    });
  }
  if (p.proposerId != null && !p.agreedIds.map(String).includes(String(p.proposerId))) {
    out.push({
      kind: 'decision',
      intent: 'outcome',
      to: { userIds: [p.proposerId] },
      title: p.live
        ? L(`הכלל "${p.name}" פעיל`, `The rule "${p.name}" is live`, `القاعدة «${p.name}» فعّالة`)
        : L(`הכלל "${p.name}" עדיין מחכה`, `The rule "${p.name}" is still waiting`, `القاعدة «${p.name}» ما زالت تنتظر`),
      body: p.live
        ? L('כל מי שהכלל נוחת עליו הסכים, בתשובה או בשתיקה.', 'Everyone it lands on agreed - by answering or by silence.', 'وافق كل من تقع عليه القاعدة - بالرد أو بالصمت.')
        : L(
            'מי שנכנס לתפקיד אחרי שההצעה נפתחה צריך להסכים בעצמו - שתיקה שלו אינה הסכמה.',
            'Whoever took the role after the proposal opened has to agree themself - their silence is not consent.',
            'من تولّى الدور بعد فتح الاقتراح عليه أن يوافق بنفسه - صمته ليس موافقة.'
          ),
      url: fulfilTab(p.projectId)
    });
  }
  return out;
}

/** An automatic act is close to its due time and still open (the reminder clock). */
export function fulfillmentActDue(p: { projectId: Id; name: string; userIds: Id[]; overdue: boolean }): MaturedNotice {
  return {
    kind: 'act',
    intent: 'personal',
    to: { userIds: p.userIds },
    title: p.overdue
      ? L(`⏰ "${p.name}" באיחור`, `⏰ "${p.name}" is overdue`, `⏰ «${p.name}» متأخرة`)
      : L(`⏰ "${p.name}" מתקרבת למועד`, `⏰ "${p.name}" is due soon`, `⏰ «${p.name}» يقترب موعدها`),
    body: L(
      'המטלה עדיין פתוחה. אם זה לא מסתדר - אפשר להעביר אותה למישהו אחר מכרטיס המטלה.',
      'The task is still open. If it does not work out, you can pass it to someone else from its card.',
      'المهمة ما زالت مفتوحة. إن لم يناسبك ذلك يمكنك تمريرها لشخص آخر من بطاقتها.'
    ),
    url: levOf(p.projectId)
  };
}

/** A supply portion (`receiveStock`) settled on silence (A3). */
export function stockReceiptSettled(p: { projectId: Id; name: string; quantity: number }): MaturedNotice {
  return {
    kind: 'maap',
    intent: 'outcome',
    to: { projectId: p.projectId },
    title: L(`נקלטו ${p.quantity} ל"${p.name}"`, `${p.quantity} received into "${p.name}"`, `تم استلام ${p.quantity} إلى «${p.name}»`),
    body: after(SILENT, L('ולכן הכמות נוספה למלאי והשווי נרשם לנותן.', 'so the quantity is on the shelf and its value is recorded for the giver.', 'لذلك أُضيفت الكمية إلى المخزون وسُجّلت قيمتها للمانح.')),
    url: moach(p.projectId, 'sales/manage/stock')
  };
}

// ── hours above a deal part's ceiling (docs/inprogress/PLAN_DEAL_PRICING_TRACKS.md §3.2) ──

/**
 * The rikma approved hours on a part of a customer's deal, and some of them go above the
 * price she agreed for it. Those hours wait for her: she is asked to sign a raise of the
 * part, or to propose other terms. Her silence is not her yes — `consent`.
 */
export function overrunAwaitsCustomer(p: {
  sheirutId: Id;
  missionName: string;
  hours: number;
  amount: number;
  clientIds: Id[];
}): MaturedNotice {
  const h = Math.round(p.hours * 100) / 100;
  return {
    kind: 'decision',
    intent: 'consent',
    to: { userIds: p.clientIds },
    title: L('שעות מעבר למחיר שסוכם מחכות לך', 'Hours above the agreed price wait for you', 'ساعات تتجاوز السعر المتفق عليه بانتظارك'),
    body: L(
      `ב"${p.missionName}" הרקמה אישרה ${h} שעות (${p.amount}) מעבר למחיר שסוכם על החלק הזה. הן לא ייכנסו לחשבון שלך בלי החתימה שלך. אפשר לאשר, להציע שעות או תעריף אחרים, או לדבר על זה בעמוד העסקה.`,
      `On "${p.missionName}" the rikma approved ${h} hours (${p.amount}) above the price agreed for this part. They are not added to your bill without your signature. Approve, propose other hours or another rate, or talk it over on the deal page.`,
      `في «${p.missionName}» وافقت الريكما على ${h} ساعات (${p.amount}) فوق السعر المتفق عليه لهذا الجزء. لن تُضاف إلى حسابك بدون توقيعك. وافق، أو اقترح ساعات أو سعرًا آخر، أو ناقش ذلك في صفحة الصفقة.`
    ),
    url: p.sheirutId != null ? `/deals/${p.sheirutId}` : '/deals'
  };
}

/** The provider whose hours are held: they are not lost, they wait for the customer. */
export function overrunHeldForProvider(p: {
  projectId: Id;
  sheirutId: Id;
  missionName: string;
  hours: number;
  providerId: Id;
}): MaturedNotice {
  const h = Math.round(p.hours * 100) / 100;
  return {
    kind: 'decision',
    intent: 'personal',
    to: { userIds: [p.providerId] },
    title: L('חלק מהשעות מחכה ללקוחה', 'Some of your hours wait for the customer', 'جزء من ساعاتك بانتظار العميلة'),
    body: L(
      `${h} שעות ב"${p.missionName}" עוברות את המחיר שסוכם עם הלקוחה. הן לא אבדו: נפתחה בקשה להגדלת החלק, והן ייכנסו לחשבון כשהלקוחה תחתום עליה, או לפי מה שתסכימו ביניכם.`,
      `${h} hours on "${p.missionName}" go above the price agreed with the customer. They are not lost: a request to raise the part is open, and they count once the customer signs it, or as you agree between you.`,
      `${h} ساعات في «${p.missionName}» تتجاوز السعر المتفق عليه مع العميلة. لم تضع: فُتح طلب لزيادة الجزء، وتُحتسب عندما توقّع العميلة عليه، أو حسب ما تتفقان عليه.`
    ),
    url: p.sheirutId != null ? `/deals/${p.sheirutId}` : moach(p.projectId)
  };
}

// ── a fixed-price deal received by silence (PLAN_DEAL_PRICING_TRACKS P6) ────

export function dealReceiptMatured(p: { sheirutId: Id; projectId: Id; customerIds: Id[]; memberIds: Id[] }): MaturedNotice[] {
  const url = p.sheirutId != null ? `/deals/${p.sheirutId}` : '/deals';
  return [
    {
      kind: 'decision',
      intent: 'personal',
      to: { userIds: p.customerIds },
      title: L('הקבלה של העסקה אושרה', 'The deal’s receipt was approved', 'اعتُمد استلام الصفقة'),
      body: L(
        'לא הייתה תשובה על המסירה בזמן התגובה של הרקמה, ולכן הקבלה נרשמה. אם משהו עדיין חסר, אפשר לכתוב על זה בשיחה של העסקה.',
        "There was no answer to the delivery within the rikma's response time, so the receipt was recorded. If something is still missing, write about it in the deal's chat.",
        'لم يصل رد على التسليم خلال وقت الاستجابة في الريكما، لذلك سُجّل الاستلام. إن كان شيء ما زال ناقصًا، يمكن الكتابة عنه في محادثة الصفقة.'
      ),
      url
    },
    {
      kind: 'decision',
      intent: 'outcome',
      to: { userIds: p.memberIds },
      title: L('העסקה התקבלה', 'The deal was received', 'استُلمت الصفقة'),
      body: L(
        'לא הייתה תשובה על המסירה בזמן התגובה של הרקמה, ולכן הקבלה נרשמה.',
        "There was no answer to the delivery within the rikma's response time, so the receipt was recorded.",
        'لم يصل رد على التسليم خلال وقت الاستجابة في الريكما، لذلك سُجّل الاستلام.'
      ),
      url
    }
  ];
}

// ── act validation (PLAN_AGENT_WORK AW1) ─────────────────────────────────────

/** A done report its validator did not answer within restime: the task is validated. */
export function actValidatedBySilence(p: {
  projectId: Id;
  actId: Id;
  name: string;
  doerIds: Id[];
  validatorId: Id;
}): MaturedNotice[] {
  const url = p.projectId != null && p.actId != null ? `/moach/${p.projectId}/acts/${p.actId}` : moach(p.projectId, 'acts');
  return [
    {
      kind: 'act',
      intent: 'personal',
      to: { userIds: p.doerIds },
      title: L(`המטלה "${p.name}" אומתה בשתיקה`, `The task "${p.name}" was validated by silence`, `تم التحقق من المهمة «${p.name}» بالصمت`),
      body: L(
        'לא הייתה תשובה על הדיווח שהמטלה בוצעה בזמן התגובה של הרקמה, ולכן היא נסגרה כמאומתת.',
        "There was no answer to the done report within the rikma's response time, so the task is closed as validated.",
        'لم يصل رد على تقرير الإنجاز خلال وقت الاستجابة في الريكما، لذلك أُغلقت المهمة كمُتحقَّق منها.'
      ),
      url
    },
    {
      kind: 'act',
      intent: 'personal',
      to: { userIds: [p.validatorId] },
      title: L(`המטלה "${p.name}" אומתה בשתיקה`, `The task "${p.name}" was validated by silence`, `تم التحقق من المهمة «${p.name}» بالصمت`),
      body: L(
        'לא הייתה תשובה שלך על הדיווח בזמן התגובה של הרקמה, ולכן המטלה נסגרה כמאומתת. אם משהו עדיין לא עובד, אפשר לפתוח מטלה חדשה ולקשר אליה.',
        "You did not answer the done report within the rikma's response time, so the task is closed as validated. If something still does not work, open a new task and link to it.",
        'لم يصل ردّك على التقرير خلال وقت الاستجابة في الريكما، لذلك أُغلقت المهمة كمُتحقَّق منها. إن كان شيء ما زال لا يعمل، يمكن فتح مهمة جديدة والإشارة إليها.'
      ),
      url
    }
  ];
}

// ── a forgotten timer ($lib/timers/forgotten) ────────────────────────────────

/** The time editor of one mission, over the member's timers. */
const editTimeUrl = (missionId: Id) => `/timers?editTime=${missionId}`;

/** Hours for a sentence: a late check can find 8.07 of them. */
const wholeHours = (h: number) => Math.round(h);

/** A timer has been running for hours: "still working?", before it stops by itself. */
export function timerStillRunning(p: { ownerId: Id; missionId: Id; name: string; hours: number }): MaturedNotice {
  const h = wholeHours(p.hours);
  return {
    kind: 'timer',
    intent: 'personal',
    to: { userIds: [p.ownerId] },
    title: L(`⏰ הטיימר על "${p.name}" רץ כבר ${h} שעות`, `⏰ The timer on "${p.name}" has been running for ${h} hours`, `⏰ المؤقت على «${p.name}» يعمل منذ ${h} ساعات`),
    body: L(
      `עדיין בעבודה? אפשר לענות כאן, והוא ימשיך. בלי תשובה הוא ייעצר מעצמו בעוד ${GRACE_H} שעות. אם העבודה כבר הסתיימה, אפשר לתקן כאן את שעת הסיום.`,
      `Still working? Answer here and it keeps going. With no answer it stops by itself in ${GRACE_H} hours. If you already finished, you can correct the end time here.`,
      `هل ما زلت تعمل؟ أجب هنا وسيستمر المؤقت. بدون رد سيتوقف المؤقت تلقائيًا بعد ${GRACE_H} ساعات. إن انتهى العمل، يمكن تصحيح وقت الانتهاء هنا.`
    ),
    url: editTimeUrl(p.missionId)
  };
}

/** Nobody answered, so the timer was stopped. Its hours are still the member's to correct. */
export function timerAutoStopped(p: { ownerId: Id; missionId: Id; name: string; hours: number }): MaturedNotice {
  const h = wholeHours(p.hours);
  return {
    kind: 'timer',
    intent: 'personal',
    to: { userIds: [p.ownerId] },
    title: L(`הטיימר על "${p.name}" נעצר אוטומטית`, `The timer on "${p.name}" was stopped automatically`, `توقف المؤقت على «${p.name}» تلقائيًا`),
    body: L(
      `נרשמו ${h} שעות ברצף. השעות עוד לא נשלחו לרקמה: אם העבודה הסתיימה קודם, כדאי לתקן את שעת הסיום לפני ששומרים.`,
      `It recorded ${h} hours in a row. They have not been sent to the rikma yet: if you finished earlier, correct the end time before you save.`,
      `سُجّلت ${h} ساعات متواصلة. لم تُرسل الساعات إلى الريكما بعد: إن انتهى العمل قبل ذلك، صحّح وقت الانتهاء قبل الحفظ.`
    ),
    url: editTimeUrl(p.missionId)
  };
}
