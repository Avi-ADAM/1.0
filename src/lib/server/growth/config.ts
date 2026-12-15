/**
 * Lev Growth Agent configuration (docs/inprogress/PLAN_GROWTH_AGENT.md §8).
 *
 *   GROWTH_STORE         `strapi` keeps the pipeline in the `growth-prospect`
 *                        collection (§10.1). `file` — or unset — keeps it in
 *                        one JSON file under GROWTH_STATE_DIR.
 *   GROWTH_STATE_DIR     the file store's directory. With no Strapi store and
 *                        no directory the module is OFF and says so; it never
 *                        pretends to keep records in a container that may
 *                        vanish (same rule as TRANSLATE_STATE_DIR).
 *   GROWTH_PROJECT_ID    the rikma whose members operate it. Defaults to the
 *                        central rikma (DEMO_CENTRAL_PROJECT_ID, else '1').
 *   GROWTH_OPERATOR_IDS  optional comma list that narrows it further to named
 *                        members of that rikma. It can never widen it.
 */

import { env } from '$env/dynamic/private';
import { DEFAULT_CENTRAL_PROJECT_ID } from '$lib/server/siteReport';

export function growthStateDir(): string {
  return String(env.GROWTH_STATE_DIR ?? '').trim();
}

export type GrowthStoreKind = 'strapi' | 'file';

/** Where the pipeline is kept, or null when the module is off. */
export function growthStoreKind(): GrowthStoreKind | null {
  const kind = String(env.GROWTH_STORE ?? '').trim().toLowerCase();
  if (kind === 'strapi') return 'strapi';
  return growthStateDir() ? 'file' : null;
}

export function growthProjectId(): string {
  return String(env.GROWTH_PROJECT_ID || env.DEMO_CENTRAL_PROJECT_ID || DEFAULT_CENTRAL_PROJECT_ID).trim();
}

/**
 * Whose list a call works on (§13). `null` is the platform team's own pipeline —
 * no projectId, or the growth rikma's — and any other id is that rikma's list of
 * possible customers. Every gate, action and store read goes through this one
 * function, so they cannot disagree about which list an id means.
 */
export function growthScope(projectId: unknown): string | null {
  const pid = String(projectId ?? '').trim();
  return !pid || pid === growthProjectId() ? null : pid;
}

export function growthOperatorIds(): string[] {
  return String(env.GROWTH_OPERATOR_IDS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}
