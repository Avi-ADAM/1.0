/**
 * /api/report/content — somebody marked something on a page as not right (PLAN_REPORTS §5).
 *
 * The body names a kind and an id. What it says, and who wrote it, the server reads for itself
 * ($lib/server/report/items). Open to guests, on what a guest can open, with the same limit as
 * every other report. Telegram hears that a report exists, never about what or by whom.
 */
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { isLocale } from '$lib/i18n/locales.js';
import { isReason, targetOf } from '$lib/report/targets.js';
import { pathPattern } from '$lib/report/scrub.js';
import { strapiClient } from '$lib/server/actions/index.js';
import { clientAddressOf } from '$lib/server/clientAddress';
import { callerKey } from '$lib/server/translation/rateLimit';
import { takeReportSlot } from '$lib/server/report/limit';
import { contentReportsOpen } from '$lib/server/report/open';
import { submit } from '$lib/server/report/content';

const MAX_BODY = 12_000;

export const POST: RequestHandler = async ({ request, locals, fetch: eventFetch, getClientAddress }) => {
  if (!contentReportsOpen()) return json({ success: false, error: 'closed' }, { status: 404 });
  const raw = await request.text();
  if (raw.length > MAX_BODY) return json({ success: false, error: 'too large' }, { status: 413 });
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw) ?? {};
  } catch {
    return json({ success: false, error: 'not JSON' }, { status: 400 });
  }

  const target = body.type === undefined ? null : targetOf(body.type, body.id);
  if (!isReason(body.reason) || (body.type !== undefined && !target)) return json({ success: false, error: 'not a report' }, { status: 400 });

  const uid = locals.uid ? String(locals.uid) : null;
  const ip = clientAddressOf({ request, getClientAddress }) || 'unknown';
  if (!takeReportSlot(callerKey(uid ?? undefined, ip)).ok) return json({ success: false, error: 'too many reports' }, { status: 429 });

  let done;
  try {
    done = await submit(
      {
        target,
        reason: body.reason,
        words: typeof body.words === 'string' ? body.words.trim().slice(0, 4000) : '',
        inImage: body.inImage === true,
        page: typeof body.page === 'string' ? pathPattern(body.page).slice(0, 300) : null,
        lang: isLocale(body.lang) ? String(body.lang) : 'he',
        reporterId: uid,
        wantsReply: body.reply === true
      },
      (qid, vars) => strapiClient.execute(qid, vars, undefined, eventFetch)
    );
  } catch (e) {
    console.error('[content report] not saved', e);
    return json({ success: false, error: 'not saved' }, { status: 502 });
  }
  if ('refused' in done) return json({ success: false, error: done.refused }, { status: done.refused === 'notThere' ? 404 : 400 });

  // The two reasons that cannot wait are said to be that, so it is opened first.
  const urgent = body.reason === 'danger' || body.reason === 'private';
  await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN_NEW}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: env.NEW_TELEGRAM, text: `🚩 דיווח על תוכן #${done.id}${urgent ? ' · דחוף' : ''}\nhttps://www.1lev1.com/reports` })
  }).catch((e) => console.error('[content report] Telegram was not told', e));

  return json({ success: true, id: done.id });
};
