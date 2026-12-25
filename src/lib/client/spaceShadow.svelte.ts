/**
 * The rikma's Space session in the browser — F1 of PLAN_S2_SUPPORTED_SERVER.
 *
 * Until F1 all of this lived inside SpaceProjectionShadow.svelte, so the
 * chain synced only while someone sat on /moach/<id>/split — and nobody did
 * (10 telemetry lines in Axiom, all from 30.10). Now the moach layout acquires
 * a session for its rikma, so every page of the rikma syncs, and the split
 * panel is a view of the same session, never a second one.
 *
 * One session per rikma per tab, reference-counted: the layout holds it while
 * the rikma is open, the panel only reads it. While held it:
 *   - hydrates the replica from IndexedDB and runs startAutoSync (the existing
 *     polling + socket wake-up; no new interval here);
 *   - once synced, signs the settings that matured unsigned (A2b P3) and the
 *     profit splits and finish approvals the server closed unsigned (F3) —
 *     once per page session, the lazy signers keep that;
 *   - once synced, founds the chain if it has no first link, or co-signs a
 *     standing one after checking it (./founding);
 *   - once synced and the genesis matured, signs the member's own project.join
 *     if the chain does not count them yet (F3 batch 4, option B);
 *   - whenever the synced log grows, re-reads Strapi's side (balances in this
 *     rikma, fresh timers, settings) and compares ($lib/consent/shadowCompare);
 *   - when the balances disagree, signs the split money the chain is missing
 *     (settleLazy); the log grows, and the comparison runs again;
 *   - keeps the value ledger where the server's rows stand (ledgerLazySign), and
 *     compares it only once there is nothing left to sign;
 *   - reports each distinct comparison to /api/consent/telemetry (A3) — only
 *     when Strapi's numbers were read for the current log size, since a gap
 *     that is only lag is not a mismatch. sendShadowReport dedupes.
 *
 * The Space is on for every rikma (spaceSyncEnabled). While the server has it
 * switched off, acquire returns null and no request is made.
 */

import { browser } from '$app/env';
import { untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import { openSpace, startAutoSync, spaceSyncEnabled, type SpaceReplica } from '$lib/space/spaceStore.svelte';
import { spaceIdForProject } from '$lib/space/protocol';
import { fetchGenesisExport, genesisStatus } from '$lib/space/genesis';
import { planLazyJoin } from '$lib/consent/specs/joinLazy';
import { shadowSignFromCookie } from './shadowSign';
import { foundRikma } from './founding';
import { sendShadowReport } from './shadowTelemetry';
import { signMaturedSettings } from './settingsLazySign';
import { signMaturedSplits, signMaturedApprovals } from './splitsLazySign';
import { signSettledSplits } from './settleLazySign';
import { bringLedger } from './ledgerLazySign';
import { signReportedHours, signSilentValue } from './splitsLazySign';
import { freshTimerIds } from '$lib/consent/timerShadow';
import { compareShadow, exportBalancesToAgorot, sourcesToTotals, type StrapiSide } from '$lib/consent/shadowCompare';
import { withoutValues } from '$lib/consent/shadowTelemetry';
import type { AmendPath, AmendValue } from '$lib/consent/specs/projectAmend';

/** Strapi's totals for the given timers; empty on any failure (nothing compared). */
async function fetchTimerTotals(projectId: string, ids: string[]): Promise<Map<string, number>> {
  const m = new Map<string, number>();
  if (ids.length === 0) return m;
  try {
    const res = await fetch(`/api/consent/timers/${projectId}?ids=${ids.join(',')}`, {
      credentials: 'include'
    });
    if (!res.ok) return m;
    const body = await res.json();
    for (const t of body.timers ?? []) if (typeof t?.ms === 'number') m.set(String(t.id), t.ms);
  } catch {
    // the balance half still compares
  }
  return m;
}

/** Strapi's settings in the chain's vocabulary; null on any failure (nothing compared). */
async function fetchSettings(projectId: string): Promise<Map<AmendPath, AmendValue> | null> {
  try {
    const res = await fetch(`/api/consent/settings/${projectId}`, { credentials: 'include' });
    if (!res.ok) return null;
    const body = await res.json();
    return body?.current ? new Map(Object.entries(body.current) as [AmendPath, AmendValue][]) : null;
  } catch {
    return null;
  }
}

/** The signed-in member, same convention as shadowSignFromCookie. */
function cookieUserId(): string | null {
  if (!browser) return null;
  return document.cookie.split('; ').find((r) => r.startsWith('id='))?.split('=')[1] ?? null;
}

export type SpaceShadowOptions = {
  /** the rikma's members as the server holds them (the moach layout's memberIds) */
  memberIds?: () => readonly string[] | null | undefined;
};

export class SpaceShadowSession {
  readonly projectId: string;
  readonly replica: SpaceReplica;

  /** Strapi's side of the comparison; null until first read */
  strapi = $state<StrapiSide | null>(null);
  /** the log size `strapi` was read for; -1 = never */
  strapiForEvents = $state(-1);
  /** the rikma's consent clock, from the same read; null until then */
  restimeMs = $state<number | null>(null);

  readonly projection = $derived.by(() => this.replica.projectFor(this.projectId));
  readonly eventCount = $derived.by(() => this.replica.state.eventsById.size);
  readonly comparison = $derived.by(() =>
    compareShadow(this.projection, this.replica.state.eventsById.values(), this.strapi)
  );

  /** The opening state: proposed, signed by, agreed (by signatures or by silence). */
  readonly genesis = $derived.by(() => genesisStatus(this.projection, { restimeMs: this.restimeMs }));

  /** False while Strapi has not been read for the log as it stands — offline, or
   *  a moment after a signature. A gap seen then is lag, not a difference. */
  readonly comparisonIsCurrent = $derived(this.strapiForEvents === this.eventCount);

  #readingFor = -1;
  #joinTried = false;
  #foundingSettled = false;
  #foundingCheckedAt = -1;
  #settledFor = -1;
  #stop: () => void;

  constructor(projectId: string, replica: SpaceReplica, opts: SpaceShadowOptions = {}) {
    this.projectId = projectId;
    this.replica = replica;
    void replica.hydrate();
    this.#stop = $effect.root(() => {
      $effect(() => untrack(() => startAutoSync(replica)));

      // A2b P3 + F3: once the chain is in, sign what matured unsigned.
      $effect(() => {
        if (replica.state.status !== 'synced') return;
        untrack(() => {
          void signMaturedSettings(projectId, replica.state.eventsById.values());
          // F3 batch 1: splits the server applied without a signature.
          void signMaturedSplits(projectId, replica.state.eventsById.values());
          // F3 batch 2: finish/hours approvals closed without a signature.
          void signMaturedApprovals(projectId, replica.state.eventsById.values());
          // V2b: resources and stipends the rikma's clock closed.
          void signSilentValue(projectId, replica.state.eventsById.values());
          // Hours this member reported from outside the site (Telegram, an agent).
          void signReportedHours(projectId, replica.state.eventsById.values());
        });
      });

      // The first link: signed or co-signed by this device. A failed try goes
      // again after the next round; a difference waits for the log to grow.
      $effect(() => {
        if (replica.state.status !== 'synced') return;
        void replica.state.lastSyncAt;
        const at = this.eventCount;
        untrack(() => {
          const me = cookieUserId();
          if (!me || this.#foundingSettled || this.#foundingCheckedAt === at) return;
          void foundRikma(replica, projectId, me).then((outcome) => {
            if (outcome === 'differs') this.#foundingCheckedAt = at;
            else if (outcome !== 'not-now') this.#foundingSettled = true;
          });
        });
      });

      // F3 batch 4 (option B): the joiner signs their own project.join.
      // Once per session; re-checked as the log grows until it has run.
      $effect(() => {
        if (replica.state.status !== 'synced') return;
        void this.eventCount;
        void this.restimeMs; // silence may have closed the genesis
        untrack(() => {
          if (this.#joinTried) return;
          const projection = this.projection;
          if (!this.genesis?.matured) return; // wait: a later sync may bring the genesis
          this.#joinTried = true;
          const job = planLazyJoin({
            projectId,
            myId: cookieUserId(),
            memberIds: opts.memberIds?.() ?? [],
            chainMembers: projection.members,
            genesisMatured: true,
            events: replica.state.eventsById.values()
          });
          if (job) void shadowSignFromCookie(job.spec, job.params);
        });
      });

      // Re-read Strapi whenever the synced log grows. A read that failed is
      // tried again after the next successful round with the relay.
      $effect(() => {
        if (replica.state.status !== 'synced') return;
        void replica.state.lastSyncAt;
        const at = this.eventCount;
        untrack(() => this.#readStrapi(at));
      });

      // A split the server settled moved Strapi's balances and not the chain's.
      // At most once per log size; a signature grows the log and re-checks.
      $effect(() => {
        if (replica.state.status !== 'synced') return;
        const at = this.eventCount;
        const strapi = this.strapi;
        if (!strapi || this.strapiForEvents !== at) return;
        untrack(() => {
          const chain = this.projection?.balances;
          if (!chain || this.#settledFor === at) return;
          if ([...strapi.balances].every(([m, agorot]) => BigInt(agorot) === (chain.get(m) ?? 0n))) return;
          this.#settledFor = at;
          void signSettledSplits(projectId, () => this.projection);
        });
      });

      // A3 telemetry — one line per distinct snapshot.
      $effect(() => {
        if (replica.state.status !== 'synced') return;
        const c = this.comparison;
        if (c.status === 'unsigned') return;
        if (this.strapiForEvents !== this.eventCount) return;
        const report = {
          v: 1 as const,
          pid: projectId,
          events: this.eventCount,
          compared: c.compared,
          mismatches: withoutValues(c.mismatches)
        };
        untrack(() => sendShadowReport(report));
      });
    });
  }

  #readStrapi(at: number): void {
    if (at === 0 || at === this.strapiForEvents || at === this.#readingFor) return;
    this.#readingFor = at;
    const fresh = [...freshTimerIds(this.replica.state.eventsById.values())];
    void Promise.all([
      fetchGenesisExport(this.projectId),
      fetchTimerTotals(this.projectId, fresh),
      fetchSettings(this.projectId),
      bringLedger(this.projectId, cookieUserId(), this.replica)
    ]).then(([exp, timers, settings, ledger]) => {
      if (this.#readingFor === at) this.#readingFor = -1;
      if (!exp.ok) return;
      // A late answer for an older log must not overwrite a newer one.
      if (at < this.strapiForEvents) return;
      this.restimeMs = exp.restimeMs ?? null;
      this.strapi = {
        balances: exportBalancesToAgorot(exp.members),
        timers,
        settings,
        // Right after signing, the gap is lag: the log has grown and is read again.
        value: ledger && ledger.signed === 0 ? sourcesToTotals(ledger.rows) : null,
        held: ledger?.held && ledger.signed === 0 ? sourcesToTotals(ledger.held) : null
      };
      this.strapiForEvents = at;
    });
  }

  /** Tests and release only. */
  destroy(): void {
    this.#stop();
  }
}

type Held = { session: SpaceShadowSession; refs: number };
// Reactive, so a view that looks its rikma up before the layout's effect has
// acquired it picks the session up as soon as it exists.
const held = new SvelteMap<string, Held>();

/**
 * Start (or join) the rikma's session. Returns null — and makes no request —
 * when the Space is off for this rikma. Call the returned release when the
 * rikma closes; the last release stops the sync.
 */
export function acquireSpaceShadow(
  projectId: string | number | null | undefined,
  opts: SpaceShadowOptions = {}
): { session: SpaceShadowSession; release: () => void } | null {
  // Untracked: called from an effect, and neither page.data (read by
  // spaceSyncEnabled) nor the registry may become that effect's dependency —
  // a navigation would release and recreate the session.
  return untrack(() => acquire(projectId, opts));
}

function acquire(
  projectId: string | number | null | undefined,
  opts: SpaceShadowOptions
): { session: SpaceShadowSession; release: () => void } | null {
  if (!browser || projectId == null || projectId === '') return null;
  const pid = String(projectId);
  if (!spaceSyncEnabled(pid)) return null;
  let h = held.get(pid);
  if (!h) {
    h = { session: new SpaceShadowSession(pid, openSpace(spaceIdForProject(pid)), opts), refs: 0 };
    held.set(pid, h);
  }
  h.refs++;
  let released = false;
  const entry = h;
  return {
    session: entry.session,
    release: () => {
      if (released) return;
      released = true;
      entry.refs--;
      untrack(() => {
        if (entry.refs <= 0 && held.get(pid) === entry) {
          held.delete(pid);
          entry.session.destroy();
        }
      });
    }
  };
}

/** The running session of a rikma, for views (the split panel). Never starts one. */
export function spaceShadowFor(projectId: string | number | null | undefined): SpaceShadowSession | null {
  if (projectId == null) return null;
  return held.get(String(projectId))?.session ?? null;
}

/** Tests only. */
export function _resetSpaceShadows(): void {
  for (const h of held.values()) h.session.destroy();
  held.clear();
}
