/**
 * The single SMTP transport for the whole server process.
 *
 * Four rules this module exists to enforce, all learned the hard way:
 *
 * 1. **One pooled connection, paced.** A fresh `createTransport` per email
 *    opens (and abandons) a new SMTP connection every time. Zoho reads that
 *    churn as "Unusual sending activity" and answers `550 5.4.6`, blocking the
 *    entire notifications@ account — not just the offending message.
 *
 * 2. **Never leave a send un-awaited.** `transporter.sendMail(...)` returns a
 *    promise. Dropped on the floor, an SMTP refusal becomes an unhandled
 *    rejection, and Node 22 escalates that to an uncaught exception that kills
 *    the server. One bad recipient took the whole site down. Use
 *    `sendMailSafe`, which resolves to a result object and never rejects.
 *
 * 3. **A failure reaches a person.** `./mailAlarm` tells the team's Telegram.
 *    On 2026-12-16 an automated run on the live site sent 48 mails to two test
 *    addresses in 26 minutes; Zoho paused the account, 41 more tries followed
 *    within the pause, and by morning it asked to be unblocked by hand. Every
 *    mail was refused for two weeks before anyone knew. Such a run belongs on a
 *    backend of its own, or on accounts that get no mail.
 *
 * 4. **One slow line for the whole site.** `sendMailSafe` puts the mail in
 *    `./mailQueue`, and `ok: true` says it was taken there, not that it left.
 *    Off: `MAIL_QUEUE=off`. In dev, and where there is no shared Postgres, a
 *    mail is sent on the spot as before.
 *
 * Who carries it is `MAIL_OWN` (docs/inprogress/PLAN_OWN_MAIL.md): unset, Zoho does; `notices`,
 * our own server does, except for a mail somebody waits for; `all`, our own server does. When it
 * can not be reached the mail goes by Zoho, and the team is told. What the recipient's server
 * refuses after ours took it comes to `/api/mail/bounce`.
 */

import nodemailer from 'nodemailer';
import { building, dev } from '$app/env';
import { env } from '$env/dynamic/private';
import { mailFailed, ownServerDown } from './mailAlarm';
import { mailQueue } from './mailQueue';
import { postgresQueue } from './mailQueueDb';

const FROM = 'notifications@1lev1.com';
/** Our own server's account, and where it sends back what bounced: SPF is checked on this one. */
const OWN_SENDER = 'bounce@mail.1lev1.com';

let transporter;
let ownTransporter;

/** @type {ReturnType<typeof mailQueue> | null | undefined} */
let line;

/** The site's one line, or null where mail is sent on the spot. */
function queue() {
  if (line === undefined) {
    const url = process.env.MASTRA_DB_URL || '';
    line =
      !dev && !building && env.MAIL_QUEUE !== 'off' && /^postgres(ql)?:\/\//.test(url)
        ? mailQueue(postgresQueue(url), sendNow, { failed: mailFailed, note: (words) => console.warn(words) })
        : null;
  }
  return line;
}

let stepping = false;

/** Sends the next mail if one may leave. Never rejects. */
async function step() {
  if (stepping) return;
  stepping = true;
  try {
    await queue()?.step();
  } catch (error) {
    console.error('[mail queue] a step failed', /** @type {any} */ (error)?.message ?? error);
  } finally {
    stepping = false;
  }
}

/** Called once when the server starts: what waited through a restart goes on. */
export function startMailQueue() {
  if (!queue()) return;
  setInterval(step, 15_000).unref();
}

/** The SMTP password, read at runtime (never `$env/static` — it was baked stale once). */
export function zohoPassword() {
  return env.ZOHO || process.env.ZOHO || '';
}

export function getTransporter() {
  if (!transporter) {
    const pass = zohoPassword();
    if (!pass) {
      // Loud, once per process: without it every send fails, and each failure
      // alone reads like one bad recipient. Mail went silent for days that way.
      console.error('CRITICAL: ZOHO env var not set - no email will be sent');
    }
    transporter = nodemailer.createTransport({
      host: 'smtp.zoho.com',
      secure: true,
      port: 465,
      auth: { user: FROM, pass },
      pool: true,
      maxConnections: 1,
      maxMessages: 50,
      connectionTimeout: 30_000,
      socketTimeout: 60_000,
      // The pace of the site is the queue's; this one holds only what is sent
      // beside it — at once by the queue's own process, or when it is off.
      rateDelta: 60000,
      rateLimit: queue() ? 2 : 20
    });
  }
  return transporter;
}

/** Whether our own server carries this mail. Anything but the two known words is off. */
function ownCarries(urgent) {
  const how = env.MAIL_OWN;
  return Boolean(env.MAIL_OWN_PASS) && (how === 'all' || (how === 'notices' && !urgent));
}

function getOwnTransporter() {
  ownTransporter ??= nodemailer.createTransport({
    host: 'stalwart', // its name on the server's Docker network
    port: 465,
    secure: true,
    tls: { servername: 'mail.1lev1.com' },
    auth: { user: OWN_SENDER, pass: env.MAIL_OWN_PASS },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 60_000
  });
  return ownTransporter;
}

/** It failed before the letter was handed over, so sending it another way can not send it twice. */
const neverReached = (error) => error?.command === 'CONN' || error?.code === 'EAUTH' || error?.code === 'EDNS';

/**
 * A display name that cannot break out of the From header: one line, no
 * quotes or angle brackets, bounded. Empty ⇒ send under the plain address.
 *
 * @param {unknown} value
 */
export function safeDisplayName(value) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001f\u007f\u2028\u2029<>"\\]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
}

/**
 * Take one email for sending. Resolves to `{ ok: true }` or `{ ok: false, error }` — it
 * never rejects and never throws, so a caller looping over recipients cannot
 * be interrupted (or crash the process) because one address was refused.
 *
 * `fromName` is only the name shown beside notifications@1lev1.com (a shop's
 * mail to its buyer); the address — and so SPF/DKIM — stays ours. `replyTo`
 * is where an answer goes.
 *
 * `attachments` is passed to nodemailer as is — e.g. an event's `.ics`
 * (`{ filename, content, contentType }`).
 *
 * `urgent` is for a mail somebody is waiting for now; `goodForMs` for one that
 * is worse late than never, like "we start in an hour".
 *
 * @param {import('./mailQueue').Letter & import('./mailQueue').PutOptions} options
 * @returns {Promise<{ ok: boolean, error?: unknown }>}
 */
export async function sendMailSafe({ urgent, goodForMs, ...letter }) {
  if (!letter.to) return { ok: false, error: 'missing recipient' };
  const waiting = zohoPassword() || ownCarries(urgent) ? queue() : null;
  if (waiting) {
    try {
      await waiting.put(letter, { urgent, goodForMs });
      void step();
      return { ok: true };
    } catch (error) {
      // The mail is not lost over it. Not awaited: at this pace it may take minutes.
      console.error('[mail queue] not kept, sent beside it', /** @type {any} */ (error)?.message ?? error);
      void sendNow(letter, urgent).then((out) => (out.ok || dev ? undefined : mailFailed(out.error)));
      return { ok: true };
    }
  }
  const out = await sendNow(letter, urgent);
  // Not awaited: whoever sent this should not wait for Telegram as well.
  if (!out.ok && !dev) void mailFailed(out.error);
  return out;
}

/**
 * Hands one email to whoever carries it, now. Never rejects.
 *
 * @param {import('./mailQueue').Letter} letter
 * @param {boolean} [urgent]
 * @returns {Promise<{ ok: boolean, error?: unknown }>}
 */
async function sendNow({ to, subject, html, text, fromName, replyTo, attachments }, urgent = false) {
  const name = safeDisplayName(fromName);
  const mail = {
    from: name ? { name, address: FROM } : FROM,
    to,
    subject,
    html,
    text,
    ...(replyTo ? { replyTo } : {}),
    ...(attachments?.length ? { attachments } : {})
  };
  try {
    if (ownCarries(urgent)) {
      try {
        await getOwnTransporter().sendMail({ ...mail, envelope: { from: OWN_SENDER, to } });
        return { ok: true };
      } catch (error) {
        if (!neverReached(error) || !zohoPassword()) throw error;
        console.error('[mail] our own server was not reached, Zoho sends', /** @type {any} */ (error)?.message ?? error);
        if (!dev) void ownServerDown(error);
      }
    }
    if (!zohoPassword()) {
      getTransporter(); // logs the CRITICAL line once
      return { ok: false, error: 'ZOHO not configured' };
    }
    await getTransporter().sendMail(mail);
    return { ok: true };
  } catch (error) {
    console.error(
      'sendMailSafe: failed to send to',
      to,
      /** @type {any} */ (error)?.responseCode ?? '',
      /** @type {any} */ (error)?.message ?? error
    );
    return { ok: false, error };
  }
}
