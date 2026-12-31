/**
 * /api/report — a report from a person: something broke, an idea, a message to the team.
 *
 * From the report window (which may attach what happened on the page, $lib/report/trail) and
 * from the bot's reportIssueTool. It is saved as a `site-report`, opened as a task in the
 * central rikma, and Telegram is told that it exists (docs/inprogress/PLAN_REPORTS.md).
 *
 * Open to guests, so: a limit on size and on how many, everything attached is cleaned again
 * here, and who sent it comes from the session.
 */
import { isLocale } from '$lib/i18n/locales.js';
import { env } from '$env/dynamic/private';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { mirrorSiteReport } from '$lib/server/siteReportMirror.js';
import { resolveConfirmationTarget, type ConfirmationTarget } from '$lib/server/reportConfirmation.js';
import { clientAddressOf } from '$lib/server/clientAddress';
import { isInternalRequest } from '$lib/server/internalSecret.js';
import { callerKey } from '$lib/server/translation/rateLimit';
import { loadAccountMailbox } from '$lib/server/reportConfirmation.js';
import { cleanContext, headline, MAX_CONTEXT_CHARS } from '$lib/report/context.js';
import { saveReport } from '$lib/server/report/store';
import { takeReportSlot } from '$lib/server/report/limit';

const TYPE_LABELS: Record<string, { emoji: string; he: string; en: string }> = {
  bug:         { emoji: '🐛', he: 'תקלה',     en: 'Bug Report' },
  feature:     { emoji: '✨', he: 'פיצ\'ר',    en: 'Feature Request' },
  partnership: { emoji: '🤝', he: 'שותפות',   en: 'Partnership' },
  contact:     { emoji: '📬', he: 'פנייה לצוות', en: 'Contact Team' },
};

// The raw env value can carry whitespace and a `ADMINMONTHER=` prefix.
const ADMIN_TOKEN = (env.ADMINMONTHER ?? '').replace(/\s+/g, '').replace(/^ADMINMONTHER=/, '');

/** Subject line of the confirmation, in the reporter's own language. */
const CONFIRM_SUBJECT: Record<string, string> = {
  he: 'קיבלנו את הפנייה שלך — 1💗1',
  en: 'We got your report — 1💗1',
  ar: 'لقد استلمنا بلاغك — 1💗1',
  ru: 'Мы получили ваше обращение — 1💗1',
  es: 'Hemos recibido tu reporte — 1💗1',
  fr: 'Nous avons reçu votre signalement — 1💗1',
  zh: '我们已收到您的反馈 — 1💗1',
  hi: 'हमें आपकी रिपोर्ट मिल गई — 1💗1',
  ja: 'お知らせを受け取りました：1💗1',
};

/**
 * Close the loop with the person who wrote to us, when they chose to leave an
 * address. Best-effort: a bounced confirmation must not fail a report that was
 * already saved. Who receives it and what it may quote is decided by
 * resolveConfirmationTarget — never by the request body directly.
 */
async function sendConfirmation(
  args: { type: string; lang: string; target: ConfirmationTarget },
  fetchFn: typeof globalThis.fetch,
  origin: string,
) {
  try {
    const { render } = await import('svelty-email');
    const { default: SiteReportReceived } = await import(
      '$lib/components/mail/siteReportReceived.svelte'
    );

    const { target } = args;
    const lang = isLocale(args.lang) ? args.lang : 'he';

    // svelty-email 0.1.1 exports `render(component, props)`. Some older call
    // sites in this repo pass `{ template, props }`, which silently renders a
    // component with every prop undefined — do not copy them.
    const emailHtml = await render(SiteReportReceived, {
      type: args.type,
      description: target.description,
      username: target.username,
      isGuest: target.isGuest,
      // A guest has nowhere to "go back" to yet, so the button invites them in.
      link: target.isGuest ? `${origin}/signup` : `${origin}/lev`,
      previewText: CONFIRM_SUBJECT[lang],
      lang,
    });

    const res = await fetchFn('/api/sendMail', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: target.to,
        emailHtml,
        previewText: CONFIRM_SUBJECT[lang],
      }),
    });
    if (!res.ok) console.warn('⚠️ Report confirmation mail failed:', res.status);
  } catch (e) {
    console.error('❌ Report confirmation mail error:', e);
  }
}

/** What a person wrote, and at most MAX_CONTEXT_CHARS beside it. */
const MAX_BODY = MAX_CONTEXT_CHARS + 20_000;

const text = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// `fetch` is deliberately NOT destructured from the event: hooks.server.js
// stamps the x-strapi-gate secret by patching the GLOBAL fetch, and the Strapi
// save below has always relied on that. The event-scoped fetch is bound
// separately, for the relative /api/sendMail call and for the action system.
export const POST: RequestHandler = async ({
  request,
  fetch: eventFetch,
  url,
  locals,
  getClientAddress,
}) => {
  const raw = await request.text();
  if (raw.length > MAX_BODY) return json({ success: false, error: 'too large' }, { status: 413 });
  let body: Record<string, any>;
  try {
    body = JSON.parse(raw) ?? {};
  } catch {
    return json({ success: false, error: 'not JSON' }, { status: 400 });
  }

  // The bot reports through the server's own fetch and says for whom; from anyone else a
  // `userId` in the body is a claim, and the session is the answer.
  const internal = isInternalRequest(request);
  const uid: string | null = locals.uid ? String(locals.uid) : internal && body.userId ? String(body.userId) : null;
  const ip = clientAddressOf({ request, getClientAddress }) || 'unknown';

  const context = cleanContext(body.context);
  const description = text(body.description, 5000) || headline(context);
  if (!description) return json({ success: false, error: 'description required' }, { status: 400 });
  if (!internal && !takeReportSlot(callerKey(uid ?? undefined, ip)).ok) {
    return json({ success: false, error: 'too many reports' }, { status: 429 });
  }

  const type = typeof body.type === 'string' && Object.hasOwn(TYPE_LABELS, body.type) ? body.type : 'contact';
  const label = TYPE_LABELS[type];
  const lang = isLocale(body.lang) ? String(body.lang) : 'he';
  const page = text(body.page, 300) || null;
  const userName = text(body.userName, 100) || null;
  // From the window a member only says "answer me"; the address is the account's.
  const wantsReply = body.reply === true && !!locals.uid;
  const userEmail = wantsReply
    ? ((await loadAccountMailbox(String(locals.uid), ADMIN_TOKEN, fetch))?.email ?? null)
    : text(body.userEmail, 254) || null;

  // ── 1. Save ───────────────────────────────────────────────────────────────
  let strapiId: number | null = null;
  try {
    strapiId = await saveReport(
      { type, description, page, userId: uid, userName, userEmail, lang },
      context,
      { adminToken: ADMIN_TOKEN, fetch }
    );
  } catch (e) {
    console.error('❌ Strapi report error:', e);
  }

  // ── 1b. Mirror into the central rikma + confirm to the reporter ───────────
  // A person who finds a bug is doing the platform a favour; the least it owes
  // them is that the report becomes somebody's actual, consented work rather
  // than a row in a table.
  //
  // Started here so they overlap with the Telegram send below, and awaited
  // before the response, so a container replaced mid-deploy cannot silently drop
  // them.
  const sideErrands: Promise<unknown>[] = [];

  if (strapiId != null) {
    sideErrands.push(
      mirrorSiteReport({
        report: { type, description, page, userId: uid, userName, userEmail, lang },
        reportId: strapiId,
        adminToken: ADMIN_TOKEN,
        fetch: eventFetch,
      }),
    );
  }

  // The body's userEmail asks for an answer; it does not pick the inbox for a
  // signed-in reporter, and a guest's answer quotes nothing they wrote
  // (PLAN_PROXY_SECURITY §14.5).
  if (userEmail) {
    sideErrands.push(
      resolveConfirmationTarget(
        { uid: locals.uid, requestedEmail: userEmail, description, ip },
        { adminToken: ADMIN_TOKEN, fetch },
      ).then((target) =>
        target
          ? sendConfirmation({ type, lang, target }, eventFetch, url.origin)
          : undefined,
      ),
    );
  }

  // ── 2. Telegram notification ──────────────────────────────────────────────
  try {
    // Telegram is outside our agreements with processors, so it gets no name,
    // address or text - only that a report exists and where to read it. When
    // the save failed the text goes along: this message is then the only copy.
    const he = lang === 'he';
    const path = String(page || '—').split(/[?#]/)[0];
    const msgParts = [
      `${label.emoji} ${he ? label.he : label.en} - 1💗1 Bot`,
      '',
      `👤 ${uid ? (he ? 'חבר רשום' : 'Member') : he ? 'אורח' : 'Guest'}`,
      `📍 ${path}`,
      `🌐 ${lang}`,
      strapiId != null ? `🗄 Strapi #${strapiId}` : `⚠️ ${he ? 'לא נשמר' : 'Not saved'}:\n${description}`,
    ].join('\n');

    const telegramUrl = `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN_NEW}/sendMessage`;
    await fetch(telegramUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: env.NEW_TELEGRAM,
        text: msgParts,
      }),
    });
    console.log('📨 Telegram notification sent for report type:', type);
  } catch (e) {
    console.error('❌ Telegram notification error:', e);
  }

  // allSettled, never all: the report is already saved, so a busy rikma or a
  // refusing mail server must not turn a successful report into an error for
  // the person who took the trouble to send it.
  await Promise.allSettled(sideErrands);

  return json({ success: true, strapiId });
};
