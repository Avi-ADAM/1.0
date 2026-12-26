/**
 * POST {text, lang, words} → how a person's own words stand beside each line of the
 * Amana's base ($lib/amana/compare). 404 while there is no AMANA_AI_KEY. The words
 * are not stored and not logged; keeping them is a separate step the person takes.
 */
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { cleanOwn } from '$lib/amana/base';
import { cors, fromThePage, visitorOf, waitFor } from '$lib/server/amana/http';
import { amanaIsOpen, currentText } from '$lib/server/amana/store';
import { amanaAiIsOpen, amanaCompare, mayCompare } from '$lib/server/ai/amanaCompare';

export const POST: RequestHandler = async ({ request, fetch, cookies, url, getClientAddress }) => {
  const headers = cors(request);
  const bad = (why: string, status: number) => json({ error: why }, { status, headers });
  if (!amanaIsOpen() || !amanaAiIsOpen()) return bad('off', 404);
  if (!fromThePage(request, url)) return bad('origin', 403);
  const body = await request.json().catch(() => null);
  const words = cleanOwn(body?.words);
  if (words.length < 3) return bad('words', 400);
  const wait = waitFor('compare', visitorOf(cookies), { request, getClientAddress });
  if (wait) return json({ error: 'wait' }, { status: 429, headers: { ...headers, 'Retry-After': String(wait) } });
  try {
    const text = await currentText(fetch, 'he');
    if (!text || String(body.text) !== text.id) return bad('changed', 409);
    if (!mayCompare()) return bad('spent', 429);
    return json(await amanaCompare(words, text.parts), { headers });
  } catch (e) {
    // The error's name and not its message: a provider can quote the prompt back in it.
    console.error('[amana] compare failed:', (e as Error)?.name);
    return bad('failed', 502);
  }
};

export const OPTIONS: RequestHandler = async ({ request }) => new Response(null, { status: 204, headers: cors(request) });
