/**
 * The partner-invite engine bound to a fetch and a language, for callers with
 * no action context (the queue's cron). Actions pass their own `strapi`.
 */
import { invitePartnerToOpenEntities } from '../matching/engine';
import type { InviteEngine } from './people';

export function discoveryEngine(fetchFn: typeof fetch, lang?: string | null): InviteEngine {
  return async (email, targets, projectName, meta) => {
    const { strapiClient } = await import('../actions/index.js');
    return invitePartnerToOpenEntities(email, targets, projectName, {
      strapi: strapiClient,
      fetch: fetchFn,
      lang: lang || undefined,
      ...meta
    });
  };
}
