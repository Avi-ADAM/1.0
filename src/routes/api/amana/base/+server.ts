/**
 * The Amana's shared base, for the page on agreement.1lev1.com
 * (docs/inprogress/PLAN_AMANA_BASE.md).
 *
 * GET  ?lang=he  the text, the real counts, what this browser answered, the open changes
 * POST {action}  sign · withdraw · no · offer · judge · say
 *
 * `{open: false, why}` is an answer like any other: `off` when AMANA_BASE=off
 * (or there is no secret to work with), `down` when Strapi (or its tables) is not there, `lang` when there is no
 * text in that language. The page says which.
 */
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { cleanName, cleanOwn, isPoint, readNos, readOffer } from '$lib/amana/base';
import { cors, fromThePage, seatVisitor, visitorOf, waitFor, type Limited } from '$lib/server/amana/http';
import * as store from '$lib/server/amana/store';
import { amanaAiIsOpen } from '$lib/server/ai/amanaCompare';

async function view(fetch: typeof globalThis.fetch, lang: string, visitor: string | null) {
  const text = await store.currentText(fetch, lang);
  if (!text) return { open: false, why: 'lang' };
  const ai = amanaAiIsOpen();
  const [counts, mine, offers, sayings] = await Promise.all([
    store.countsOf(fetch, text.version.id),
    store.mineOf(fetch, visitor, text),
    // The base can be read and signed also while the offers cannot be read.
    store.openOffers(fetch, text).catch((e) => {
      console.warn('[amana] offers not read:', e?.message);
      return [];
    }),
    ai ? store.shownSayings(fetch, lang) : []
  ]);
  return { open: true, text: { id: text.id, lang, parts: text.parts, number: text.version.number }, counts, mine, offers, sayings, ai };
}

const langOf = (v: unknown): string => (typeof v === 'string' && /^[a-z]{2,3}$/.test(v) ? v : 'he');

export const GET: RequestHandler = async ({ request, fetch, cookies, url }) => {
  const headers = cors(request);
  if (!store.amanaIsOpen()) return json({ open: false, why: 'off' }, { headers });
  try {
    return json(await view(fetch, langOf(url.searchParams.get('lang')), visitorOf(cookies)), { headers });
  } catch (e) {
    if (!(e instanceof store.AmanaError)) console.error('[amana] read failed:', (e as Error)?.message);
    return json({ open: false, why: 'down' }, { headers });
  }
};

const LIMIT_OF: Record<string, Limited> = { sign: 'sign', withdraw: 'no', no: 'no', offer: 'offer', judge: 'judge', say: 'say' };

export const POST: RequestHandler = async ({ request, fetch, cookies, url, getClientAddress }) => {
  const headers = cors(request);
  const bad = (why: string, status = 400) => json({ error: why }, { status, headers });
  if (!store.amanaIsOpen()) return bad('off', 503);
  if (!fromThePage(request, url)) return bad('origin', 403);
  const body = await request.json().catch(() => null);
  const limit = LIMIT_OF[body?.action];
  if (!limit) return bad('action');

  const wait = waitFor(limit, visitorOf(cookies), { request, getClientAddress });
  if (wait) return json({ error: 'wait' }, { status: 429, headers: { ...headers, 'Retry-After': String(wait) } });

  try {
    const text = await store.currentText(fetch, langOf(body.lang));
    // An answer belongs to the words that were on the screen.
    if (!text || String(body.text) !== text.id) return bad('changed', 409);
    let extra: Record<string, unknown> = {};

    switch (body.action) {
      case 'sign': {
        const name = cleanName(body.name);
        if (!name) return bad('name');
        await store.sign(fetch, seatVisitor(cookies, url), text, name);
        break;
      }
      case 'withdraw': {
        const visitor = visitorOf(cookies);
        if (visitor) await store.withdraw(fetch, visitor, text);
        break;
      }
      case 'no': {
        const nos = readNos(body.no);
        if (!nos) return bad('point');
        await store.answerNo(fetch, seatVisitor(cookies, url), text, nos);
        break;
      }
      case 'offer': {
        const o = readOffer(body.offer, text.parts);
        if (!o) return bad('offer');
        await store.offer(fetch, seatVisitor(cookies, url), text, o);
        break;
      }
      case 'judge': {
        if (typeof body.say !== 'boolean' || typeof body.hear !== 'boolean') return bad('both');
        const tally = await store.judge(fetch, seatVisitor(cookies, url), text, String(body.offer), body.say, body.hear);
        if (!tally) return bad('offer', 404);
        return json({ tally }, { headers });
      }
      case 'say': {
        const words = cleanOwn(body.words);
        if (!amanaAiIsOpen() || words.length < 3) return bad('words');
        await store.keepSaying(fetch, text, words, Array.isArray(body.no) ? body.no.filter(isPoint) : []);
        extra = { kept: true };
        break;
      }
    }
    return json({ ...(await view(fetch, text.lang, visitorOf(cookies))), ...extra }, { headers });
  } catch (e) {
    if (!(e instanceof store.AmanaError)) console.error('[amana] write failed:', (e as Error)?.message);
    return bad('down', 503);
  }
};

export const OPTIONS: RequestHandler = async ({ request }) => new Response(null, { status: 204, headers: cors(request) });
