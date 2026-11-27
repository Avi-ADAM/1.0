// The shadow comparison (T2 / A3): what the signed chain projects for a rikma
// against what Strapi says now. Pure — the browser session
// ($lib/client/spaceShadow.svelte) feeds it, and the telemetry line is built
// from its result. Moved out of SpaceProjectionShadow.svelte in F1
// (PLAN_S2_SUPPORTED_SERVER) unchanged.

import type { ConsentEvent } from './event';
import type { ProjectState } from './projection';
import type { ShadowMismatch } from './shadowTelemetry';
import { freshTimerIds, compareTimers } from './timerShadow';
import { amendedPaths, compareSettings } from './settingsShadow';
import type { AmendPath, AmendValue } from './specs/projectAmend';

export type ShadowStatus = 'unsigned' | 'signed' | 'unverified';

export type ShadowComparison = {
  status: ShadowStatus;
  compared: number;
  mismatches: ShadowMismatch[];
};

export type StrapiSide = {
  /** each member's balance IN THIS RIKMA, in agorot ($lib/consent/rikmaBalances) */
  balances: Map<string, number>;
  /** closed-interval ms of the fresh timers on the chain */
  timers: Map<string, number>;
  /** the rikma's settings in the chain's vocabulary; null = not read */
  settings: Map<AmendPath, AmendValue> | null;
};

const EMPTY: ShadowComparison = { status: 'unsigned', compared: 0, mismatches: [] };

/**
 * Only members present on BOTH sides are compared: the chain legitimately
 * starts empty and fills as signed events flow. Balances: the projection holds
 * bigint agorot (D-12), Strapi's export arrives already rounded to agorot.
 */
export function compareShadow(
  projection: ProjectState | null,
  events: Iterable<ConsentEvent> | readonly ConsentEvent[],
  strapi: StrapiSide | null
): ShadowComparison {
  const list = Array.isArray(events) ? (events as readonly ConsentEvent[]) : [...events];
  if (!projection || list.length === 0 || !strapi) return EMPTY;

  let compared = 0;
  const mismatches: ShadowMismatch[] = [];
  for (const [member, agorot] of projection.balances) {
    const s = strapi.balances.get(member);
    if (s === undefined) continue; // not a member of this rikma in Strapi
    compared++;
    if (BigInt(s) !== agorot) {
      mismatches.push({ kind: 'balance', member, chain: String(agorot), strapi: String(s) });
    }
  }

  // Timers (A2 batch 2): only those opened on the chain — see timerShadow.ts.
  const t = compareTimers(projection.timers, freshTimerIds(list), strapi.timers);
  compared += t.compared;
  mismatches.push(...t.mismatches);

  // Settings (A2b P4): only the paths the chain has amended — settingsShadow.ts.
  const st = compareSettings(projection.settings, strapi.settings, amendedPaths(list));
  compared += st.compared;
  mismatches.push(...st.mismatches);

  return { status: mismatches.length === 0 ? 'signed' : 'unverified', compared, mismatches };
}

/** The genesis export's shekel balances, rounded to agorot, keyed by member id. */
export function exportBalancesToAgorot(
  members: ReadonlyArray<{ id: string | number; hervachti?: number | null }>
): Map<string, number> {
  const m = new Map<string, number>();
  for (const row of members) {
    if (typeof row.hervachti === 'number') m.set(String(row.id), Math.round(row.hervachti * 100));
  }
  return m;
}
