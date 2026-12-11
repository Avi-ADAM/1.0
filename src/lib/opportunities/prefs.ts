/**
 * What a member seeks and offers (`api::discovery-pref`,
 * docs/inprogress/PLAN_DISCOVERY_NETWORK.md §3.2), cleaned before it is stored.
 * Their own agent reads it through `getDiscoveryPrefsTool`, so it is plain
 * text the member wrote, capped, with hidden characters removed.
 *
 * Pure: the page and the action both use it.
 */
import { cleanText, COMPENSATIONS, type Compensation } from './normalize';

export const DISCOVERY_MODES = ['off', 'passive', 'active'] as const;
export type DiscoveryMode = (typeof DISCOVERY_MODES)[number];

export const PREF_LIMITS = { text: 1000, perWeekMin: 1, perWeekMax: 50 } as const;
export const DEFAULT_PER_WEEK = 5;

export interface DiscoveryPrefsInput {
  mode?: unknown;
  seeking?: unknown;
  offering?: unknown;
  compensationAccept?: unknown;
  maxPerWeek?: unknown;
  externalSearch?: unknown;
}

export interface CleanDiscoveryPrefs {
  mode: DiscoveryMode;
  seeking: string;
  offering: string;
  compensationAccept: Compensation[];
  maxPerWeek: number;
  externalSearch: boolean;
}

export function normalizeDiscoveryPrefs(input: DiscoveryPrefsInput | null | undefined): CleanDiscoveryPrefs {
  const i = input ?? {};
  const seeking = cleanText(i.seeking, PREF_LIMITS.text);
  const offering = cleanText(i.offering, PREF_LIMITS.text);
  const accept = Array.isArray(i.compensationAccept)
    ? COMPENSATIONS.filter((c) => c !== 'unknown' && (i.compensationAccept as unknown[]).includes(c))
    : [];
  const n = Math.floor(Number(i.maxPerWeek));
  const maxPerWeek = Number.isFinite(n)
    ? Math.min(PREF_LIMITS.perWeekMax, Math.max(PREF_LIMITS.perWeekMin, n))
    : DEFAULT_PER_WEEK;
  // Off unless the member said otherwise. "active" (the platform may look for
  // them, stage 4) is accepted but nothing acts on it yet.
  const mode: DiscoveryMode = (DISCOVERY_MODES as readonly unknown[]).includes(i.mode)
    ? (i.mode as DiscoveryMode)
    : 'off';
  return { mode, seeking, offering, compensationAccept: accept, maxPerWeek, externalSearch: i.externalSearch === true };
}
