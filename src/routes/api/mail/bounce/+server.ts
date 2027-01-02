/**
 * Our own mail server says a mail could not be delivered (docs/inprogress/PLAN_OWN_MAIL.md).
 *
 *   POST /api/mail/bounce     Stalwart's webhook, event `delivery.dsn-perm-fail`
 *
 * It takes every mail the site gives it, so what Gmail or Outlook refuses is known only here.
 * The body is signed with MAIL_HOOK_KEY (`x-signature`, HMAC-SHA256 in base64). Without a key
 * nobody may call it.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { mailBounced, type Bounce } from '$lib/server/mailAlarm';

const MAX = 1_000_000;

function signed(body: string, signature: string | null): boolean {
  const key = env.MAIL_HOOK_KEY;
  if (!key || !signature) return false;
  const want = createHmac('sha256', key).update(body).digest();
  const got = Buffer.from(signature, 'base64');
  return got.length === want.length && timingSafeEqual(got, want);
}

export const POST: RequestHandler = async ({ request }) => {
  if (Number(request.headers.get('content-length') ?? 0) > MAX) return json({ error: 'too large' }, { status: 413 });
  const body = await request.text();
  if (!signed(body, request.headers.get('x-signature'))) return json({ error: 'forbidden' }, { status: 403 });

  let events: unknown;
  try {
    events = (JSON.parse(body) as { events?: unknown } | null)?.events;
  } catch {
    return json({ error: 'not json' }, { status: 400 });
  }
  let heard = 0;
  for (const e of Array.isArray(events) ? (events as Array<{ type?: string; data?: Bounce } | null>) : []) {
    if (e?.type !== 'delivery.dsn-perm-fail') continue;
    heard += 1;
    await mailBounced(e.data ?? {});
  }
  return json({ heard });
};
