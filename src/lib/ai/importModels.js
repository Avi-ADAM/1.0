/**
 * The models that draft a rikma from a business's site or description
 * (`/api/analyze-business`), strongest first. Shared by the server chain
 * (`createImportModelChain` in src/mastra/lib/createModel.ts) and the import
 * screens, which name the model so an owner knows what wrote their draft — and
 * can choose their own agent over MCP instead.
 *
 * Measured 2026-12-01 on the project's key, which is on Google's FREE tier
 * (Pro models answer 429 "check your plan"):
 *  - gemini-4-hydrogen — the one Gemini 4 model on the free tier (since
 *    2026-11-12); answered 503 "high demand" on every try that day.
 *    Later the same day it answered in ~3s with the best Hebrew of the lot.
 *  - gemini-3.8-flash — left OUT: when busy its 503 took up to 68s to come
 *    back, which stalls the whole chain while the owner waits; free tier is
 *    also reportedly ~20 requests a day per project.
 * Each import spends two calls, and the chain falls through to the fast chat
 * chain (3-flash-preview ~4s, 3.1-flash-lite, …) on any 503 / 429, so a busy
 * Hydrogen costs a few seconds, never the owner's draft.
 *
 * `IMPORT_GEMINI_MODELS` (comma-separated ids) overrides the list on the VPS
 * without a deploy; the screens keep showing these labels.
 */

/** @type {readonly { id: string, label: string }[]} */
export const IMPORT_MODELS = [
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen' },
  // The fallback the screens name: the chat chain's first model.
  { id: 'gemini-3-flash-preview', label: 'Gemini 3 Flash' }
];

/** "Gemini 4 Hydrogen" — the model the screens name as the draft's author. */
export const IMPORT_MODEL_LABEL = IMPORT_MODELS[0].label;
/** "Gemini 3 Flash" — named as the fallback when the first is busy. */
export const IMPORT_MODEL_FALLBACK_LABEL = IMPORT_MODELS[1].label;
