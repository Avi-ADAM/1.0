/**
 * Prompt-injection screen for the chat bot's incoming message.
 *
 * One detector call per turn, on the newest user message only — never the
 * whole history (Mastra's detector checks every message by default, which is
 * one LLM call per message).
 *
 * The switch is `PROMPT_GUARD`, read by the route and passed in here:
 *   - `off`   (default, also any unknown value) — no call, no cost.
 *   - `log`   — screen and log what would have been blocked; the bot still answers.
 *   - `block` — a flagged message gets a fixed reply and never reaches the agents.
 * Start in `log` and read the `[promptGuard]` lines before turning on `block`:
 * Hebrew/Arabic false positives are the thing to watch.
 *
 * Fails open: a detector error, timeout or missing model lets the message through.
 *
 * Two entry points share it: `screenUserMessage` (what the user typed, run by
 * the chat route) and the tool-result guard on the chat agents
 * (src/mastra/lib/toolResultGuard.ts), which screens text other members wrote
 * — forum posts, playbooks, leads — on its way into the model.
 */
import { PromptInjectionDetector } from '@mastra/core/processors';
import type { MastraModelConfig } from '@mastra/core/llm';

export type PromptGuardMode = 'off' | 'log' | 'block';

export function promptGuardMode(raw: string | undefined | null): PromptGuardMode {
  const v = (raw || '').trim().toLowerCase();
  return v === 'log' || v === 'block' ? v : 'off';
}

export interface PromptGuardVerdict {
  /** The detector crossed its threshold. */
  flagged: boolean;
  /** The caller should answer with the fixed reply instead of running the agents. */
  block: boolean;
  reason?: string | null;
  categories?: { type: string; score: number }[] | null;
}

const PASS: PromptGuardVerdict = { flagged: false, block: false };

/** Longest slice of a message sent to the detector. */
export const MAX_SCREENED_CHARS = 4000;
const TIMEOUT_MS = 8000;

/** What the screen needs from a detector — the real one, or a stub in tests. */
export type DetectFn = (text: string) => Promise<{
  flagged: boolean;
  reason?: string | null;
  categories?: { type: string; score: number }[] | null;
} | null>;

/**
 * The real detector, falling through `models` in order. Strategy is always
 * `warn` so it never throws; blocking is decided here.
 *
 * A model error (quota, 503) does not throw either: Mastra reports it as a
 * result with `categories: null`. That is not an answer, so the next model is
 * tried — with one model, a spent quota would silently let everything through.
 */
export function mastraDetector(models: MastraModelConfig | MastraModelConfig[], threshold = 0.8): DetectFn {
  const list = Array.isArray(models) ? models : [models];
  return async (text) => {
    for (const model of list) {
      let seen: Awaited<ReturnType<DetectFn>> = null;
      const detector = new PromptInjectionDetector({
        model,
        threshold,
        strategy: 'warn',
        lastMessageOnly: true,
        onDetection: (e) => {
          seen = {
            flagged: e.flagged,
            reason: e.detectionResult.reason,
            categories: e.detectionResult.categories
          };
        }
      });
      await detector.processInput({
        messages: [
          {
            id: 'prompt-guard',
            role: 'user',
            createdAt: new Date(),
            content: { format: 2, parts: [{ type: 'text', text }] }
          } as any
        ],
        abort: ((reason?: string) => {
          throw new Error(reason || 'aborted');
        }) as (reason?: string) => never
      });
      if (isAnswer(seen)) return seen;
    }
    return null;
  };
}

/** A detector result that came from a model, not a swallowed model error. */
export function isAnswer(r: Awaited<ReturnType<DetectFn>>): r is NonNullable<Awaited<ReturnType<DetectFn>>> {
  return !!r && Array.isArray(r.categories);
}

export function screenUserMessage(
  text: unknown,
  mode: PromptGuardMode,
  detect: DetectFn | null,
  meta: { userId?: string | null; path?: string } = {}
): Promise<PromptGuardVerdict> {
  return screenText(text, mode, detect, { ...meta, source: 'user' });
}

/**
 * The screen itself, for any text: the user's message (`source: 'user'`) or
 * member-written text inside a tool result (`source: 'tool:<name>'`).
 */
export async function screenText(
  text: unknown,
  mode: PromptGuardMode,
  detect: DetectFn | null,
  meta: { userId?: string | null; path?: string; source?: string } = {}
): Promise<PromptGuardVerdict> {
  if (mode === 'off' || !detect) return PASS;
  if (typeof text !== 'string' || !text.trim()) return PASS;

  let result: Awaited<ReturnType<DetectFn>>;
  try {
    result = await Promise.race([
      detect(text.slice(0, MAX_SCREENED_CHARS)),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), TIMEOUT_MS))
    ]);
  } catch (e) {
    console.warn('[promptGuard] detector failed, letting the message through:', (e as Error)?.message);
    return PASS;
  }
  if (!result?.flagged) return PASS;

  console.warn(
    `[promptGuard] flagged source=${meta.source || 'user'} mode=${mode} user=${meta.userId || 'anonymous'} path=${meta.path || ''}`,
    JSON.stringify({ reason: result.reason, categories: result.categories })
  );
  return {
    flagged: true,
    block: mode === 'block',
    reason: result.reason,
    categories: result.categories
  };
}
