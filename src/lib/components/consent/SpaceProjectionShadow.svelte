<script lang="ts">
  /**
   * The rikma's distributed ledger, as this device holds it: how many signed
   * events, and does the chain agree with the server.
   *
   * The session itself — replica, auto-sync, founding, the comparison against
   * Strapi, the telemetry, the lazy signatures — is
   * $lib/client/spaceShadow.svelte, started by the moach layout for every page
   * of the rikma. This panel only shows it, ConsentBadge-style:
   *
   *   gray  (unsigned)   — projection empty; no signed events for this rikma yet
   *   green (signed)     — projection and GraphQL agree on the compared slice
   *   red   (unverified) — mismatch
   *   amber (pending)    — Strapi was not read for the log as it stands (offline,
   *                        or a moment after a signature): nothing to say yet
   *
   * The opening state is signed by the members' devices on their own
   * ($lib/client/founding). The one press left here is for a member whose
   * device found a difference and signed nothing: they see it and decide.
   *
   * Renders nothing while the server has the Space switched off (SPACE_SYNC).
   */

  import { browser } from '$app/env';
  import { t } from '$lib/translations';
  import { voteGenesis } from '$lib/space/genesis';
  import { spaceShadowFor } from '$lib/client/spaceShadow.svelte';
  import { auditHeld, auditLedger } from '$lib/consent/ledgerAudit';
  import { useFormatMoney } from '$lib/money/context.svelte';
  import ConsentBadge from './ConsentBadge.svelte';

  type Props = { projectId: string };

  let { projectId }: Props = $props();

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

  // What every member brought, summed by this device from the chain alone.
  const fmtMoney = useFormatMoney();
  const value = $derived(
    replica && projection && projection.ledger.size > 0
      ? auditLedger(projection, replica.state.eventsById.values())
      : null
  );
  // And the money it has not divided yet, with what its holders said is with them.
  const held = $derived(
    replica && projection && projection.ledger.size > 0
      ? auditHeld(projection, replica.state.eventsById.values())
      : null
  );
  const money = (agorot: bigint) => fmtMoney(Number(agorot) / 100, null, { fraction: 'full' });

  const statusLabel = $derived($t(`moach.space.panel.status.${status}`));

  // ---- The opening state ------------------------------------------------
  // The current user, same convention as shadowSignFromCookie.
  const myId = browser
    ? document.cookie.split('; ').find((r) => r.startsWith('id='))?.split('=')[1] ?? null
    : null;

  const genesis = $derived(session?.genesis ?? null);
  const canVote = $derived(
    Boolean(
      genesis && myId && !genesis.matured &&
      projection?.members.has(myId) && !genesis.approvals.includes(myId)
    )
  );

  let genesisBusy = $state(false);
  let genesisMsg = $state('');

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
    class="rounded-xl border border-zinc-300 bg-zinc-50 p-4 text-sm dark:border-zinc-600 dark:bg-zinc-800"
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
    {#if value}
      <p class="mt-2 text-zinc-700 dark:text-zinc-200">
        {$t('moach.space.panel.valueLine', { total: money(value.total), signed: money(value.signed) })}
      </p>
    {/if}
    {#if held && held.holders.size > 0}
      <p class="mt-1 text-zinc-700 dark:text-zinc-200">
        {$t('moach.space.panel.heldLine', { total: money(held.total), signed: money(held.confirmed) })}
      </p>
    {/if}
    {#if status !== 'pending' && comparison.mismatches.length > 0}
      <ul class="mt-2 list-inside list-disc text-xs text-rose-600 dark:text-rose-400">
        {#each comparison.mismatches as m (m.kind + ':' + m.member)}
          <li>
            {m.kind === 'timer' || m.kind === 'value' || m.kind === 'stake' || m.kind === 'held'
              ? $t(`moach.space.panel.${m.kind}`)
              : ''}
            {$t('moach.space.panel.mismatch', { who: m.member, chain: m.chain, server: m.strapi })}
          </li>
        {/each}
      </ul>
    {/if}

    {#if genesis || genesisMsg}
      <div class="mt-3 flex flex-wrap items-center gap-3 border-t border-dashed border-zinc-300 pt-3 text-xs dark:border-zinc-600">
        {#if genesis}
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
    {/if}
  </section>
{/if}
