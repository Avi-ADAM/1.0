// src/lib/server/webhooks/questionEvents.ts
//
// What a connected site hears about a decision it brought to the rikma
// (docs/HOWTO_CONNECT_SITE.md):
//
//   decision.countered — a member put another version on the table
//   decision.decided   — the rikma decided, by its last signature or by silence
//
// Same delivery as every other webhook (dispatch.ts: signed, retried, bounded),
// same rule that nothing here may fail or slow the vote. `data` is exactly what
// GET …/decisions/{externalId} answers. It says how many said yes, never who,
// and goes only to a key that may read decisions.

import { DECISIONS_CREATE_SCOPE, DECISIONS_READ_SCOPE } from '$lib/decision/scopes';
import type { QuestionView, Run } from '$lib/server/decision/question';
import { deliver } from './dispatch.js';
import { getWebhookTargets, wants } from './targets.js';

export type QuestionWebhookEvent = 'decision.countered' | 'decision.decided';

/** Never throws. */
export async function tellSite(
  event: QuestionWebhookEvent,
  projectId: string,
  view: QuestionView,
  run: Run,
  fetchFn: typeof globalThis.fetch = globalThis.fetch
): Promise<void> {
  try {
    const strapi = { execute: (qid: string, vars: any) => run(qid, vars) };
    const targets = (await getWebhookTargets(projectId, strapi, fetchFn)).filter(
      (t) => wants(t, event) && (t.scopes.includes(DECISIONS_CREATE_SCOPE) || t.scopes.includes(DECISIONS_READ_SCOPE))
    );
    if (!targets.length) return;
    const body = JSON.stringify({ event, at: new Date().toISOString(), projectId, data: view });
    const deliveryId = `decision-${view.decisionId}-${event}-${view.round}`;
    await Promise.all(targets.map((t) => deliver(t, body, event, deliveryId, fetchFn)));
  } catch (e) {
    console.warn('[webhooks] decision event not sent:', { event, decisionId: view.decisionId, error: (e as Error)?.message });
  }
}
