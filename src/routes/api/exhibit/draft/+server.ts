/**
 * POST /api/exhibit/draft — keep the rikma a visitor just built
 * (docs/inprogress/PLAN_EXHIBITION_MODE.md §7, §10).
 *
 * Body: { blueprint, lang, meta?, mode? } — meta: { source, words }, see exhibit/meta.ts.
 *
 *  - The fair's stand (the kiosk pass cookie) has a quota of its own and
 *    keeps the draft 30 days, behind the QR on its last screen.
 *  - `mode: 'play'` is the public page of the same story (/play): anyone may
 *    call it, so it is limited per address and site-wide, and the draft lives
 *    7 days — the page takes the visitor straight into the signup with it.
 *
 * Returns the preview key and a signup token. Nothing exists on 1lev1 until
 * the visitor signs (see createExhibitDraft).
 */
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { strapiClient } from '$lib/server/actions/index.js';
import { createExhibitDraft } from '$lib/server/exhibit/draft';
import { EXHIBIT_COOKIE, isExhibitPass } from '$lib/server/exhibit/pass';
import { RateLimiter, callerKey } from '$lib/server/translation/rateLimit';
import { clientAddressOf } from '$lib/server/clientAddress';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const PER_HOUR = 120;
const PER_DAY = 800;
/** One address: a few plays an hour is a person trying ideas; more is not. */
const PLAY_PER_HOUR = 6;
const PLAY_PER_DAY = 20;
/** Every /play visitor together, so the drafts table cannot be flooded. */
const PLAY_SITE_PER_DAY = 500;
const stand = new RateLimiter({ maxKeys: 4 });
const perAddress = new RateLimiter();
const site = new RateLimiter({ maxKeys: 4 });
const HEADERS = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };

const refuse = (reason: string, status: number) => json({ ok: false, reason }, { status, headers: HEADERS });

export const POST: RequestHandler = async ({ request, cookies, fetch, getClientAddress }) => {
  const body = (await request.json().catch(() => null)) as
    | { blueprint?: unknown; lang?: unknown; meta?: unknown; mode?: unknown }
    | null;
  if (!body) return refuse('bad-request', 400);

  const play = body.mode === 'play';
  if (play) {
    const who = callerKey(undefined, clientAddressOf({ request, getClientAddress }));
    const hour = perAddress.take(`h:${who}`, PLAY_PER_HOUR, HOUR);
    const day = hour.ok ? perAddress.take(`d:${who}`, PLAY_PER_DAY, DAY) : hour;
    if (!day.ok) return refuse('rate-limited', 429);
    const all = site.take('play:all', PLAY_SITE_PER_DAY, DAY);
    if (!all.ok) return refuse('busy', 429);
  } else {
    if (!isExhibitPass(cookies.get(EXHIBIT_COOKIE))) return refuse('no-pass', 403);
    const hour = stand.take('draft:h', PER_HOUR, HOUR);
    const day = hour.ok ? stand.take('draft:d', PER_DAY, DAY) : hour;
    if (!day.ok) return refuse('busy', 429);
  }

  try {
    const r = await createExhibitDraft(
      body.blueprint,
      body.lang,
      { strapi: strapiClient, fetch },
      body.meta,
      play ? 'play' : 'kiosk'
    );
    if (!r.ok) return json(r, { status: 400, headers: HEADERS });
    return json({ ok: true, shareKey: r.shareKey, token: r.token, expiresAt: r.expiresAt }, { headers: HEADERS });
  } catch (e) {
    console.error('[exhibit/draft] failed:', e);
    return refuse('error', 502);
  }
};
