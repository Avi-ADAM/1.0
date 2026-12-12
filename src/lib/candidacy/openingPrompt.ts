import { writable } from 'svelte/store';

/**
 * Which candidacy the opening-message dialog is asking about, if any.
 *
 * Applying often removes the card the button was on (the feed drops an
 * opening once you asked for it), so the dialog cannot live in that card: it
 * is hosted once in the root layout (`OpeningMessageHost`) and opened from here.
 */
export type OpeningPrompt = {
  kind: 'ask' | 'askm';
  id: string;
  name?: string;
  projectName?: string;
};

export const openingPrompt = writable<OpeningPrompt | null>(null);

/**
 * The candidacy a successful apply/propose/nominate action left on the table,
 * or null when there is none to write on: a repeat call that returned the
 * standing Ask, a solo rikma that assigned at once, a resource that was
 * finalized on the spot, or a wish need (no rikma — that path has its own
 * proposal thread).
 */
export function candidacyFrom(result: any): { kind: 'ask' | 'askm'; id: string } | null {
  if (!result?.success) return null;
  const d = result.data ?? {};
  if (d.alreadyApplied || d.solo || d.autoFinalized) return null;
  if (d.askId) return { kind: 'ask', id: String(d.askId) };
  if (d.askmId) return { kind: 'askm', id: String(d.askmId) };
  return null;
}

/** Open the dialog for what `result` created; does nothing when it created nothing. */
export function promptOpening(result: any, meta: { name?: string; projectName?: string } = {}): boolean {
  const c = candidacyFrom(result);
  if (!c) return false;
  openingPrompt.set({ ...c, ...meta });
  return true;
}
