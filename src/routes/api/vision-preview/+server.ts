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
 */

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { generateSeedPlan } from '$lib/server/planning/seedPlan.js';
import { boardsToVisionPreview, isEmptyPreview, type VisionPreview } from '$lib/vision/preview';
import { RateLimiter, callerKey } from '$lib/server/translation/rateLimit';
import { EXHIBIT_COOKIE, isExhibitPass } from '$lib/server/exhibit/pass';
import type { createModelChain as CreateModelChain } from '../../../mastra/lib/createModel';

// Not exported: a +server module may export only its handlers.
const MIN_TEXT = 60;
const MAX_TEXT = 1500;

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const PER_HOUR = 3;
const PER_DAY = 10;
const SITE_PER_DAY = 200;

const EXHIBIT_MIN_TEXT = 8;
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
row. Every name is 2 to 5 words, in the language of the text.`;

const perAddress = new RateLimiter();
const site = new RateLimiter({ maxKeys: 10 });
const exhibit = new RateLimiter({ maxKeys: 4 });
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

  const isExhibit = body.mode === 'exhibit';
  if (isExhibit && !isExhibitPass(cookies.get(EXHIBIT_COOKIE))) return refuse('no-pass', 403);

  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (text.length < (isExhibit ? EXHIBIT_MIN_TEXT : MIN_TEXT)) return refuse('too-short', 400);
  if (text.length > MAX_TEXT) return refuse('too-long', 400);

  if (isExhibit) {
    const hour = exhibit.take('exhibit:h', EXHIBIT_PER_HOUR, HOUR);
    if (!hour.ok) return refuse('busy', 429, hour.retryAfterMs);
    const day = exhibit.take('exhibit:d', EXHIBIT_PER_DAY, DAY);
    if (!day.ok) return refuse('busy', 429, day.retryAfterMs);
  } else {
    const who = callerKey(undefined, getClientAddress());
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
 * The kiosk cannot hold a visitor for the 20+ seconds a full draft may take
 * (a busy Gemini model sometimes hangs for a minute before failing). So two
 * drafts start together: a quick one on the lite models only, with a short
 * deadline, and the full one on the whole chain, each model with its own
 * deadline. The answer is NDJSON — one `{ ok, stage, preview }` line per
 * draft as it lands, then `{ ok:false, stage:'done' }` if neither did — so the
 * kiosk shows the quick draft at once and swaps in the full one when it comes.
 * `X-Accel-Buffering: no` keeps nginx from holding the first line back.
 */
const QUICK_MODELS = ['gemini-3.1-flash-lite', 'gemini-flash-lite-latest'] as const;
const QUICK_TIMEOUT_MS = 7_000;
const FULL_MODEL_TIMEOUT_MS = 15_000;

type ChainFactory = typeof CreateModelChain;

function exhibitStream(
  draft: (chain: ReturnType<ChainFactory>) => Promise<VisionPreview>,
  createModelChain: ChainFactory
): Response {
  const enc = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      let fullSent = false;
      let anySent = false;
      const send = (line: object) => {
        try {
          controller.enqueue(enc.encode(JSON.stringify(line) + '\n'));
        } catch {
          /* the kiosk went away */
        }
      };
      const settle = (p: Promise<VisionPreview>) =>
        p.then(
          (preview) => (isEmptyPreview(preview) ? null : preview),
          (e) => {
            console.warn('[vision-preview] exhibit draft failed:', e instanceof Error ? e.message : e);
            return null;
          }
        );

      const quick = settle(
        draft(createModelChain(undefined, { geminiModels: QUICK_MODELS, timeoutMs: QUICK_TIMEOUT_MS, maxRetries: 0, geminiOnly: true }))
      ).then((preview) => {
        // A full draft that beat the quick one is the better answer; say nothing.
        if (preview && !fullSent) {
          anySent = true;
          send({ ok: true, stage: 'quick', preview });
        }
      });
      const full = settle(draft(createModelChain(undefined, { timeoutMs: FULL_MODEL_TIMEOUT_MS }))).then((preview) => {
        if (preview) {
          fullSent = anySent = true;
          send({ ok: true, stage: 'full', preview });
        }
      });

      await Promise.all([quick, full]);
      if (!anySent) send({ ok: false, stage: 'done', reason: 'empty' });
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
