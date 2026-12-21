/**
 * POST /api/vision-preview — the /vision page's "see your idea as a rikma".
 *
 * Body: { text, lang?, website? }. A visitor with no account describes their
 * idea; one model call drafts the starter boards business onboarding uses
 * (`generateSeedPlan`), and `boardsToVisionPreview` cuts them down to the few
 * rows a landing page shows. Nothing is stored and nothing is created — the
 * full draft is what signing up (or an agent's prepareSignup) is for.
 *
 * Public, and it spends a model call, so it is the most guarded door on the
 * site's marketing pages:
 *  - text is 60–1500 characters (enough to describe an idea, not a document);
 *  - `website` is a honeypot — a form field people never see, which bots fill;
 *  - each address gets 3 tries an hour and 10 a day, and the whole site 200 a
 *    day, after which the page points at signing up or an AI agent instead.
 * The limiters are in-process: /api runs as one container on the VPS (the
 * browser's /api calls are routed there), so they hold across visitors.
 *
 * The text is untrusted data; the seed prompt fences it and says so, and the
 * reply is parsed into plain rows, never rendered as markup.
 *
 * `mode: 'exhibit'` is the fair kiosk (/exhibit, PLAN_EXHIBITION_MODE §2.1):
 * every visitor there shares one address, so a request that carries the
 * kiosk pass cookie (`$lib/server/exhibit/pass`) skips the per-address limits
 * for a quota of its own, and may be as short as a visitor's "a repair café".
 * Without the pass, `exhibit` is refused outright — the public rules are not
 * loosened for anyone else, and the kiosk answers from its templates.
 *
 * `mode: 'play'` is the same story as a public page (/play, PLAN_EXHIBITION_MODE
 * §10): a visitor's own words always go to the assistant, as at the stand —
 * short texts, the kiosk's one-draft stream — but each address has a quota of
 * its own (10 an hour, 30 a day) and /play as a whole one more (800 a day),
 * apart from /vision's, so a busy /vision day does not switch /play's
 * assistant off and the reverse. Over a quota the page answers from its
 * nearest ready idea, as the kiosk does on a refusal.
 */

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { generateSeedPlan } from '$lib/server/planning/seedPlan.js';
import { boardsToVisionPreview, isEmptyPreview, type VisionPreview } from '$lib/vision/preview';
import { RateLimiter, callerKey } from '$lib/server/translation/rateLimit';
import { EXHIBIT_COOKIE, isExhibitPass } from '$lib/server/exhibit/pass';
import type { createModelChain as CreateModelChain } from '../../../mastra/lib/createModel';
import { clientAddressOf } from '$lib/server/clientAddress';

// Not exported: a +server module may export only its handlers.
const MIN_TEXT = 60;
const MAX_TEXT = 1500;

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const PER_HOUR = 3;
const PER_DAY = 10;
const SITE_PER_DAY = 200;

/** "a repair café": a visitor's idea may be a couple of words. */
const EXHIBIT_MIN_TEXT = 3;
const PLAY_PER_HOUR = 10;
const PLAY_PER_DAY = 30;
const PLAY_SITE_PER_DAY = 800;
const EXHIBIT_PER_HOUR = 60;
const EXHIBIT_PER_DAY = 400;

/*
 * The page's point is the split each mission starts with, which needs hours
 * and a rate on every mission. Onboarding's planner may leave them empty; here
 * a rough estimate is the whole demonstration, and the page labels it as one.
 */
const PREVIEW_RULE = `## This draft is a quick public preview
Every "mission" row MUST carry "nhours" (a realistic total estimate) and
"valph" (a typical hourly rate for that kind of work, in the currency usual
for the language of the text). They are rough illustrations the founder will
edit, so estimate rather than leave them empty.`;

/* The kiosk shows the draft as a few knots around one idea, on a big screen. */
const EXHIBIT_RULE = `## This draft is shown on an art-fair kiosk
The text is a visitor's short idea, often only a few words. Draft one small
board: 3 to 5 "mission" rows, 2 or 3 "resource" rows and exactly 1 "product"
row. Every name is 2 to 5 words, in the language of the text.
The "product" row is what this rikma gives the world - what a customer buys,
books or joins (a book, a ticket, a workshop, a subscription). It MUST carry
"price": a realistic price for one unit, in Israeli shekels, even though the
text names none - it is an illustration the visitor will edit. Leave the
product out only when the idea truly offers nothing to anyone.`;

const perAddress = new RateLimiter();
const site = new RateLimiter({ maxKeys: 10 });
const exhibit = new RateLimiter({ maxKeys: 4 });
const playPerAddress = new RateLimiter();
const HEADERS = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };

function refuse(reason: string, status: number, retryAfterMs = 0) {
  const headers: Record<string, string> = { ...HEADERS };
  if (retryAfterMs) headers['Retry-After'] = String(Math.ceil(retryAfterMs / 1000));
  return json({ ok: false, reason }, { status, headers });
}

export const POST: RequestHandler = async ({ request, getClientAddress, cookies }) => {
  let body: { text?: unknown; website?: unknown; mode?: unknown };
  try {
    body = await request.json();
  } catch {
    return refuse('bad-request', 400);
  }

  // A filled honeypot gets the same answer as a too-short text: nothing to probe.
  if (typeof body.website === 'string' && body.website.trim()) return refuse('too-short', 400);

  const isKiosk = body.mode === 'exhibit';
  if (isKiosk && !isExhibitPass(cookies.get(EXHIBIT_COOKIE))) return refuse('no-pass', 403);
  const isPlay = body.mode === 'play';
  // Both are the story's short-idea draft; they differ only in whose quota pays.
  const isExhibit = isKiosk || isPlay;

  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (text.length < (isExhibit ? EXHIBIT_MIN_TEXT : MIN_TEXT)) return refuse('too-short', 400);
  if (text.length > MAX_TEXT) return refuse('too-long', 400);

  if (isPlay) {
    const who = callerKey(undefined, clientAddressOf({ request, getClientAddress }));
    const hour = playPerAddress.take(`h:${who}`, PLAY_PER_HOUR, HOUR);
    if (!hour.ok) return refuse('rate-limited', 429, hour.retryAfterMs);
    const day = playPerAddress.take(`d:${who}`, PLAY_PER_DAY, DAY);
    if (!day.ok) return refuse('rate-limited', 429, day.retryAfterMs);
    const all = site.take('play:all', PLAY_SITE_PER_DAY, DAY);
    if (!all.ok) return refuse('busy', 429, all.retryAfterMs);
  } else if (isKiosk) {
    const hour = exhibit.take('exhibit:h', EXHIBIT_PER_HOUR, HOUR);
    if (!hour.ok) return refuse('busy', 429, hour.retryAfterMs);
    const day = exhibit.take('exhibit:d', EXHIBIT_PER_DAY, DAY);
    if (!day.ok) return refuse('busy', 429, day.retryAfterMs);
  } else {
    const who = callerKey(undefined, clientAddressOf({ request, getClientAddress }));
    const hour = perAddress.take(`h:${who}`, PER_HOUR, HOUR);
    if (!hour.ok) return refuse('rate-limited', 429, hour.retryAfterMs);
    const day = perAddress.take(`d:${who}`, PER_DAY, DAY);
    if (!day.ok) return refuse('rate-limited', 429, day.retryAfterMs);
    const all = site.take('vision:all', SITE_PER_DAY, DAY);
    if (!all.ok) return refuse('busy', 429, all.retryAfterMs);
  }

  const [{ Agent }, { createModelChain }] = await Promise.all([
    import('@mastra/core/agent'),
    import('../../../mastra/lib/createModel')
  ]);

  const draft = async (chain: ReturnType<typeof createModelChain>): Promise<VisionPreview> => {
    const seed = await generateSeedPlan(text, async (system, user) => {
      const agent = new Agent({
        id: 'VisionPreviewPlanner',
        name: 'VisionPreviewPlanner',
        instructions: `${system}\n\n${PREVIEW_RULE}${isExhibit ? `\n\n${EXHIBIT_RULE}` : ''}`,
        model: chain
      });
      const result = await agent.generate([{ role: 'user', content: user }]);
      return result.text ?? '';
    }, { minLength: isExhibit ? EXHIBIT_MIN_TEXT : MIN_TEXT });
    return boardsToVisionPreview(seed.boards);
  };

  if (isExhibit) return exhibitStream(draft, createModelChain);

  const preview = await draft(createModelChain());
  if (isEmptyPreview(preview)) return refuse('empty', 422);

  return json({ ok: true, preview }, { headers: HEADERS });
};

/*
 * The kiosk shows ONE draft and never swaps it: a second, different draft
 * replacing the first while the visitor reads it was confusing (other missions,
 * a product that vanished). So it is one call on one chain — the lite models
 * first, which answer in a few seconds and answer well for a short idea, then
 * the flash model only when both lite ones fail — each model with its own
 * deadline so a hung one costs seconds, not a minute.
 *
 * The answer stays NDJSON (`{ ok, stage, preview }`, or `{ ok:false,
 * stage:'done' }`) so a kiosk tab opened before this deploy still reads it.
 * `X-Accel-Buffering: no` keeps nginx from holding the line back.
 */
const EXHIBIT_MODELS = ['gemini-3.1-flash-lite', 'gemini-flash-lite-latest', 'gemini-3-flash-preview'] as const;
const EXHIBIT_MODEL_TIMEOUT_MS = 6_000;

type ChainFactory = typeof CreateModelChain;

function exhibitStream(
  draft: (chain: ReturnType<ChainFactory>) => Promise<VisionPreview>,
  createModelChain: ChainFactory
): Response {
  const enc = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (line: object) => {
        try {
          controller.enqueue(enc.encode(JSON.stringify(line) + '\n'));
        } catch {
          /* the kiosk went away */
        }
      };
      let preview: VisionPreview | null = null;
      try {
        const p = await draft(
          createModelChain(undefined, {
            geminiModels: EXHIBIT_MODELS,
            timeoutMs: EXHIBIT_MODEL_TIMEOUT_MS,
            maxRetries: 0,
            geminiOnly: true
          })
        );
        preview = isEmptyPreview(p) ? null : p;
      } catch (e) {
        console.warn('[vision-preview] exhibit draft failed:', e instanceof Error ? e.message : e);
      }
      send(preview ? { ok: true, stage: 'draft', preview } : { ok: false, stage: 'done', reason: 'empty' });
      try {
        controller.close();
      } catch {
        /* already closed */
      }
    }
  });
  return new Response(body, {
    headers: { ...HEADERS, 'Content-Type': 'application/x-ndjson; charset=utf-8', 'X-Accel-Buffering': 'no' }
  });
}
