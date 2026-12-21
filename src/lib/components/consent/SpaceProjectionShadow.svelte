<script lang="ts">
  /**
   * SpaceProjectionShadow — T2 of HANDOFF_DISTRIBUTED_DB (S2b showcase).
   *
   * Shadow-mode panel over the rikma's Space session. Since F1
   * (PLAN_S2_SUPPORTED_SERVER) the session itself — replica, auto-sync, the
   * comparison against Strapi, the A3 telemetry, the lazy settings signatures —
   * is $lib/client/spaceShadow.svelte, started by the moach layout for every
   * page of the rikma. This panel only shows it, ConsentBadge-style:
   *
   *   gray  (unsigned)   — projection empty; no signed events for this rikma yet
   *   green (signed)     — projection and GraphQL agree on the compared slice
   *   red   (unverified) — mismatch
   *   amber (pending)    — Strapi was not read for the log as it stands (offline,
   *                        or a moment after a signature): nothing to say yet
   *
   * and holds the genesis (T6) controls.
   *
   * Renders nothing unless the Space is on for this rikma — the server's
   * SPACE_SYNC_PROJECTS, or localStorage.SPACE_SYNC_ENABLED === '1' (dev).
   */

  import { browser } from '$app/environment';
  import { t } from '$lib/translations';
  import { proposeGenesis, voteGenesis, genesisStatus } from '$lib/space/genesis';
  import { spaceShadowFor } from '$lib/client/spaceShadow.svelte';
  import ConsentBadge from './ConsentBadge.svelte';

  type GqlUserRow = { id: string | number; attributes?: { hervachti?: number | null } };

  type Props = {
    projectId: string;
    /** base.user_1s.data — the rikma's members (gates the genesis button).
     * Its `hervachti` is NOT compared: that one sums every rikma. */
    users?: GqlUserRow[];
  };

  let { projectId, users = [] }: Props = $props();

  const session = $derived(spaceShadowFor(projectId));
  const replica = $derived(session?.replica ?? null);
  const projection = $derived(session?.projection ?? null);
  const eventCount = $derived(session?.eventCount ?? 0);
  const comparison = $derived(
    session?.comparison ?? { status: 'unsigned' as const, compared: 0, mismatches: [] }
  );

  const status = $derived(
    comparison.status !== 'unsigned' && !session?.comparisonIsCurrent
      ? ('pending' as const)
      : comparison.status
  );

  const statusLabel = $derived($t(`moach.space.panel.status.${status}`));

  // ---- T6: genesis migration controls ----------------------------------
  // The current user, same convention as shadowSignFromCookie.
  const myId = browser
    ? document.cookie.split('; ').find((r) => r.startsWith('id='))?.split('=')[1] ?? null
    : null;

  const genesis = $derived(projection ? genesisStatus(projection) : null);
  const canPropose = $derived(
    Boolean(replica && projection && !genesis && myId && users.length > 0)
  );
  const canVote = $derived(
    Boolean(
      genesis && myId && !genesis.matured &&
      projection?.members.has(myId) && !genesis.approvals.includes(myId)
    )
  );

  let genesisBusy = $state(false);
  let genesisMsg = $state('');

  async function onPropose() {
    if (!replica || !myId || genesisBusy) return;
    genesisBusy = true;
    genesisMsg = '';
    const res = await proposeGenesis(replica, myId, projectId);
    if (!res.ok) genesisMsg = $t('moach.space.panel.proposeFailed', { reason: res.reason ?? '' });
    genesisBusy = false;
  }

  async function onVote() {
    if (!replica || !myId || !genesis || genesisBusy) return;
    genesisBusy = true;
    genesisMsg = '';
    const res = await voteGenesis(replica, myId, genesis.eventId, true);
    if (!res.ok) genesisMsg = $t('moach.space.panel.voteFailed', { reason: res.reason ?? '' });
    else if (res.diffs && res.diffs.length > 0) {
      // Advisory: the balances moved since the proposal was signed.
      genesisMsg = $t('moach.space.panel.signedWithDiffs', { diffs: res.diffs.join(' · ') });
    }
    genesisBusy = false;
  }
</script>

{#if replica && projection}
  <section
    class="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-4 text-sm dark:border-zinc-600 dark:bg-zinc-800"
    id="space-genesis"
    data-space-shadow={replica.spaceId}
  >
    <div class="flex flex-wrap items-center gap-3">
      <ConsentBadge {status} title={statusLabel} />
      <span class="font-semibold text-zinc-700 dark:text-zinc-200">{$t('moach.space.panel.title')}</span>
      <span class="text-zinc-500 dark:text-zinc-400">
        {$t('moach.space.panel.counts', {
          events: eventCount,
          members: projection.members.size,
          missions: projection.missions.size,
          splits: projection.halukas.size,
          timers: projection.timers.size
        })}
        · {$t('moach.space.panel.syncLabel', { state: $t(`moach.space.panel.sync.${replica.state.status}`) })}
      </span>
    </div>
    {#if status !== 'pending' && comparison.mismatches.length > 0}
      <ul class="mt-2 list-inside list-disc text-xs text-rose-600 dark:text-rose-400">
        {#each comparison.mismatches as m (m.kind + ':' + m.member)}
          <li>
            {m.kind === 'timer' ? $t('moach.space.panel.timer') : ''}
            {$t('moach.space.panel.mismatch', { who: m.member, chain: m.chain, server: m.strapi })}
          </li>
        {/each}
      </ul>
    {/if}

    <!-- T6: genesis migration — import the project's present (members +
         balances) from Strapi as a quorum-signed opening snapshot. -->
    <div class="mt-3 flex flex-wrap items-center gap-3 border-t border-dashed border-zinc-300 pt-3 text-xs dark:border-zinc-600">
      {#if canPropose}
        <button
          class="rounded-lg bg-zinc-700 px-3 py-1.5 font-semibold text-white hover:bg-zinc-600 disabled:opacity-50 dark:bg-zinc-200 dark:text-zinc-900"
          disabled={genesisBusy}
          onclick={onPropose}
        >
          {$t('moach.space.panel.propose')}
        </button>
        <span class="text-zinc-500 dark:text-zinc-400">
          {$t('moach.space.panel.proposeHint')}
        </span>
      {:else if genesis}
        <span class="font-semibold text-zinc-700 dark:text-zinc-200">
          {genesis.matured ? $t('moach.space.panel.matured') : $t('moach.space.panel.awaiting')}
        </span>
        <span class="text-zinc-500 dark:text-zinc-400">
          {$t('moach.space.panel.signed', { count: genesis.approvals.length, total: genesis.membersTotal })}
        </span>
        {#if canVote}
          <button
            class="rounded-lg bg-emerald-700 px-3 py-1.5 font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
            disabled={genesisBusy}
            onclick={onVote}
          >
            {$t('moach.space.panel.vote')}
          </button>
        {/if}
      {/if}
      {#if genesisMsg}
        <span class="text-amber-600 dark:text-amber-400">{genesisMsg}</span>
      {/if}
    </div>
  </section>
{/if}
