/**
 * The messages of a content report (PLAN_REPORTS §6.2): to whoever stands behind the content,
 * and to whoever asked to hear what was decided. Neither is ever told who reported.
 *
 * By mail and push, and on the screen of whoever is on the site right now. The mail goes also to someone who turned the site's mail off: a clock is
 * running about their own words, and not hearing of it is not an answer. The reported words are
 * not quoted, only named, so a mail does not carry what was reported.
 */
import type { NotificationData, UserProfile } from '$lib/server/notifications/NotificationOrchestrator.js';
import { NOTICE_LOCALES, serverTranslator } from '$lib/server/notices/translate.js';
import type { AuthorNews, CaseRow, Tell } from './content.js';
import { hiddenByAi, joinedTo } from './content.js';
import type { Run } from './items.js';

type Send = (people: UserProfile[], note: NotificationData) => Promise<void>;

const inEach = (key: string, vars: (lang: string) => Record<string, string>) =>
  Object.fromEntries(NOTICE_LOCALES.map((l) => [l, serverTranslator(l)(key, vars(l))])) as NotificationData['title'];

/** Another sentence follows it. */
const sentence = (s: string) => (/[.!?…。！？।؟]$/.test(s) ? s : `${s}.`);

export function noteFor(who: 'author' | 'reporter', what: string, row: CaseRow): NotificationData {
  const c = row.attributes;
  const vars = (lang: string) => ({
    name: c.copy?.name || `#${row.id}`,
    number: row.id,
    // Written by the AI in the language of whoever published it (review.ts).
    why: sentence(hiddenByAi(c)?.why || serverTranslator(lang)('server.contentReport.noWhy')),
    date: c.answerUntil ? new Date(c.answerUntil).toLocaleDateString(lang, { dateStyle: 'long', timeZone: 'Asia/Jerusalem' }) : ''
  });
  const path = who === 'author' ? `/content-notes/${row.id}` : null;
  return {
    title: inEach(`server.contentReport.${who}.${what}.title`, vars),
    body: inEach(`server.contentReport.${who}.${what}.body`, vars),
    ...(path
      ? {
          metadata: { url: `https://www.1lev1.com${path}`, priority: 'high' as const },
          links: [{ kind: 'rikma' as const, href: path, label: inEach('server.contentReport.open', vars) as any }]
        }
      : {})
  };
}

async function people(ids: string[], run: Run): Promise<UserProfile[]> {
  if (!ids.length) return [];
  const res = await run('reportMailbox', { ids });
  return (res?.data?.usersPermissionsUsers?.data ?? [])
    .filter((u: any) => u.attributes?.blocked !== true)
    .map((u: any) => ({
      id: String(u.id),
      username: u.attributes.username ?? '',
      email: u.attributes.email ?? '',
      lang: u.attributes.lang || 'he',
      machshirs: u.attributes.machshirs?.data ?? []
    }));
}

/** By mail, by push and on the open screen, each on its own: a failure of one is not a failure of the decision. */
export function senders(fetchFn: typeof fetch): Send {
  return async (list, note) => {
    const [{ EmailService }, { PushService }, { SocketIOServer }] = await Promise.all([
      import('$lib/server/notifications/EmailService.js'),
      import('$lib/server/notifications/PushService.js'),
      import('$lib/server/notifications/SocketIOServer.js')
    ]);
    const context = { fetch: fetchFn, lang: 'he' } as any;
    await Promise.allSettled([new EmailService().sendBulk(list, note, 'SimpleNuti', context), new PushService().sendBulk(list, note, context), new SocketIOServer().broadcastToUsers(list, note, context)]);
  };
}

export function teller(run: Run, send: Send): Tell {
  const quietly = async (what: string, job: () => Promise<void>) => {
    try {
      await job();
    } catch (e) {
      console.error(`[content report] ${what} not told`, e);
    }
  };
  return {
    authors: (row: CaseRow, news: AuthorNews) =>
      quietly('authors', async () => send(await people(row.attributes.authors ?? [], run), noteFor('author', news, row))),
    reporters: (row: CaseRow) =>
      quietly('reporters', async () => {
        const outcome = row.attributes.outcome;
        if (!outcome) return;
        for (const r of [row, ...(await joinedTo(row.id, run))]) {
          if (!r.attributes.wantsReply || !r.attributes.reporterId) continue;
          // Each with the number they were given.
          await send(await people([String(r.attributes.reporterId)], run), noteFor('reporter', outcome, { id: r.id, attributes: row.attributes }));
        }
      })
  };
}
