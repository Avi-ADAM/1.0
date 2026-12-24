/**
 * /api/plan — a living wish, for the page at /plan/<key> (docs/inprogress/PLAN_LIVING_WISH.md).
 *
 *   GET  ?k=<share key>                        the plan, as this visitor may see it
 *   GET  ?mine=1                               the plans in the signed-in account
 *   POST { op, k, m?, … }
 *     start   { text } | { plan }              open one (no account needed)
 *     open    { k, m }                         the same as GET, for whoever holds the manage key
 *     answer  { k, gap, kind, text, name, contact }
 *     edit    { k, m?, ops, expectedVersion }  its owner
 *     keep    { k, m }                         into the signed-in account
 *     wish    { k }                            the whole list → a draft wish
 *     together { wish, questions? }            from the concierge: a plan over the wish's own list
 *     release { wish, row }                    from the wish's page: look for someone for a row again
 *     close   { k, m? }                        end the link
 *
 * Public on purpose: the link goes to people with no account. The manage key is
 * only ever read from a body, never from an address. An unknown, closed or
 * expired key all answer the same 404. No model runs here except for `start` with
 * `text`, and `together` on a wish with no list yet, under the composer's own
 * allowance (`takeExtract`).
 */

import { json } from '@sveltejs/kit';
import type { RequestEvent, RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { actionService, strapiClient } from '$lib/server/actions/index.js';
import { adminToken } from '$lib/server/adminToken.js';
import { takeExtract, takePlanStart } from '$lib/server/assistant/publicQuota.js';
import { clientAddressOf } from '$lib/server/clientAddress';
import { RateLimiter, callerKey } from '$lib/server/translation/rateLimit';
import { isLocale } from '$lib/i18n/locales.js';
import {
  answerPlan,
  closePlan,
  draftFromText,
  editPlan,
  keepPlan,
  myPlans,
  openPlan,
  planForWish,
  planPath,
  planToWish,
  releaseRow,
  startPlan,
  type PlanDeps
} from '$lib/server/wishPlan/store.js';
import { wishSaver } from '$lib/server/wishPlan/saveWish.js';

const reads = new RateLimiter();
const writes = new RateLimiter();
const answers = new RateLimiter();
const HEADERS = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' };

const reply = (body: unknown, status = 200) => json(body, { status, headers: HEADERS });
const notFound = () => reply({ ok: false, reason: 'notFound' }, 404);
const limited = (seconds = 60) =>
  json({ ok: false, reason: 'limited' }, { status: 429, headers: { ...HEADERS, 'Retry-After': String(seconds) } });

const uidOf = (e: RequestEvent): string | null => (e.locals.uid ? String(e.locals.uid) : null);
const depsOf = (e: RequestEvent): PlanDeps => ({ strapi: strapiClient, fetch: e.fetch, saveWish: wishSaver(e.fetch, e.locals.lang) });

/** Lev's reading of a text. Over the allowance the plan still opens, with nothing broken down yet. */
function reader(uid: string | null, ip: string) {
  return (text: string) => {
    const mayRead = takeExtract(uid ?? undefined, ip).ok;
    return draftFromText(text, async (t) => {
      if (!mayRead) return null;
      const { extractWish } = await import('$lib/server/ai/extractWish');
      return extractWish(t, env.GEMINI_API_KEY);
    });
  };
}

export const GET: RequestHandler = async (event) => {
  const uid = uidOf(event);
  const v = reads.take(callerKey(undefined, clientAddressOf(event)), 90, 60_000);
  if (!v.ok) return limited(Math.ceil(v.retryAfterMs / 1000));

  if (event.url.searchParams.get('mine')) {
    return reply({ ok: true, plans: uid ? await myPlans(uid, depsOf(event)) : [] });
  }
  const plan = await openPlan(event.url.searchParams.get('k') ?? '', { uid }, depsOf(event));
  return plan ? reply({ ok: true, plan, signedIn: !!uid }) : notFound();
};

export const POST: RequestHandler = async (event) => {
  const uid = uidOf(event);
  const ip = clientAddressOf(event);
  const v = writes.take(callerKey(undefined, ip), 60, 60_000);
  if (!v.ok) return limited(Math.ceil(v.retryAfterMs / 1000));

  const body: any = await event.request.json().catch(() => null);
  if (!body || typeof body !== 'object') return reply({ ok: false, reason: 'badRequest' }, 400);
  const deps = depsOf(event);
  const key = String(body.k ?? '');
  const viewer = { uid, manage: typeof body.m === 'string' ? body.m : null };
  const lang = isLocale(body.lang) ? body.lang : 'he';

  switch (body.op) {
    case 'start': {
      const quota = takePlanStart(uid, ip);
      if (!quota.ok) return limited(quota.retryAfterSeconds);
      let plan = body.plan;
      if (typeof body.text === 'string') {
        const text = body.text.slice(0, 4000);
        if (text.trim().length < 20) return reply({ ok: false, reason: 'short' }, 400);
        plan = await reader(uid, ip)(text);
      }
      const r = await startPlan(plan, { uid, via: 'site', lang }, deps);
      if (!('key' in r)) return reply({ ok: false, reason: 'badRequest', message: r.message }, 400);
      return reply({ ok: true, path: planPath(r.key), manage: r.manageUrl?.split('#m=')[1] ?? null });
    }

    case 'open': {
      const plan = await openPlan(key, viewer, deps);
      return plan ? reply({ ok: true, plan, signedIn: !!uid }) : notFound();
    }

    case 'answer': {
      // The honeypot: a field no person sees.
      if (typeof body.website === 'string' && body.website.trim()) return reply({ ok: true });
      const a = answers.take(callerKey(uid ?? undefined, ip), 30, 60 * 60_000);
      if (!a.ok) return limited(Math.ceil(a.retryAfterMs / 1000));
      const r = await answerPlan(key, { gap: String(body.gap ?? ''), kind: body.kind, text: body.text, name: body.name, contact: body.contact }, viewer, deps);
      if (!('view' in r)) return r.reason === 'notFound' ? notFound() : reply({ ok: false, reason: r.reason }, r.reason === 'busy' ? 409 : 400);
      if (r.ownerId && r.ownerId !== uid) {
        // The answer is saved either way; a notice that did not go out must not fail it.
        await actionService
          .executeAction(
            'wishPlanAnswered',
            { ownerId: r.ownerId, who: r.offerer, what: r.gapName, path: planPath(key) },
            { userId: uid ?? '', jwt: adminToken(), lang, fetch: event.fetch }
          )
          .catch((e: unknown) => console.warn('[plan] the owner was not told of an answer:', e));
      }
      return reply({ ok: true, view: r.view });
    }

    case 'edit': {
      const r = await editPlan(key, viewer, { ops: Array.isArray(body.ops) ? body.ops : [], expectedVersion: Number(body.expectedVersion) }, deps);
      if (!('view' in r)) return r.reason === 'notFound' ? notFound() : reply({ ok: false, reason: r.reason }, r.reason === 'notOwner' ? 403 : 502);
      const { ok, conflict, applied, rejected, ...plan } = r;
      return reply({ ok, conflict, applied, rejected, plan });
    }

    case 'keep': {
      if (!uid) return reply({ ok: false, reason: 'signIn' }, 401);
      const plan = await keepPlan(key, viewer, deps);
      return plan ? reply({ ok: true, plan, signedIn: true }) : notFound();
    }

    case 'wish': {
      if (!uid) return reply({ ok: false, reason: 'signIn' }, 401);
      const r = await planToWish(
        key,
        uid,
        async (params) => {
          const made: any = await actionService.executeAction('createRatson', params, { userId: uid, jwt: String(event.locals.tok || ''), lang, fetch: event.fetch });
          if (!made.success) console.error('[plan] could not open the wish:', made.error);
          return made.success && made.data?.ratsonId ? String(made.data.ratsonId) : null;
        },
        deps
      );
      if ('path' in r) return reply({ ok: true, path: r.path });
      return r.reason === 'notFound' ? notFound() : reply({ ok: false, reason: r.reason }, r.reason === 'failed' ? 502 : 409);
    }

    case 'together': {
      if (!uid) return reply({ ok: false, reason: 'signIn' }, 401);
      const quota = takePlanStart(uid, ip);
      if (!quota.ok) return limited(quota.retryAfterSeconds);
      const path = /^\d+$/.test(String(body.wish)) ? await planForWish(String(body.wish), uid, { lang, questions: body.questions, read: reader(uid, ip) }, deps) : null;
      return path ? reply({ ok: true, path }) : reply({ ok: false, reason: 'failed' }, 409);
    }

    case 'release': {
      if (!uid) return reply({ ok: false, reason: 'signIn' }, 401);
      const done = /^\d+$/.test(String(body.wish)) && (await releaseRow(String(body.wish), String(body.row ?? ''), uid, deps));
      return done ? reply({ ok: true }) : reply({ ok: false, reason: 'failed' }, 409);
    }

    case 'close':
      return (await closePlan(key, viewer, deps)) ? reply({ ok: true }) : notFound();

    default:
      return reply({ ok: false, reason: 'badRequest' }, 400);
  }
};
