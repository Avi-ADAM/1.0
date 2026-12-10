/**
 * The model behind `ensureReasons`: Gemini Flash-Lite first, Groq as a
 * fallback — the same ladder as the concierge's rephrase. Null when neither is
 * configured, and then no reason is written.
 */
import { Agent } from '@mastra/core/agent';
import {
  createGoogleModel,
  createGroqModel,
  hasGoogleModelConfig,
  hasGroqModelConfig
} from '../../../mastra/lib/createModel';
import { REASON_SYSTEM, type Generate } from './reason';

let cached: Generate | null | undefined;

export function reasonModel(apiKey?: string): Generate | null {
  if (cached !== undefined) return cached;
  let model;
  try {
    if (hasGoogleModelConfig(apiKey)) model = createGoogleModel(apiKey, 'gemini-flash-lite-latest');
    else if (hasGroqModelConfig()) model = createGroqModel();
  } catch (e) {
    console.warn('[opportunities] reason model unavailable:', (e as Error)?.message);
  }
  if (!model) return (cached = null);
  const agent = new Agent({ id: 'OpportunityReasonAgent', name: 'OpportunityReasonAgent', instructions: REASON_SYSTEM, model });
  // The system prompt is the agent's own instructions; only the prompt travels per call.
  cached = async (_system, user) => {
    const res = await agent.generate([{ role: 'user', content: user }]);
    return res?.text ?? '';
  };
  return cached;
}
