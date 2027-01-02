/**
 * A mail that did not leave is told to the team's Telegram.
 *
 * `sendMailSafe` answers its caller and writes a log line, and nobody reads the log: from
 * 2026-12-16 Zoho refused every mail of the site, and it was found two weeks later by chance.
 *
 * Five kinds, each told at once and then at most once a day while it goes on, so a mistyped
 * address or a dropped connection can not use up the line that says no mail leaves at all:
 * - `blocked`: Zoho stopped the account, and only its owner can open it;
 * - `unsent`: anything else that is not about the recipient (password, connection, settings);
 * - `address`: this one recipient was refused;
 * - `own`: our own mail server did not answer, and Zoho sent instead;
 * - `refused`: our own server sent, and the recipient's server would not have it. That comes
 *   later, by `/api/mail/bounce`: our server takes every mail, so the send itself said `ok`.
 *
 * The line never says to whom or about what. The count is of this process, and the site runs
 * in a few of them, so a block may be told once by each.
 */
import { reachTeam } from '$lib/server/report/telegram';

export type MailFailure = 'blocked' | 'unsent' | 'address' | 'own' | 'refused';

const DAY = 24 * 60 * 60_000;
const UNBLOCK = 'https://mail.zoho.com/UnblockMe';

type Heard = { toldAt: number; since: number };
const fresh = (): Record<MailFailure, Heard> => ({
  blocked: { toldAt: -Infinity, since: 0 },
  unsent: { toldAt: -Infinity, since: 0 },
  address: { toldAt: -Infinity, since: 0 },
  own: { toldAt: -Infinity, since: 0 },
  refused: { toldAt: -Infinity, since: 0 }
});
let heard = fresh();

const wordsOf = (error: unknown): string => {
  const words = (error as { message?: unknown } | null)?.message ?? error ?? '';
  return typeof words === 'object' ? JSON.stringify(words) : String(words);
};

/** Nodemailer lists `rejected` only when the server refused the recipient. */
export function kindOf(error: unknown): 'blocked' | 'unsent' | 'address' {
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
  address: '✉️ מייל מהאתר לא נשלח: הכתובת של הנמען נדחתה.',
  own: '⚠️ שרת המיילים שלנו לא עונה. המיילים יוצאים בינתיים דרך Zoho.',
  refused: '⚠️ מייל מהאתר חזר, ולא בגלל הכתובת: השרת של הנמען לא קיבל אותו. אם זה חוזר, ייתכן שהשרת שלנו חסום אצלו.'
};

function lineOf(kind: MailFailure, error: unknown, since: number): string {
  return [
    HEAD[kind],
    ...(since > 1 ? [`מאז ההודעה הקודמת נכשלו ${since}.`] : []),
    `הסיבה: ${reasonOf(error) || 'לא ידועה'}`
  ].join('\n');
}

/** What our own mail server says of a mail it gave up on. */
export type Bounce = { code?: unknown; details?: unknown };

/** Whether it came back because of the address, or because of us. */
export function bounceKind({ code, details }: Bounce): 'address' | 'refused' {
  const words = `${code ?? ''} ${wordsOf(details)}`;
  return /\b5\.1\.[0-36]\b|\b5\.2\.[12]\b|user unknown|unknown user|no such (user|recipient|mailbox)|(user|mailbox|account|address)[^.]{0,40}(not exist|not found|unavailable|disabled)|DNS lookup failed|null mx/i.test(words)
    ? 'address'
    : 'refused';
}

/** Never throws and never rejects: it runs behind a send whose caller was already answered. */
export const mailFailed = (error: unknown, tell = reachTeam, now = Date.now()): Promise<void> =>
  heardOf(kindOf(error), error, tell, now);

/** Our own server was not reached; the mail itself went on to Zoho. */
export const ownServerDown = (error: unknown, tell = reachTeam, now = Date.now()): Promise<void> =>
  heardOf('own', error, tell, now);

export const mailBounced = (bounce: Bounce, tell = reachTeam, now = Date.now()): Promise<void> =>
  heardOf(bounceKind(bounce), [bounce.code, wordsOf(bounce.details)].filter(Boolean).join(' '), tell, now);

async function heardOf(kind: MailFailure, error: unknown, tell: typeof reachTeam, now: number): Promise<void> {
  try {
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
