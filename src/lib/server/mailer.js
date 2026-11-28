/**
 * The single SMTP transport for the whole server process.
 *
 * Two rules this module exists to enforce, both learned the hard way:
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
 */

import nodemailer from 'nodemailer';
import { env } from '$env/dynamic/private';

const FROM = 'notifications@1lev1.com';

let transporter;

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
      // At most 20 messages per minute — queued by nodemailer, not refused.
      rateDelta: 60000,
      rateLimit: 20
    });
  }
  return transporter;
}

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
 * Send one email. Resolves to `{ ok: true }` or `{ ok: false, error }` — it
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
 * @param {{ to: string, subject?: string, html?: string, text?: string, fromName?: string, replyTo?: string, attachments?: Array<{ filename: string, content: string, contentType?: string }> }} options
 * @returns {Promise<{ ok: boolean, error?: unknown }>}
 */
export async function sendMailSafe({ to, subject, html, text, fromName, replyTo, attachments }) {
  if (!to) return { ok: false, error: 'missing recipient' };
  if (!zohoPassword()) {
    getTransporter(); // logs the CRITICAL line once
    return { ok: false, error: 'ZOHO not configured' };
  }
  try {
    const name = safeDisplayName(fromName);
    await getTransporter().sendMail({
      from: name ? { name, address: FROM } : FROM,
      to,
      subject,
      html,
      text,
      ...(replyTo ? { replyTo } : {}),
      ...(attachments?.length ? { attachments } : {})
    });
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
