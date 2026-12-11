/**
 * The small model behind the discovery texts — the opportunity explanation
 * (reason.ts) and the invitation draft (discovery/draft.ts): Gemini Flash-Lite
 * first, Groq as a fallback, the ladder the concierge's rephrase uses. Null
 * when neither is configured, and then nothing is written.
 */
import { Agent } from '@mastra/core/agent';
import {
  createGoogleModel,
  createGroqModel,
  hasGoogleModelConfig,
  hasGroqModelConfig
} from '../../../mastra/lib/createModel';
import { REASON_SYSTEM, type Generate } from './reason';

const cache = new Map<string, Generate | null>();

/** One cached agent per purpose; its system prompt is the agent's own instructions. */
export function smallModel(id: string, instructions: string, apiKey?: string): Generate | null {
  if (cache.has(id)) return cache.get(id)!;
  let model;
  try {
    if (hasGoogleModelConfig(apiKey)) model = createGoogleModel(apiKey, 'gemini-flash-lite-latest');
    else if (hasGroqModelConfig()) model = createGroqModel();
  } catch (e) {
    console.warn(`[${id}] model unavailable:`, (e as Error)?.message);
  }
  if (!model) {
    cache.set(id, null);
    return null;
  }
  const agent = new Agent({ id, name: id, instructions, model });
  const gen: Generate = async (_system, user) => {
    const res = await agent.generate([{ role: 'user', content: user }]);
    return res?.text ?? '';
  };
  cache.set(id, gen);
  return gen;
}

export function reasonModel(apiKey?: string): Generate | null {
  return smallModel('OpportunityReasonAgent', REASON_SYSTEM, apiKey);
}
