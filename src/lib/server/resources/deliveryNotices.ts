/**
 * What people are told about a one-off resource on its way. The same words whether a
 * member's yes settled it or silence did; who is told is the caller's.
 */
import type { ActionContext, LanguageStrings } from '$lib/server/actions/types';
import type { NotificationIntent } from '$lib/server/notifications/intent';
import { levFocusHref, noticeSubject } from '$lib/notices/links';
import type { MaturedNotice, MaturedNotifier } from '$lib/server/notifications/matured';
import { rikmaMoneyText, type MoneyText } from '$lib/server/money/notifyMoney';
import { matchOpenMashaabimToUsers } from '$lib/server/matching/engine';
import type { Exec } from '$lib/server/archive/gql.js';
import type { DealLine } from '$lib/server/deal/undeliveredLine';
import type { Deps, LoadedDelivery, Run, Settled } from './delivery';

const L = (he: string, en: string, ar: string): LanguageStrings => ({ he, en, ar });

export interface DeliveryNotice {
  intent: NotificationIntent;
  to: string[];
  title: LanguageStrings;
  body: LanguageStrings;
  url: string;
}

/** The card is answered on the heart; the rikma has no vote page for it. */
const cardUrl = (d: LoadedDelivery) => levFocusHref('wegets', d.projectId);
const others = (d: LoadedDelivery, me: string) => [...new Set([...d.signers, ...(d.giverId ? [d.giverId] : [])])].filter((id) => id !== me);

/** A version was put on the table: everyone else is asked. */
export function versionNotice(d: LoadedDelivery, me: string, by: 'giver' | 'member', first: boolean): DeliveryNotice {
  const who = d.names[me] ?? '';
  const { note } = d.delivery;
  const said = note ? ` "${note}"` : '';
  const head =
    first && by === 'giver'
      ? L(`דיווח על מסירה: "${d.name}". הגיע?`, `Reported as brought: "${d.name}". Did it arrive?`, `أُبلغ عن تسليم «${d.name}». هل وصل؟`)
      : first
        ? L(`הצעה לחפש מישהו אחר שיביא את "${d.name}"`, `A proposal to find someone else to bring "${d.name}"`, `اقتراح للبحث عن شخص آخر يحضر «${d.name}»`)
        : L(`גרסה אחרת של מה שהגיע: "${d.name}"`, `Another version of what arrived: "${d.name}"`, `نسخة أخرى لما وصل: «${d.name}»`);
  return {
    intent: 'consent',
    to: others(d, me),
    title: head,
    body: L(
      `מאת ${who}, ברקמה "${d.projectName}".${said} אפשר לאשר, לומר מה הגיע אחרת, או לברר בצ'אט. בלי תגובה בזמן התגובה של הרקמה, הגרסה הזאת מתקבלת.`,
      `From ${who}, in "${d.projectName}".${said} You can approve it, say what arrived differently, or ask in the chat. With no answer within the rikma's response time, this version stands.`,
      `من ${who}، في «${d.projectName}».${said} يمكنك الموافقة، أو ذكر ما وصل بشكل مختلف، أو الاستفسار في المحادثة. إن لم يصل رد خلال وقت الاستجابة في الريكما، تُعتمد هذه النسخة.`
    ),
    url: cardUrl(d)
  };
}

export function settledNotice(d: LoadedDelivery, o: Settled, silence: boolean): DeliveryNotice {
  const to = others(d, '');
  const how = silence
    ? L('בזמן התגובה של הרקמה לא הוצעה גרסה אחרת.', "No other version was proposed within the rikma's response time.", 'لم تُقترح نسخة أخرى خلال وقت الاستجابة في الريكما.')
    : L('הגרסה הזאת אושרה על ידי כולם.', 'Everyone approved this version.', 'وافق الجميع على هذه النسخة.');
  const tail =
    o.then === 'next'
      ? L(' מה שהגיע נרשם, ולשאר נפתח כרטיס משלו.', ' What arrived was recorded, and the rest has a card of its own.', ' سُجّل ما وصل، وللباقي بطاقة خاصة به.')
      : o.then === 'back'
        ? L(' המשאב עוד לא הגיע, והכרטיס חזר לחכות למסירה.', ' It has not arrived yet, and the card waits again for it to be brought.', ' لم يصل المورد بعد، والبطاقة تنتظر التسليم من جديد.')
        : o.then === 'reopen'
          ? L(' מה שחסר פתוח עכשיו לכל מי שיכול להביא.', ' What is missing is now open to anyone who can bring it.', ' ما ينقص مفتوح الآن لكل من يستطيع إحضاره.')
          : o.file > 0
            ? L(' מה שהגיע נרשם.', ' What arrived was recorded.', ' سُجّل ما وصل.')
            : L(' לא נרשם דבר, והכרטיס נסגר.', ' Nothing was recorded, and the card is closed.', ' لم يُسجَّل شيء، وأُغلقت البطاقة.');
  const ended = o.membershipEnded
    ? L(` זו הייתה ההתחייבות היחידה של ${d.names[d.giverId ?? ''] ?? ''} ברקמה, ולכן גם החברות בה הסתיימה.`, ` It was the only commitment ${d.names[d.giverId ?? ''] ?? ''} had in the rikma, so the membership ended with it.`, ` كان هذا الالتزام الوحيد لـ${d.names[d.giverId ?? ''] ?? ''} في الريكما، فانتهت العضوية معه.`)
    : L('', '', '');
  const title =
    o.file > 0
      ? L(`"${d.name}": המסירה סוכמה`, `"${d.name}": the delivery is settled`, `«${d.name}»: حُسم التسليم`)
      : L(`"${d.name}" לא הגיע`, `"${d.name}" did not arrive`, `«${d.name}» لم يصل`);
  return {
    intent: o.then === 'back' ? 'consent' : 'outcome',
    to: o.then === 'back' && d.giverId ? [d.giverId] : to,
    title,
    body: { he: how.he + tail.he + ended.he, en: how.en + tail.en + ended.en, ar: `${how.ar}${tail.ar}${ended.ar}` },
    url: o.then === 'back' ? cardUrl(d) : `/moach/${d.projectId}/${o.then === 'reopen' ? 'open' : 'resources'}`
  };
}

export function withdrawnNotice(d: LoadedDelivery, me: string, note: string, ended: boolean): DeliveryNotice {
  const who = d.names[me] ?? '';
  const said = note ? ` "${note}"` : '';
  return {
    intent: 'outcome',
    to: others(d, me),
    title: L(`"${d.name}" לא יגיע מ${who}`, `${who} cannot bring "${d.name}"`, `لن يصل «${d.name}» من ${who}`),
    body: L(
      `ברקמה "${d.projectName}".${said} המשאב פתוח שוב לכל מי שיכול להביא אותו, וכל הצעה תגיע אליכם להצבעה.${ended ? ` זו הייתה ההתחייבות היחידה של ${who} ברקמה, ולכן גם החברות בה הסתיימה.` : ''}`,
      `In "${d.projectName}".${said} The resource is open again to anyone who can bring it, and every offer comes to you for a vote.${ended ? ` It was the only commitment ${who} had in the rikma, so the membership ended with it.` : ''}`,
      `في «${d.projectName}».${said} المورد مفتوح من جديد لكل من يستطيع إحضاره، وكل عرض يصل إليكم للتصويت.${ended ? ` كان هذا الالتزام الوحيد لـ${who} في الريكما، فانتهت العضوية معه.` : ''}`
    ),
    url: `/moach/${d.projectId}/open`
  };
}

/** To the customer of a deal that now costs less. */
export function dealChangedNotices(line: DealLine, d: LoadedDelivery, money: MoneyText): DeliveryNotice[] {
  return line.reduced
    .filter((r) => r.clientIds.length > 0)
    .map((r) => ({
      intent: 'personal' as const,
      to: r.clientIds,
      title: L(`חלק מהעסקה שלך לא הגיע: "${d.name}"`, `A part of your deal did not arrive: "${d.name}"`, `جزء من صفقتك لم يصل: «${d.name}»`),
      body: L(
        `המחיר ירד ב-${money(r.by, 'he')}, כי משלמים רק על מה שהגיע. אם יימצא מי שיביא את החסר, זה יחכה לאישור שלך.`,
        `The price went down by ${money(r.by, 'en')}, since you pay only for what arrived. If someone is found to bring what is missing, it will wait for your approval.`,
        `انخفض السعر بمقدار ${money(r.by, 'ar')}، لأنك تدفع فقط مقابل ما وصل. إن وُجد من يحضر الناقص فسينتظر موافقتك.`
      ),
      url: `/deals/${r.sheirutId}`
    }));
}

/** Never throws: what was decided is decided, whoever could not be told. */
export async function tellDelivery(notifier: MaturedNotifier | null | undefined, context: ActionContext, d: LoadedDelivery, notice: DeliveryNotice) {
  if (!notifier || notice.to.length === 0) return;
  try {
    await notifier.notify(
      {
        recipients: { type: 'specificUsers', config: { userIdsParam: 'recipients' } },
        templates: { title: notice.title, body: notice.body },
        intent: notice.intent,
        ...(notice.intent === 'consent' ? { subject: () => noticeSubject('maap', d.maapId, d.projectId) } : {}),
        metadata: { type: 'maapDelivery', url: notice.url, priority: notice.intent === 'consent' ? 'high' : 'normal' }
      },
      { recipients: notice.to, projectId: d.projectId },
      { projectId: d.projectId, askId: d.maapId },
      context
    );
  } catch (e) {
    console.warn('[delivery] a notice failed (non-fatal):', e);
  }
}

/** The dependencies of the delivery writes, for an action or (with no user) for the clock. */
export function deliveryDeps(a: {
  strapi: { execute: (...args: any[]) => Promise<any> };
  exec: Exec;
  notifier?: MaturedNotifier | null;
  context: ActionContext;
}): Deps {
  const { context, strapi } = a;
  const jwt = (context.jwt as string) || undefined;
  const run: Run = (qid, vars) => strapi.execute(qid, vars, jwt, context.fetch);
  return {
    run,
    exec: a.exec,
    matchNeed: (omId) =>
      matchOpenMashaabimToUsers(omId, 'resourceCreated', { strapi: strapi as any, fetch: context.fetch, lang: context.lang }),
    onDealChanged: async (line, d) => {
      const money = await rikmaMoneyText(d.projectId, jwt ?? '', context.fetch as typeof fetch);
      for (const n of dealChangedNotices(line, d, money)) await tellDelivery(a.notifier, context, d, n);
    }
  };
}

/** The settled notice in the shape the clocks send (`tellMatured`). */
export const asMatured = (n: DeliveryNotice): MaturedNotice => ({
  kind: 'maap',
  intent: n.intent,
  to: { userIds: n.to },
  title: n.title,
  body: n.body,
  url: n.url
});
