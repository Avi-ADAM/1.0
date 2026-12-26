/**
 * The AI beside "how do you say it?" on the Amana's page.
 *
 * It has a key of its own, `AMANA_AI_KEY`, and never falls back to the site's
 * GEMINI_API_KEY: what people write here is what they think about war and
 * coercion, and on Gemini's free tier Google may use it and people may read it
 * (https://ai.google.dev/gemini-api/terms). Set it only to a key of a paid project.
 * Without it this part of the page is not there.
 *
 * Nothing written here is stored or logged.
 */
import { Agent } from '@mastra/core/agent';
import { env } from '$env/dynamic/private';
import { createGoogleModel } from '../../../mastra/lib/createModel';
import { Governor } from '$lib/server/translation/governor';
import { checkAnswer, promptFor, type Compared } from '$lib/amana/compare';
import type { Part } from '$lib/amana/base';

const key = () => (env.AMANA_AI_KEY ?? '').trim();
export const amanaAiIsOpen = (): boolean => key() !== '';
export const AMANA_AI_TIMEOUT_MS = 20_000;

/** The ceiling for the whole site. In memory: a restart begins the day again. */
let governor: Governor | null = null;
const daily = () => Math.max(0, Number(env.AMANA_AI_DAILY || 200) || 0);
export function mayCompare(): boolean {
  governor ??= new Governor({ rpm: 30, rpd: daily(), onDemandShare: 1 });
  return governor.spend('onDemand').ok;
}

export function readJson(raw: string): unknown {
  const s = raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1);
  return JSON.parse(s);
}

export async function amanaCompare(text: string, parts: Part[], apiKey = key(), modelId = env.AMANA_AI_MODEL || 'gemini-3-flash-preview'): Promise<Compared> {
  const agent = new Agent({
    id: 'AmanaCompareAgent',
    name: 'AmanaCompareAgent',
    instructions: promptFor(parts),
    model: createGoogleModel(apiKey, modelId, { timeoutMs: AMANA_AI_TIMEOUT_MS })
  });
  const result = await agent.generate([{ role: 'user', content: `THEIR TEXT, as a JSON string:\n${JSON.stringify(text)}` }]);
  return checkAnswer(readJson(result?.text ?? ''), text, parts);
}
