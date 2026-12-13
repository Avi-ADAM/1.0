/**
 * "Your application got its first yes" — the notice a candidate gets the
 * moment a rikma member backs their candidacy and the silence clock starts.
 *
 * Until now the candidate heard only at the end: accepted when the clock ran
 * out (`askAccepted`), or when every member signed. Someone who has just
 * signed up and applied waits days in silence, although the decisive moment —
 * a member saying yes, after which only an objection can stop it — often
 * comes within minutes. This tells them then, while it is still warm.
 *
 * Sent only when it is true: the round has a member's yes, nobody objected,
 * the candidate's own yes and any paying customer's are in, so the rikma's
 * silence alone will approve it (`gate.approvable`, the same test the
 * timegrama runs when the clock expires). Never to an assigned offer's
 * assignee — their silence is not consent, they get `pendmOfferedToAssignee`.
 *
 * Pure. Hebrew does not guess anyone's gender.
 */

import type { LanguageStrings } from '$lib/server/actions/types';
import type { MaturedNotice } from './matured';

type Id = string | number | null | undefined;

/** What the candidate applied for: a mission, a resource, a product, a service. */
export type FirstYesKind = 'ask' | 'askm' | 'product' | 'askwant';

export interface FirstYesInput {
  kind: FirstYesKind;
  /** The candidate / customer — the one person told. */
  candidateId: Id;
  /** The mission / resource / product / service name. */
  name?: string | null;
  projectName?: string | null;
  /** When silence approves it (ISO). Absent ⇒ "within the rikma's response time". */
  deadline?: string | null;
  /** Where the candidate sees it. */
  url: string;
}

const SITE_TZ = 'Asia/Jerusalem';
const INTL: Record<'he' | 'en' | 'ar', string> = { he: 'he-IL', en: 'en-GB', ar: 'ar' };

/** "Thursday 14 December, 18:00" in the site's timezone, in one language. */
export function formatDeadline(iso: string | null | undefined, lang: 'he' | 'en' | 'ar'): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  try {
    return new Intl.DateTimeFormat(INTL[lang], {
      timeZone: SITE_TZ,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit'
    }).format(d);
  } catch {
    return null;
  }
}

const WHAT: Record<FirstYesKind, LanguageStrings> = {
  ask: { he: 'המועמדות שלך למשימה', en: 'Your candidacy for the mission', ar: 'ترشّحك للمهمة' },
  askm: { he: 'ההצעה שלך להביא את המשאב', en: 'Your offer to bring the resource', ar: 'عرضك لتوفير المورد' },
  product: { he: 'בקשת הרכישה שלך של', en: 'Your request to buy', ar: 'طلب الشراء الخاص بك لـ' },
  askwant: { he: 'הבקשה שלך לקבל את השירות', en: 'Your request to receive the service', ar: 'طلبك للحصول على الخدمة' }
};

const quoted = (s: string | null | undefined) => {
  const n = s?.trim();
  return n ? `"${n}"` : '';
};

export function candidacyFirstYes(p: FirstYesInput): MaturedNotice {
  const name = quoted(p.name);
  const rikma = p.projectName?.trim();
  const at = (lang: 'he' | 'en' | 'ar') => formatDeadline(p.deadline, lang);
  const he = at('he');
  const en = at('en');
  const ar = at('ar');
  const what = WHAT[p.kind];

  return {
    kind: `firstYes:${p.kind}`,
    intent: 'milestone',
    to: { userIds: [p.candidateId] },
    title: {
      he: `${what.he}${name ? ` ${name}` : ''} קיבלה "כן" ראשון 🎉`,
      en: `${what.en}${name ? ` ${name}` : ''} got its first yes 🎉`,
      ar: `${what.ar}${name ? ` ${name}` : ''} حصل على أول «نعم» 🎉`
    },
    body: {
      he:
        (rikma ? `ברקמה "${rikma}" אמרו כן. ` : 'ברקמה אמרו כן. ') +
        (he
          ? `אם אף אחד לא יתנגד עד ${he}, היא תאושר אוטומטית — אין צורך לעשות דבר.`
          : 'אם אף אחד לא יתנגד בזמן התגובה של הרקמה, היא תאושר אוטומטית — אין צורך לעשות דבר.') +
        ' בינתיים אפשר לכתוב לרקמה בצ׳אט של הבקשה.',
      en:
        (rikma ? `The rikma "${rikma}" said yes. ` : 'The rikma said yes. ') +
        (en
          ? `If nobody objects by ${en}, it is approved automatically — nothing more for you to do.`
          : "If nobody objects within the rikma's response time, it is approved automatically — nothing more for you to do.") +
        " Meanwhile you can write to the rikma in the request's chat.",
      ar:
        (rikma ? `قالت الريكما «${rikma}» نعم. ` : 'قالت الريكما نعم. ') +
        (ar
          ? `إن لم يعترض أحد حتى ${ar}، تتم الموافقة تلقائيًا — لا حاجة لفعل أي شيء.`
          : 'إن لم يعترض أحد خلال وقت الاستجابة في الريكما، تتم الموافقة تلقائيًا — لا حاجة لفعل أي شيء.') +
        ' في هذه الأثناء يمكنك الكتابة للريكما في محادثة الطلب.'
    },
    url: p.url
  };
}
