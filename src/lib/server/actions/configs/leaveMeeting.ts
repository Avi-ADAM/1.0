import type { ActionConfig } from '../types.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';
import { actionTranslator } from '../actionErrors.js';
import { ActionError } from '../errors.js';

/**
 * Take a meeting off my list (magik-meetings, the card's "remove" button).
 *
 * A meeting is shared, so what "remove" may do depends on who else is in it —
 * and the only "no" anyone has is on their own commitment:
 *
 *  - **I am its only participant** (a host with guests, or invitees who have
 *    not approved yet): nobody else has a stake, so the meeting itself is
 *    archived (`Pgisha.archived`), and the invitations I sent that are still
 *    open are withdrawn with it — they were my proposal.
 *  - **Others are in it**: I leave. My participant row is unlinked from the
 *    meeting, the others keep it and are told. Nothing of theirs is closed.
 *
 * A live meeting is ended first (`endMeeting`); leaving one mid-call would
 * strand its forum and video link with nobody who started it.
 */

type Row = { id: string; attributes?: any };

export interface LeavePlan {
  mode: 'archive' | 'leave';
  /** My pgishauser row on this meeting. */
  mineId: string;
  /** Other registered participants' user ids — told when I leave. */
  otherUserIds: string[];
  /** Open invitations (pgishauserpends) — withdrawn with an archive. */
  pendIds: string[];
}

/** What removing `meeting` from `userId`'s list means. Null if they are not on it. */
export function leavePlan(meeting: { attributes?: any }, userId: string): LeavePlan | null {
  const users: Row[] = meeting?.attributes?.pgishausers?.data ?? [];
  const uidOf = (r: Row) => r.attributes?.users_permissions_user?.data?.id;
  const mine = users.find((r) => String(uidOf(r)) === String(userId));
  if (!mine) return null;

  const otherUserIds = users
    .filter((r) => r !== mine)
    .map(uidOf)
    .filter((id): id is string => id != null)
    .map(String);
  const pendIds = (meeting?.attributes?.pgishauserpends?.data ?? [])
    .filter((p: Row) => !p.attributes?.approved)
    .map((p: Row) => String(p.id));

  return {
    mode: otherUserIds.length === 0 ? 'archive' : 'leave',
    mineId: String(mine.id),
    otherUserIds,
    pendIds
  };
}

export const leaveMeetingConfig: ActionConfig = {
  key: 'leaveMeeting',
  description: 'Remove a meeting from my list: archive it if I am alone in it, otherwise leave it',
  graphqlOperation: async (params, context, { strapi, notifier }) => {
    const { pgishaId } = params;
    const t = actionTranslator(context.lang);

    const res = await strapi.execute('59GetMeetingDetails', { id: pgishaId }, context.jwt, context.fetch);
    const meeting = res?.data?.pgisha?.data;
    if (!meeting) throw new ActionError('NOT_FOUND', 'Meeting not found');

    const plan = leavePlan(meeting, context.userId);
    if (!plan) throw new ActionError('FORBIDDEN', t('server.meeting.notParticipant'));
    if (meeting.attributes?.isLive) {
      throw new ActionError('CONFLICT', t('server.meeting.endBeforeLeaving'));
    }

    if (plan.mode === 'archive') {
      const archived = await strapi.execute('488archiveMeeting', { id: pgishaId }, context.jwt, context.fetch);
      if (archived?.errors) throw new Error('Failed to archive meeting');
      for (const id of plan.pendIds) {
        try {
          await strapi.execute('489withdrawMeetingInvite', { id }, context.jwt, context.fetch);
        } catch (e) {
          // The meeting is archived; an invitation left open only points at it.
          console.error('[leaveMeeting] withdrawing invitation', id, 'failed:', e);
        }
      }
      return { data: { meetingId: String(pgishaId), mode: 'archive' } };
    }

    const left = await strapi.execute('490leaveMeeting', { id: plan.mineId }, context.jwt, context.fetch);
    if (left?.errors) throw new Error('Failed to leave meeting');

    if (notifier && plan.otherUserIds.length > 0) {
      const name = meeting.attributes?.name ?? '';
      try {
        await notifier.notify(
          {
            recipients: { type: 'specificUsers', config: { userIdsParam: 'others' } },
            templates: {
              title: {
                he: 'יציאה של אחד המשתתפים מהפגישה',
                en: 'A participant left the meeting',
                ar: 'غادر مشارك الاجتماع',
                ru: 'Участник покинул встречу',
                es: 'Un participante salió de la reunión',
                fr: 'Un participant a quitté la réunion',
                zh: '有参与者离开了会议',
                hi: 'एक प्रतिभागी ने मीटिंग छोड़ दी',
                ja: '参加者がミーティングから抜けました'
              },
              body: {
                he: `הפגישה "${name}" הוסרה מהרשימה של אחד המשתתפים. הפגישה נשארת אצלך.`,
                en: `A participant removed "${name}" from their list. The meeting stays on yours.`,
                ar: `أزال أحد المشاركين "${name}" من قائمته. يبقى الاجتماع في قائمتك.`,
                ru: `Участник убрал «${name}» из своего списка. У вас встреча остаётся.`,
                es: `Un participante quitó "${name}" de su lista. La reunión sigue en la tuya.`,
                fr: `Un participant a retiré « ${name} » de sa liste. La réunion reste dans la vôtre.`,
                zh: `一位参与者已将“${name}”从其列表中移除。会议仍保留在你的列表中。`,
                hi: `एक प्रतिभागी ने "${name}" को अपनी सूची से हटा दिया। मीटिंग आपकी सूची में बनी रहेगी।`,
                ja: `参加者の1人が「${name}」を自分の一覧から外しました。あなたの一覧には残っています。`
              }
            },
            // Something changed in a meeting they are part of; nothing waits on them.
            intent: 'outcome',
            metadata: { url: '/meeting/' + pgishaId, type: 'meetingUpdate', meetingId: String(pgishaId) }
          },
          { ...params, others: plan.otherUserIds },
          left,
          context
        );
      } catch (e) {
        console.error('[leaveMeeting] notification failed:', e);
      }
    }

    return { data: { meetingId: String(pgishaId), mode: 'leave' } };
  },
  paramSchema: {
    pgishaId: { type: 'string', required: true }
  },
  // Who is on the meeting is read above with the caller's own JWT; the row
  // that is unlinked is the one whose user is `context.userId`, never a param.
  authRules: [{ type: 'jwt' }],
  updateStrategy: { type: 'partialUpdate', config: {} },

  realtime: {
    scopes: (p, _r, ctx) => scopeList([scope('user', ctx.userId), scope('meeting', p.pgishaId)])
  }
};
