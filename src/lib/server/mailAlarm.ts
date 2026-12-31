/**
 * A mail that did not leave is told to the team's Telegram.
 *
 * `sendMailSafe` answers its caller and writes a log line, and nobody reads the log: from
 * 2026-12-16 Zoho refused every mail of the site, and it was found two weeks later by chance.
 *
 * Three kinds, each told at once and then at most once a day while it goes on, so a mistyped
 * address or a dropped connection can not use up the line that says no mail leaves at all:
 * - `blocked`: Zoho stopped the account, and only its owner can open it;
 * - `unsent`: anything else that is not about the recipient (password, connection, settings);
 * - `address`: this one recipient was refused.
 *
 * The line never says to whom or about what. The count is of this process, and the site runs
 * in a few of them, so a block may be told once by each.
 */
import { reachTeam } from '$lib/server/report/telegram';

export type MailFailure = 'blocked' | 'unsent' | 'address';

const DAY = 24 * 60 * 60_000;
const UNBLOCK = 'https://mail.zoho.com/UnblockMe';

type Heard = { toldAt: number; since: number };
const fresh = (): Record<MailFailure, Heard> => ({
  blocked: { toldAt: -Infinity, since: 0 },
  unsent: { toldAt: -Infinity, since: 0 },
  address: { toldAt: -Infinity, since: 0 }
});
let heard = fresh();

const wordsOf = (error: unknown): string =>
  String((error as { message?: unknown } | null)?.message ?? error ?? '');

/** Nodemailer lists `rejected` only when the server refused the recipient. */
export function kindOf(error: unknown): MailFailure {
  if (/5\.4\.6|unusual (sending )?activity|unblock/i.test(wordsOf(error))) return 'blocked';
  const e = error as { code?: unknown; rejected?: unknown } | null;
  return e?.code === 'EENVELOPE' && Array.isArray(e.rejected) && e.rejected.length > 0 ? 'address' : 'unsent';
}

/** The server's own words, without markup and without anybody's address. */
export function reasonOf(error: unknown): string {
  return wordsOf(error)
    .replace(/<a\s[^>]*>|<\/a>/gi, '')
    .replace(/[^\s<>"'(),;:]+@[^\s<>"'(),;:]+/g, '[כתובת]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 300);
}

const HEAD: Record<MailFailure, string> = {
  blocked: `⚠️ האתר לא שולח מיילים: Zoho חסם את החשבון ששולח.\nלשחרור: להיכנס לחשבון ולפתוח ${UNBLOCK}\nהמיילים מחכים בתור, ויצאו לאט אחרי השחרור.`,
  unsent: '⚠️ מייל מהאתר לא נשלח, ולא בגלל הנמען. ייתכן שגם מיילים אחרים לא יוצאים.',
  address: '✉️ מייל מהאתר לא נשלח: הכתובת של הנמען נדחתה.'
};

function lineOf(kind: MailFailure, error: unknown, since: number): string {
  return [
    HEAD[kind],
    ...(since > 1 ? [`מאז ההודעה הקודמת נכשלו ${since}.`] : []),
    `הסיבה: ${reasonOf(error) || 'לא ידועה'}`
  ].join('\n');
}

/** Never throws and never rejects: it runs behind a send whose caller was already answered. */
export async function mailFailed(error: unknown, tell = reachTeam, now = Date.now()): Promise<void> {
  try {
    const kind = kindOf(error);
    const h = heard[kind];
    h.since += 1;
    if (now - h.toldAt < DAY) return;
    const { toldAt, since } = h;
    h.toldAt = now;
    h.since = 0;
    // Telegram did not take it: the next failure tells again, not tomorrow's.
    if (!(await tell(lineOf(kind, error, since)))) {
      h.toldAt = toldAt;
      h.since += since;
    }
  } catch (e) {
    console.error('[mail alarm] the team was not told', e);
  }
}

/** Tests only. */
export function forgetMailFailures(): void {
  heard = fresh();
}
